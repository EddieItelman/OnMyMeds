import React, { useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATALOG, CATALOG_BY_ID, CLASS_COLOR, HMOS, TIME_SLOTS } from '../domain/catalog';
import { AppState, Buddy, Med, medsFromPicks, SAMPLE_MEDS } from '../domain/model';
import { Btn, C, Card, Chip, Field, H2, Note, PillIcon, s, Step, Tag } from './kit';

type Picks = Record<string, { dose: string; times: string[] }>;
export type SetupResult = { meds: Med[]; profile: AppState['profile']; buddy: Partial<Buddy> };

const STEPS = 5;

export function Onboarding(p: { initial: AppState; onDone: (r: SetupResult) => Promise<void> }) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(p.initial.meds.length ? 1 : 0);
  const [picks, setPicks] = useState<Picks>(() =>
    Object.fromEntries(p.initial.meds.filter((m) => CATALOG_BY_ID[m.id]).map((m) => [m.id, { dose: m.dose, times: [...m.times] }])),
  );
  const [extraMeds] = useState(() => p.initial.meds.filter((m) => !CATALOG_BY_ID[m.id]));
  const [name, setName] = useState(p.initial.profile.name);
  const [hmo, setHmo] = useState(p.initial.profile.hmo);
  const [hospital, setHospital] = useState(p.initial.profile.hospital);
  const [bname, setBname] = useState(p.initial.buddy.name);
  const [bphone, setBphone] = useState(p.initial.buddy.phone);
  const [warn, setWarn] = useState('');
  const scrollRef = React.useRef<ScrollViewInstance>(null);

  const go = (n: number) => {
    setWarn('');
    setStep(n);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const profile = { name: name.trim(), hmo, hospital: hospital.trim() };
  const finish = (useSample = false) =>
    p.onDone({
      meds: useSample ? SAMPLE_MEDS : [...medsFromPicks(picks), ...extraMeds],
      profile,
      buddy: bname.trim() ? { on: true, name: bname.trim(), phone: bphone.trim() } : { on: false },
    });

  const togglePick = (id: string) =>
    setPicks((old) => {
      const n = { ...old };
      if (n[id]) delete n[id];
      else {
        const c = CATALOG_BY_ID[id];
        n[id] = { dose: c.doses[Math.min(1, c.doses.length - 1)], times: [...c.times] };
      }
      return n;
    });
  const toggleTime = (id: string, t: string) =>
    setPicks((old) => {
      const ts = old[id].times;
      const next = ts.includes(t) ? (ts.length > 1 ? ts.filter((x) => x !== t) : ts) : [...ts, t];
      return { ...old, [id]: { ...old[id], times: next } };
    });

  const head = (title: string, sub: string) => (
    <View style={{ backgroundColor: C.brand, paddingHorizontal: 20, paddingTop: insets.top + 18, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: STEPS }, (_, i) => (
          <View key={i} style={{ width: 28, height: 6, borderRadius: 3, backgroundColor: i <= step ? '#fff' : 'rgba(255,255,255,.3)' }} />
        ))}
      </View>
      <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 10, marginBottom: 6, lineHeight: 36 }}>
        {title}
      </Text>
      <Text style={{ color: '#fff', opacity: 0.9, fontSize: 16 }}>{sub}</Text>
    </View>
  );

  const foot = (next: () => void, nextLabel: string, extra?: React.ReactNode) => (
    <View style={{ flexDirection: 'row', gap: 10, padding: 12, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg }}>
      {step > 0 ? <Btn label="Back" kind="alt" onPress={() => go(step - 1)} style={{ marginTop: 0 }} /> : null}
      {extra}
      <Btn label={nextLabel} onPress={next} style={{ flex: 1, marginTop: 0 }} />
    </View>
  );

  let body: React.ReactNode;
  let footer: React.ReactNode;
  const picked = Object.keys(picks);

  if (step === 0) {
    body = (
      <>
        {head('Welcome to On My Meds', 'Your heart medicines, one tick at a time. Setup takes about a minute.')}
        <View style={{ padding: 16 }}>
          <Card>
            <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>Here’s how it works</Text>
            {[
              'Choose the medicines from your discharge letter.',
              'Get a reminder at each dose time and tick it off.',
              'Missed one? We help you fix it, and can let someone you trust know.',
            ].map((t, i) => (
              <Step key={i} n={i + 1} style={{ padding: 4, marginTop: 8 }}>
                <Text style={{ color: C.ink, fontSize: 15, marginTop: 5 }}>{t}</Text>
              </Step>
            ))}
          </Card>
          <Note>On My Meds helps you remember and organise your medicines. It does not replace your doctor: always check with your doctor or pharmacist before changing or stopping a medicine.</Note>
          <Btn label="Skip: use a sample list (for trying the app)" kind="alt" onPress={() => finish(true)} />
        </View>
      </>
    );
    footer = foot(() => go(1), 'Get started');
  } else if (step === 1) {
    const p2 = picked.filter((id) => CATALOG_BY_ID[id].p2y12).length;
    const noAsa = picked.some((id) => CATALOG_BY_ID[id].p2y12) && !picks.asa;
    body = (
      <>
        {head('Which medicines do you take?', 'Tick each one on your discharge letter, then check the dose and time.')}
        <View style={{ padding: 16 }}>
          {CATALOG.map((c) => (
            <View key={c.g}>
              <H2 left={c.title} />
              <Text style={{ color: C.mute, fontSize: 14, marginHorizontal: 4, marginBottom: 8 }}>{c.note}</Text>
              {c.g === 'dapt' && p2 > 1 ? (
                <Warn>You picked more than one of clopidogrel, prasugrel and ticagrelor. Most people take only one. Check your letter.</Warn>
              ) : null}
              {c.g === 'dapt' && noAsa ? <Warn>Most people with a new stent also take aspirin. Check your letter.</Warn> : null}
              {c.items.map((it) => {
                const pk = picks[it.id];
                return (
                  <View key={it.id} style={{ backgroundColor: C.card, borderRadius: 16, marginBottom: 8, borderWidth: 2, borderColor: pk ? C.brand : 'transparent' }}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: !!pk }}
                      onPress={() => togglePick(it.id)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}
                    >
                      <PillIcon color={CLASS_COLOR[c.g]} critical={c.g === 'dapt'} />
                      <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink, flexShrink: 1 }}>{it.name}</Text>
                      {c.g === 'dapt' ? <Tag label="Critical" /> : null}
                      <View style={{ marginLeft: 'auto', width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: pk ? C.brand : C.line, backgroundColor: pk ? C.brand : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                        {pk ? <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text> : null}
                      </View>
                    </Pressable>
                    {pk ? (
                      <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                        <Text style={s.label}>Dose</Text>
                        <View style={s.chips}>
                          {it.doses.map((d) => (
                            <Chip key={d} label={d} on={pk.dose === d} onPress={() => setPicks((o) => ({ ...o, [it.id]: { ...o[it.id], dose: d } }))} />
                          ))}
                        </View>
                        <Text style={s.label}>When</Text>
                        <View style={s.chips}>
                          {TIME_SLOTS.map(([t, n]) => (
                            <Chip key={t} label={`${n} ${t}`} on={pk.times.includes(t)} onPress={() => toggleTime(it.id, t)} />
                          ))}
                        </View>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
          <Note>Something else, or a different time? Add or edit it under My meds once you’re set up.</Note>
          {warn ? <Warn>{warn}</Warn> : null}
        </View>
      </>
    );
    footer = foot(
      () => (picked.length || extraMeds.length ? go(2) : setWarn('Tick at least one medicine from your discharge letter.')),
      picked.length ? `Next (${picked.length} chosen)` : 'Next',
    );
  } else if (step === 2) {
    body = (
      <>
        {head('A little about you', 'So we can point you to the right help when you run out.')}
        <View style={{ padding: 16 }}>
          <Card>
            <Field label="Your first name" value={name} onChangeText={setName} autoComplete="given-name" />
            <Text style={s.label}>Health fund (kupat holim)</Text>
            <View style={s.chips}>
              {HMOS.map((h) => (
                <Chip key={h.id} label={h.name} on={hmo === h.id} onPress={() => setHmo(h.id)} />
              ))}
            </View>
            <Field label="Hospital that did your stent" value={hospital} onChangeText={setHospital} placeholder="e.g. the hospital on your discharge letter" />
          </Card>
        </View>
      </>
    );
    footer = foot(() => go(3), 'Next');
  } else if (step === 3) {
    body = (
      <>
        {head('Add a support person?', 'Optional. If you don’t tick a dose, they get a text. They never see your full medicine list.')}
        <View style={{ padding: 16 }}>
          <Card>
            <Field label="Their name" value={bname} onChangeText={setBname} placeholder="e.g. Noa (daughter)" />
            <Field label="Their mobile" value={bphone} onChangeText={setBphone} keyboardType="phone-pad" placeholder="05X-XXX-XXXX" />
          </Card>
          <Note>Texts to your support person start once accounts are added in the next version. You can change this any time under Support.</Note>
        </View>
      </>
    );
    footer = foot(() => go(4), bname.trim() ? 'Next' : 'Skip for now');
  } else {
    body = (
      <>
        {head('Turn on reminders', 'We’ll remind you at each dose time, and again 30 minutes later if it isn’t ticked.')}
        <View style={{ padding: 16 }}>
          <Card>
            <Text style={{ color: C.ink, fontSize: 16 }}>
              Your phone will ask to allow notifications. Please tap Allow: reminders are how the app keeps you on track.
            </Text>
          </Card>
          <Note>Reminders work without internet. Nothing leaves your phone in this version.</Note>
        </View>
      </>
    );
    footer = foot(() => finish(), 'Allow reminders and finish');
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled">{body}</ScrollView>
      {footer}
    </View>
  );
}

function Warn(p: { children: React.ReactNode }) {
  return (
    <View style={{ backgroundColor: C.warnBg, borderRadius: 12, padding: 10, marginVertical: 6 }}>
      <Text style={{ color: C.ink, fontSize: 14 }}>{p.children}</Text>
    </View>
  );
}
