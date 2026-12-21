import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CLASS_COLOR, CLASS_LABEL, EMERGENCY_PHONE, HMOS, MedClass, PHARMACIES } from '../domain/catalog';
import {
  AppState,
  DEFAULT_HOSPITAL,
  Dose,
  dosesFor,
  doseStatus,
  groupByTime,
  Med,
  minutesNow,
  parseTimes,
} from '../domain/model';
import { call, PermissionState } from '../device';
import { Alert, Btn, C, Card, Chip, Field, H2, Note, PillIcon, s, Tag, Toggle } from './kit';

export type Ctx = {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  now: Date;
  today: string;
};

export const hmoOf = (st: AppState) => HMOS.find((h) => h.id === st.profile.hmo) || HMOS[0];
export const hospitalOf = (st: AppState) => st.profile.hospital || DEFAULT_HOSPITAL;

// ---------------- Today ----------------
export function Today(p: Ctx & { onWhy: (d: Dose) => void; onTick: (d: Dose) => void; perm: PermissionState; onAskPerm: () => void }) {
  const { state, now, today } = p;
  const dayLog = state.log[today] || {};
  const nowMin = minutesNow(now);
  return (
    <View>
      {p.perm === 'denied' || p.perm === 'undetermined' ? (
        <Alert red>
          Reminders are off. {p.perm === 'denied' ? 'Turn on notifications for On My Meds in your phone’s Settings.' : 'Tap below to allow them.'}
        </Alert>
      ) : null}
      {p.perm === 'undetermined' ? <Btn label="Allow reminders" onPress={p.onAskPerm} /> : null}
      {groupByTime(dosesFor(state.meds)).map(([time, list]) => {
        const label = list[0].min < 12 * 60 ? 'Morning' : list[0].min < 17 * 60 ? 'Afternoon' : 'Evening';
        return (
          <View key={time}>
            <H2 left={`${label} · ${time}`} right={`${list.filter((d) => dayLog[d.key]?.taken).length} of ${list.length}`} />
            {list.map((d) => {
              const st = doseStatus(d, dayLog[d.key], nowMin, state.buddy);
              const on = st.kind === 'ok';
              const border = st.kind === 'late' ? C.warn : st.kind === 'over' ? C.crit : 'transparent';
              const stColor = st.kind === 'late' ? C.warn : st.kind === 'over' ? C.crit : st.kind === 'ok' ? C.ok : C.mute;
              return (
                <View key={d.key} style={{ backgroundColor: C.card, borderRadius: 18, padding: 12, marginBottom: 10, flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1.5, borderColor: border }}>
                  <PillIcon color={CLASS_COLOR[d.med.cls]} critical={d.med.critical} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                      <Text style={{ fontWeight: '700', fontSize: 17, color: C.ink }}>{d.med.name}</Text>
                      {d.med.critical ? <Tag label="Critical" /> : null}
                    </View>
                    <Text style={{ fontSize: 14, color: C.mute }}>
                      {d.med.dose ? d.med.dose + ' · ' : ''}
                      {CLASS_LABEL[d.med.cls]}
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: stColor, marginTop: 2 }}>{st.text}</Text>
                    {st.kind === 'late' || st.kind === 'over' ? (
                      <Pressable accessibilityRole="button" onPress={() => p.onWhy(d)} style={{ alignSelf: 'flex-start', marginTop: 6, minHeight: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: C.brand2, justifyContent: 'center' }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: C.ink }}>Missed it? Tell us why</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${d.med.name} ${d.time}`}
                    onPress={() => p.onTick(d)}
                    hitSlop={8}
                    style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 2.5, borderColor: on ? C.ok : C.line, backgroundColor: on ? C.ok : 'transparent', alignItems: 'center', justifyContent: 'center' }}
                  >
                    {on ? <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>✓</Text> : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        );
      })}
      {!state.meds.length ? <Note>No medicines yet. Add them under My meds.</Note> : null}
    </View>
  );
}

// ---------------- My meds ----------------
const CLASSES = Object.keys(CLASS_LABEL) as MedClass[];

export function Meds(p: Ctx & { onRerunSetup: () => void }) {
  const set = (i: number, patch: Partial<Med>) =>
    p.update((st) => ({ ...st, meds: st.meds.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  return (
    <View>
      <H2 left="Your medicines" />
      {p.state.meds.map((m, i) => (
        <Card key={m.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PillIcon color={CLASS_COLOR[m.cls]} critical={m.critical} />
            <Text style={{ flex: 1, fontWeight: '700', fontSize: 17, color: C.ink }}>{m.name}</Text>
            <Btn small kind="alt" label="Remove" a11y={`Remove ${m.name}`} onPress={() => p.update((st) => ({ ...st, meds: st.meds.filter((_, j) => j !== i) }))} />
          </View>
          <Field label="Name" defaultValue={m.name} onEndEditing={(e) => set(i, { name: e.nativeEvent.text.trim() || m.name })} />
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Field label="Dose" defaultValue={m.dose} onEndEditing={(e) => set(i, { dose: e.nativeEvent.text.trim() })} />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Times (24h)"
                defaultValue={m.times.join(', ')}
                onEndEditing={(e) => {
                  const ts = parseTimes(e.nativeEvent.text);
                  if (ts.length) set(i, { times: ts });
                }}
              />
            </View>
          </View>
          <Text style={s.label}>Type</Text>
          <View style={s.chips}>
            {CLASSES.map((c) => (
              <Chip key={c} label={CLASS_LABEL[c]} on={m.cls === c} onPress={() => set(i, { cls: c, critical: c === 'dapt' ? true : m.critical })} />
            ))}
          </View>
          <Toggle title="Critical" sub="Missing a dose is dangerous. Faster alerts and a hospital fallback." value={m.critical} onChange={(v) => set(i, { critical: v })} />
        </Card>
      ))}
      <Btn
        label="Add a medicine"
        onPress={() => p.update((st) => ({ ...st, meds: [...st.meds, { id: 'm' + Date.now(), name: 'New medicine', dose: '', cls: 'other', times: ['08:00'], critical: false }] }))}
      />
      <Btn label="Run setup again" kind="alt" onPress={p.onRerunSetup} />
      <Note>Times are in 24-hour format, separated by commas, for example 08:00, 20:00.</Note>
    </View>
  );
}

// ---------------- Support ----------------
export function Support(p: Ctx) {
  const b = p.state.buddy;
  const setB = (patch: Partial<AppState['buddy']>) => p.update((st) => ({ ...st, buddy: { ...st.buddy, ...patch } }));
  const setP = (patch: Partial<AppState['profile']>) => p.update((st) => ({ ...st, profile: { ...st.profile, ...patch } }));
  return (
    <View>
      <H2 left="Support person" />
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>Someone in your corner</Text>
        <Text style={{ color: C.mute, fontSize: 15, marginTop: 4 }}>
          If you don’t tick a dose, they get a text. You stay in charge: they only hear about missed doses, never your full medicine list.
        </Text>
        <Toggle title="Alerts on" value={b.on} onChange={(v) => setB({ on: v })} color={C.ok} />
        <Field label="Name" defaultValue={b.name} onEndEditing={(e) => setB({ name: e.nativeEvent.text.trim() })} />
        <Field label="Mobile" defaultValue={b.phone} keyboardType="phone-pad" onEndEditing={(e) => setB({ phone: e.nativeEvent.text.trim() })} />
        <Text style={s.label}>Critical medicines: alert after</Text>
        <View style={s.chips}>
          {[30, 60, 90, 120].map((v) => (
            <Chip key={v} label={`${v} min`} on={b.critGrace === v} onPress={() => setB({ critGrace: v })} />
          ))}
        </View>
        <Text style={s.label}>Other medicines: alert after</Text>
        <View style={s.chips}>
          {[60, 120, 180, 240, 0].map((v) => (
            <Chip key={v} label={v ? `${v / 60} h` : 'Never'} on={b.grace === v} onPress={() => setB({ grace: v })} />
          ))}
        </View>
        <Alert>Texts are not sent yet. They start in the next version, once accounts are added.</Alert>
      </Card>
      <H2 left="Your details" />
      <Card>
        <Field label="Your name (used in alerts)" defaultValue={p.state.profile.name} onEndEditing={(e) => setP({ name: e.nativeEvent.text.trim() })} />
        <Text style={s.label}>Health fund (kupat holim)</Text>
        <View style={s.chips}>
          {HMOS.map((h) => (
            <Chip key={h.id} label={h.name} on={p.state.profile.hmo === h.id} onPress={() => setP({ hmo: h.id })} />
          ))}
        </View>
        <Field label="Hospital that did your stent" defaultValue={p.state.profile.hospital} onEndEditing={(e) => setP({ hospital: e.nativeEvent.text.trim() })} />
      </Card>
    </View>
  );
}

// ---------------- Get meds ----------------
export function PhoneRow(p: { name: string; sub?: string; phone: string; first?: boolean }) {
  return (
    <View style={[s.ph, p.first && { borderTopWidth: 0 }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: C.ink }}>{p.name}</Text>
        {p.sub ? <Text style={{ color: C.mute, fontSize: 13 }}>{p.sub}</Text> : null}
      </View>
      <Pressable accessibilityRole="link" accessibilityLabel={`Call ${p.name}`} onPress={() => call(p.phone)} hitSlop={8}>
        <Text style={{ fontWeight: '700', color: C.brand, textDecorationLine: 'underline' }}>{p.phone}</Text>
      </Pressable>
    </View>
  );
}

export function Pharmacies() {
  return (
    <>
      {PHARMACIES.map((ph, i) => (
        <PhoneRow key={ph.name} first={i === 0} name={ph.name} sub={`${ph.dist} · ${ph.hours}`} phone={ph.phone} />
      ))}
    </>
  );
}

export function EmergencyAlert() {
  return (
    <Alert red>
      <Text style={{ fontWeight: '700' }}>Chest pain, shortness of breath, black stools or heavy bleeding?</Text> Call Magen David Adom on {EMERGENCY_PHONE} now.
    </Alert>
  );
}

export function GetMeds(p: Ctx) {
  const h = hmoOf(p.state);
  return (
    <View>
      <H2 left="Ran out of pills?" />
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 6 }}>Pharmacies near you</Text>
        <Pharmacies />
        <Note>Sample list, not real pharmacies yet.</Note>
      </Card>
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>Your health fund: {h.name}</Text>
        <Text style={{ color: C.mute, fontSize: 15, marginBottom: 4 }}>Call to renew a prescription or find an open pharmacy.</Text>
        <PhoneRow first name={`${h.name} call centre`} phone={h.phone} />
        {HMOS.filter((x) => x !== h).map((x) => (
          <PhoneRow key={x.id} name={x.name} phone={x.phone} />
        ))}
      </Card>
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>Still nothing, and it’s a critical medicine?</Text>
        <Text style={{ color: C.mute, fontSize: 15, marginTop: 4 }}>
          Go to the cardiology department or emergency room at {hospitalOf(p.state)}. Tell them you had a stent and have run out of your antiplatelet. They can give a prescription or pills to bridge you.
        </Text>
      </Card>
      <EmergencyAlert />
      <Pressable onPress={() => call(EMERGENCY_PHONE)} accessibilityRole="button">
        <Text style={{ textAlign: 'center', color: C.crit, fontWeight: '700', marginTop: 10 }}>Call 101</Text>
      </Pressable>
    </View>
  );
}
