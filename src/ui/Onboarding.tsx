import React, { useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATALOG, CATALOG_BY_ID, CatalogItem, CLASS_COLOR, CRITICAL_CLASSES, HMOS, MedClass, searchCatalog, TIME_SLOTS } from '../domain/catalog';
import { AppState, Buddy, Med, medsFromPicks, SAMPLE_MEDS } from '../domain/model';
import { Lang, useI18n } from '../i18n';
import { Btn, C, Card, Chip, Field, H2, Note, PillIcon, s, Step, Tag, Toggle } from './kit';

type Picks = Record<string, { dose: string; times: string[] }>;
export type SetupResult = { meds: Med[]; profile: AppState['profile']; buddy: Partial<Buddy> };

const STEPS = 5;

export function Onboarding(p: { initial: AppState; onDone: (r: SetupResult) => Promise<void>; onLang: (l: Lang) => void }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const [step, setStep] = useState(p.initial.meds.length ? 1 : 0);
  const [picks, setPicks] = useState<Picks>(() =>
    Object.fromEntries(p.initial.meds.filter((m) => CATALOG_BY_ID[m.id]).map((m) => [m.id, { dose: m.dose, times: [...m.times] }])),
  );
  const [own, setOwn] = useState<Med[]>(() => p.initial.meds.filter((m) => !CATALOG_BY_ID[m.id]));
  const [showAll, setShowAll] = useState(() => p.initial.meds.some((m) => CATALOG.some((g) => !g.core && g.items.some((i) => i.id === m.id))));
  const [query, setQuery] = useState('');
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
      meds: useSample ? SAMPLE_MEDS : [...medsFromPicks(picks), ...own],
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
  const toggleTime = (id: string, tm: string) =>
    setPicks((old) => {
      const ts = old[id].times;
      const next = ts.includes(tm) ? (ts.length > 1 ? ts.filter((x) => x !== tm) : ts) : [...ts, tm];
      return { ...old, [id]: { ...old[id], times: next } };
    });
  const addOwn = () => {
    const nm = query.trim();
    if (!nm) return;
    setOwn((o) => [...o, { id: 'm' + Date.now(), name: nm, dose: '', cls: 'other', times: ['08:00'], critical: false }]);
    setQuery('');
  };

  const head = (title: string, sub: string) => (
    <View style={{ backgroundColor: C.brand, paddingHorizontal: 20, paddingTop: insets.top + 18, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: STEPS }, (_, i) => (
          <View key={i} style={{ width: 28, height: 6, borderRadius: 3, backgroundColor: i <= step ? '#fff' : 'rgba(255,255,255,.3)' }} />
        ))}
      </View>
      <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 10, marginBottom: 6, lineHeight: 38 }}>
        {title}
      </Text>
      <Text style={{ color: '#fff', opacity: 0.9, fontSize: 16 }}>{sub}</Text>
    </View>
  );

  const foot = (next: () => void, nextLabel: string) => (
    <View style={{ flexDirection: 'row', gap: 10, padding: 12, paddingBottom: insets.bottom + 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg }}>
      {step > 0 ? <Btn label={t('back')} kind="alt" onPress={() => go(step - 1)} style={{ marginTop: 0 }} /> : null}
      <Btn label={nextLabel} onPress={next} style={{ flex: 1, marginTop: 0 }} />
    </View>
  );

  const itemCard = (it: CatalogItem, g: MedClass) => {
    const pk = picks[it.id];
    const crit = CRITICAL_CLASSES.includes(g);
    return (
      <View key={it.id} style={{ backgroundColor: C.card, borderRadius: 16, marginBottom: 8, borderWidth: 2, borderColor: pk ? C.brand : 'transparent' }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!pk }}
          onPress={() => togglePick(it.id)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}
        >
          <PillIcon color={CLASS_COLOR[g]} critical={crit} />
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink }}>{it.name}</Text>
            {it.brand ? <Text style={{ fontSize: 14, color: C.mute }}>{it.brand}</Text> : null}
          </View>
          {crit ? <Tag label={t('critical')} /> : null}
          <View style={{ marginStart: 'auto', width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: pk ? C.brand : C.line, backgroundColor: pk ? C.brand : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {pk ? <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text> : null}
          </View>
        </Pressable>
        {pk ? (
          <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
            <Text style={s.label}>{t('dose')}</Text>
            <View style={s.chips}>
              {it.doses.map((d) => (
                <Chip key={d} label={d} on={pk.dose === d} onPress={() => setPicks((o) => ({ ...o, [it.id]: { ...o[it.id], dose: d } }))} />
              ))}
            </View>
            <Text style={s.label}>{t('when')}</Text>
            <View style={s.chips}>
              {TIME_SLOTS.map((tm) => (
                <Chip key={tm} label={`${t(`slot_${tm}`)} ${tm}`} on={pk.times.includes(tm)} onPress={() => toggleTime(it.id, tm)} />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  let body: React.ReactNode;
  let footer: React.ReactNode;
  const picked = Object.keys(picks);
  const total = picked.length + own.length;

  if (step === 0) {
    body = (
      <>
        {head(t('welcomeTitle'), t('welcomeSub'))}
        <View style={{ padding: 16 }}>
          <Text style={s.label}>{t('language')}</Text>
          <View style={s.chips}>
            <Chip label="English" on={lang === 'en'} onPress={() => p.onLang('en')} />
            <Chip label="עברית" on={lang === 'he'} onPress={() => p.onLang('he')} />
          </View>
          <Card style={{ marginTop: 10 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{t('howTitle')}</Text>
            {[t('how1'), t('how2'), t('how3')].map((x, i) => (
              <Step key={i} n={i + 1} style={{ padding: 4, marginTop: 8 }}>
                <Text style={{ color: C.ink, fontSize: 15, marginTop: 5 }}>{x}</Text>
              </Step>
            ))}
          </Card>
          <Note>{t('disclaimer')}</Note>
          <Btn label={t('useSample')} kind="alt" onPress={() => finish(true)} />
        </View>
      </>
    );
    footer = foot(() => go(1), t('getStarted'));
  } else if (step === 1) {
    const p2 = picked.filter((id) => CATALOG_BY_ID[id].p2y12).length;
    const noAsa = picked.some((id) => CATALOG_BY_ID[id].p2y12) && !picks.asa;
    const results = searchCatalog(query);
    body = (
      <>
        {head(t('medsTitle'), t('medsSubAll'))}
        <View style={{ padding: 16 }}>
          <Field label={t('searchPh')} hideLabel placeholder={t('searchPh')} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
          {query.trim() ? (
            <View style={{ marginTop: 10 }}>
              {results.map((it) => itemCard(it, it.cls))}
              {!results.length ? <Note>{t('noMatch')}</Note> : null}
              <Btn label={t('addOwn', { q: query.trim() })} kind="alt" onPress={addOwn} />
            </View>
          ) : (
            <>
              {own.length ? (
                <>
                  <H2 left={t('ownMeds')} />
                  {own.map((m, i) => (
                    <Card key={m.id} style={{ paddingVertical: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <PillIcon color={CLASS_COLOR.other} critical={m.critical} />
                        <Text style={{ flex: 1, fontWeight: '700', fontSize: 17, color: C.ink }}>{m.name}</Text>
                        <Btn small kind="alt" label={t('remove')} onPress={() => setOwn((o) => o.filter((_, j) => j !== i))} />
                      </View>
                      <Toggle
                        title={t('critical')}
                        sub={t('critSub')}
                        value={m.critical}
                        onChange={(v) => setOwn((o) => o.map((x, j) => (j === i ? { ...x, critical: v } : x)))}
                      />
                    </Card>
                  ))}
                </>
              ) : null}
              {CATALOG.filter((c) => c.core || showAll).map((c) => (
                <View key={c.g}>
                  <H2 left={t(`grp_${c.g}`)} />
                  <Text style={{ color: C.mute, fontSize: 14, marginHorizontal: 4, marginBottom: 8 }}>{t(`grpNote_${c.g}`)}</Text>
                  {c.g === 'dapt' && p2 > 1 ? <Warn>{t('warnP2y12')}</Warn> : null}
                  {c.g === 'dapt' && noAsa ? <Warn>{t('warnNoAsa')}</Warn> : null}
                  {c.items.map((it) => itemCard(it, c.g))}
                </View>
              ))}
              <Btn label={showAll ? t('fewerGroups') : t('moreGroups')} kind="alt" onPress={() => setShowAll(!showAll)} />
              <Note>{t('medsNote')}</Note>
            </>
          )}
          {warn ? <Warn>{warn}</Warn> : null}
        </View>
      </>
    );
    footer = foot(() => (total ? go(2) : setWarn(t('pickOne'))), total ? t('nextCount', { n: total }) : t('next'));
  } else if (step === 2) {
    body = (
      <>
        {head(t('aboutTitle'), t('aboutSub'))}
        <View style={{ padding: 16 }}>
          <Card>
            <Field label={t('firstName')} value={name} onChangeText={setName} autoComplete="given-name" />
            <Text style={s.label}>{t('hmo')}</Text>
            <View style={s.chips}>
              {HMOS.map((h) => (
                <Chip key={h.id} label={t(`hmo_${h.id}`)} on={hmo === h.id} onPress={() => setHmo(h.id)} />
              ))}
            </View>
            <Field label={t('hospital')} value={hospital} onChangeText={setHospital} placeholder={t('hospitalPh')} />
          </Card>
        </View>
      </>
    );
    footer = foot(() => go(3), t('next'));
  } else if (step === 3) {
    body = (
      <>
        {head(t('buddyTitle'), t('buddySub'))}
        <View style={{ padding: 16 }}>
          <Card>
            <Field label={t('theirName')} value={bname} onChangeText={setBname} placeholder={t('theirNamePh')} />
            <Field label={t('theirMobile')} value={bphone} onChangeText={setBphone} keyboardType="phone-pad" placeholder="05X-XXX-XXXX" />
          </Card>
          <Note>{t('buddyNoteM1')}</Note>
        </View>
      </>
    );
    footer = foot(() => go(4), bname.trim() ? t('next') : t('skipForNow'));
  } else {
    body = (
      <>
        {head(t('remTitle'), t('remSub'))}
        <View style={{ padding: 16 }}>
          <Card>
            <Text style={{ color: C.ink, fontSize: 16 }}>{t('remBody')}</Text>
          </Card>
          <Note>{t('remNote')}</Note>
        </View>
      </>
    );
    footer = foot(() => finish(), t('remFinish'));
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled">
        {body}
      </ScrollView>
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
