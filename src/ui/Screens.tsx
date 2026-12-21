import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CLASS_COLOR, EMERGENCY_PHONE, HMOS, MED_CLASSES, Pharmacy, PHARMACIES, CRITICAL_CLASSES } from '../domain/catalog';
import { AppState, Dose, DoseStatus, dosesFor, doseStatus, groupByTime, Med, minutesNow, parseTimes } from '../domain/model';
import { call, PermissionState } from '../device';
import { T, useI18n } from '../i18n';
import { Alert, Btn, C, Card, Chip, Field, H2, Note, PillIcon, s, Tag, Toggle } from './kit';

export type Ctx = {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  now: Date;
  today: string;
};

export const hmoOf = (st: AppState) => HMOS.find((h) => h.id === st.profile.hmo) || HMOS[0];
export const hospitalOf = (st: AppState, t: T) => st.profile.hospital || t('defaultHospital');

export function statusText(st: DoseStatus, t: T) {
  const base = t(`st_${st.kind}`, { t: st.time });
  return st.reason && (st.kind === 'late' || st.kind === 'over') ? `${base} · ${t(`reason_${st.reason}`)}` : base;
}

// ---------------- Today ----------------
export function Today(p: Ctx & { onWhy: (d: Dose) => void; onTick: (d: Dose) => void; perm: PermissionState; onAskPerm: () => void }) {
  const { t } = useI18n();
  const { state, now, today } = p;
  const dayLog = state.log[today] || {};
  const nowMin = minutesNow(now);
  return (
    <View>
      {p.perm === 'denied' || p.perm === 'undetermined' ? (
        <Alert red>
          {t('remindersOff')} {p.perm === 'denied' ? t('remindersOffDenied') : t('remindersOffAsk')}
        </Alert>
      ) : null}
      {p.perm === 'undetermined' ? <Btn label={t('allowReminders')} onPress={p.onAskPerm} /> : null}
      {groupByTime(dosesFor(state.meds)).map(([time, list]) => {
        const part = list[0].min < 12 * 60 ? 'morning' : list[0].min < 17 * 60 ? 'afternoon' : 'evening';
        return (
          <View key={time}>
            <H2 left={`${t(`part_${part}`)} · ${time}`} right={t('xOfY', { a: list.filter((d) => dayLog[d.key]?.taken).length, b: list.length })} />
            {list.map((d) => {
              const st = doseStatus(d, dayLog[d.key], nowMin, state.buddy);
              const on = st.kind === 'ok';
              const border = st.kind === 'late' ? C.warn : st.kind === 'over' ? C.crit : 'transparent';
              const stColor = st.kind === 'late' ? C.warn : st.kind === 'over' ? C.crit : st.kind === 'ok' ? C.ok : C.mute;
              return (
                <View
                  key={d.key}
                  style={{ backgroundColor: C.card, borderRadius: 18, padding: 12, marginBottom: 10, flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1.5, borderColor: border }}
                >
                  <PillIcon color={CLASS_COLOR[d.med.cls]} critical={d.med.critical} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                      <Text style={{ fontWeight: '700', fontSize: 17, color: C.ink }}>{d.med.name}</Text>
                      {d.med.critical ? <Tag label={t('critical')} /> : null}
                    </View>
                    <Text style={{ fontSize: 14, color: C.mute }}>
                      {d.med.dose ? d.med.dose + ' · ' : ''}
                      {t(`cls_${d.med.cls}`)}
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: stColor, marginTop: 2 }}>{statusText(st, t)}</Text>
                    {st.kind === 'late' || st.kind === 'over' ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => p.onWhy(d)}
                        style={{ alignSelf: 'flex-start', marginTop: 6, minHeight: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: C.brand2, justifyContent: 'center' }}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '600', color: C.ink }}>{t('whyBtn')}</Text>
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
      {!state.meds.length ? <Note>{t('noMeds')}</Note> : null}
    </View>
  );
}

// ---------------- My meds ----------------
export function Meds(p: Ctx & { onRerunSetup: () => void }) {
  const { t } = useI18n();
  const set = (i: number, patch: Partial<Med>) => p.update((st) => ({ ...st, meds: st.meds.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  return (
    <View>
      <H2 left={t('yourMeds')} />
      {p.state.meds.map((m, i) => (
        <Card key={m.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PillIcon color={CLASS_COLOR[m.cls]} critical={m.critical} />
            <Text style={{ flex: 1, fontWeight: '700', fontSize: 17, color: C.ink }}>{m.name}</Text>
            <Btn small kind="alt" label={t('remove')} a11y={t('removeX', { m: m.name })} onPress={() => p.update((st) => ({ ...st, meds: st.meds.filter((_, j) => j !== i) }))} />
          </View>
          <Field label={t('name')} defaultValue={m.name} onEndEditing={(e) => set(i, { name: e.nativeEvent.text.trim() || m.name })} />
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Field label={t('dose')} defaultValue={m.dose} onEndEditing={(e) => set(i, { dose: e.nativeEvent.text.trim() })} />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label={t('times')}
                defaultValue={m.times.join(', ')}
                onEndEditing={(e) => {
                  const ts = parseTimes(e.nativeEvent.text);
                  if (ts.length) set(i, { times: ts });
                }}
              />
            </View>
          </View>
          <Text style={s.label}>{t('type')}</Text>
          <View style={s.chips}>
            {MED_CLASSES.map((c) => (
              <Chip key={c} label={t(`cls_${c}`)} on={m.cls === c} onPress={() => set(i, { cls: c, critical: CRITICAL_CLASSES.includes(c) ? true : m.critical })} />
            ))}
          </View>
          <Toggle title={t('critical')} sub={t('critSub')} value={m.critical} onChange={(v) => set(i, { critical: v })} />
        </Card>
      ))}
      <Btn
        label={t('addMed')}
        onPress={() =>
          p.update((st) => ({ ...st, meds: [...st.meds, { id: 'm' + Date.now(), name: t('newMed'), dose: '', cls: 'other', times: ['08:00'], critical: false }] }))
        }
      />
      <Btn label={t('rerun')} kind="alt" onPress={p.onRerunSetup} />
      <Note>{t('timesNote')}</Note>
    </View>
  );
}

// ---------------- Support ----------------
export function Support(p: Ctx) {
  const { t, lang } = useI18n();
  const b = p.state.buddy;
  const setB = (patch: Partial<AppState['buddy']>) => p.update((st) => ({ ...st, buddy: { ...st.buddy, ...patch } }));
  const setP = (patch: Partial<AppState['profile']>) => p.update((st) => ({ ...st, profile: { ...st.profile, ...patch } }));
  return (
    <View>
      <H2 left={t('supportPerson')} />
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{t('corner')}</Text>
        <Text style={{ color: C.mute, fontSize: 15, marginTop: 4 }}>{t('cornerBody')}</Text>
        <Toggle title={t('alertsOn')} value={b.on} onChange={(v) => setB({ on: v })} color={C.ok} />
        <Field label={t('name')} defaultValue={b.name} onEndEditing={(e) => setB({ name: e.nativeEvent.text.trim() })} />
        <Field label={t('mobile')} defaultValue={b.phone} keyboardType="phone-pad" onEndEditing={(e) => setB({ phone: e.nativeEvent.text.trim() })} />
        <Text style={s.label}>{t('critAfter')}</Text>
        <View style={s.chips}>
          {[30, 60, 90, 120].map((v) => (
            <Chip key={v} label={t('minN', { n: v })} on={b.critGrace === v} onPress={() => setB({ critGrace: v })} />
          ))}
        </View>
        <Text style={s.label}>{t('otherAfter')}</Text>
        <View style={s.chips}>
          {[60, 120, 180, 240, 0].map((v) => (
            <Chip key={v} label={v ? t('hoursN', { n: v / 60 }) : t('never')} on={b.grace === v} onPress={() => setB({ grace: v })} />
          ))}
        </View>
        <Alert>{t('textsNotYet')}</Alert>
      </Card>
      <H2 left={t('yourDetails')} />
      <Card>
        <Field label={t('nameInAlerts')} defaultValue={p.state.profile.name} onEndEditing={(e) => setP({ name: e.nativeEvent.text.trim() })} />
        <Text style={s.label}>{t('hmo')}</Text>
        <View style={s.chips}>
          {HMOS.map((h) => (
            <Chip key={h.id} label={t(`hmo_${h.id}`)} on={p.state.profile.hmo === h.id} onPress={() => setP({ hmo: h.id })} />
          ))}
        </View>
        <Field label={t('hospital')} defaultValue={p.state.profile.hospital} onEndEditing={(e) => setP({ hospital: e.nativeEvent.text.trim() })} />
        <Text style={s.label}>{t('language')}</Text>
        <View style={s.chips}>
          <Chip label="English" on={lang === 'en'} onPress={() => p.update((st) => ({ ...st, lang: 'en' }))} />
          <Chip label="עברית" on={lang === 'he'} onPress={() => p.update((st) => ({ ...st, lang: 'he' }))} />
        </View>
      </Card>
    </View>
  );
}

// ---------------- Get meds ----------------
export function PhoneRow(p: { name: string; sub?: string; phone: string; first?: boolean }) {
  const { t } = useI18n();
  return (
    <View style={[s.ph, p.first && { borderTopWidth: 0 }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: C.ink }}>{p.name}</Text>
        {p.sub ? <Text style={{ color: C.mute, fontSize: 13 }}>{p.sub}</Text> : null}
      </View>
      <Pressable accessibilityRole="link" accessibilityLabel={t('callN', { n: p.name })} onPress={() => call(p.phone)} hitSlop={8}>
        <Text style={{ fontWeight: '700', color: C.brand, textDecorationLine: 'underline', writingDirection: 'ltr' }}>{p.phone}</Text>
      </Pressable>
    </View>
  );
}

const hoursText = (ph: Pharmacy, t: T) =>
  ph.hours.kind === '24h' ? t('open24') : t(ph.hours.kind === 'until' ? 'openUntil' : 'closes', { t: ph.hours.t || '' });

export function Pharmacies() {
  const { t } = useI18n();
  return (
    <>
      {PHARMACIES.map((ph, i) => (
        <PhoneRow key={ph.key} first={i === 0} name={t(ph.key)} sub={`${t('km', { n: ph.km })} · ${hoursText(ph, t)}`} phone={ph.phone} />
      ))}
    </>
  );
}

export function EmergencyAlert() {
  const { t } = useI18n();
  return (
    <Alert red>
      <Text style={{ fontWeight: '700' }}>{t('emergencyQ')}</Text> {t('emergencyA', { n: EMERGENCY_PHONE })}
    </Alert>
  );
}

export function GetMeds(p: Ctx) {
  const { t } = useI18n();
  const h = hmoOf(p.state);
  const hn = t(`hmo_${h.id}`);
  return (
    <View>
      <H2 left={t('ranOut')} />
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 6 }}>{t('pharmNear')}</Text>
        <Pharmacies />
        <Note>{t('sampleList')}</Note>
      </Card>
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{t('yourHmo', { h: hn })}</Text>
        <Text style={{ color: C.mute, fontSize: 15, marginBottom: 4 }}>{t('hmoCallWhy')}</Text>
        <PhoneRow first name={t('callCentre', { h: hn })} phone={h.phone} />
        {HMOS.filter((x) => x !== h).map((x) => (
          <PhoneRow key={x.id} name={t(`hmo_${x.id}`)} phone={x.phone} />
        ))}
      </Card>
      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{t('stillNothing')}</Text>
        <Text style={{ color: C.mute, fontSize: 15, marginTop: 4 }}>{t('stillNothingBody', { hosp: hospitalOf(p.state, t) })}</Text>
      </Card>
      <EmergencyAlert />
      <Pressable onPress={() => call(EMERGENCY_PHONE)} accessibilityRole="button">
        <Text style={{ textAlign: 'center', color: C.crit, fontWeight: '700', marginTop: 10 }}>{t('callN', { n: EMERGENCY_PHONE })}</Text>
      </Pressable>
    </View>
  );
}
