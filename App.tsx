import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState as RNAppState, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getNotificationPermission,
  loadState,
  PermissionState,
  requestNotificationPermission,
  saveState,
  setupNotificationHandler,
  syncReminders,
} from './src/device';
import {
  AppState,
  Dose,
  dosesFor,
  dayKey,
  fmt,
  minutesNow,
  pruneLog,
  takenCount,
  weekHistory,
} from './src/domain/model';
import { C } from './src/ui/kit';
import { Onboarding, SetupResult } from './src/ui/Onboarding';
import { GetMeds, Meds, Support, Today } from './src/ui/Screens';
import { WhyMissed } from './src/ui/WhyMissed';

setupNotificationHandler();

type Tab = 'today' | 'meds' | 'support' | 'help';
const TABS: [Tab, string][] = [
  ['today', 'Today'],
  ['meds', 'My meds'],
  ['support', 'Support'],
  ['help', 'Get meds'],
];

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Main />
    </SafeAreaProvider>
  );
}

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    const sub = RNAppState.addEventListener('change', (st) => st === 'active' && setNow(new Date()));
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, []);
  return now;
}

function Main() {
  const insets = useSafeAreaInsets();
  const now = useNow();
  const today = dayKey(now);
  const [state, setState] = useState<AppState | null>(null);
  const [rerun, setRerun] = useState(false);
  const [tab, setTab] = useState<Tab>('today');
  const [why, setWhy] = useState<Dose | null>(null);
  const [perm, setPerm] = useState<PermissionState>('unsupported');
  const [toast, setToast] = useState('');
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadState().then(setState);
    getNotificationPermission().then(setPerm);
  }, []);

  // Re-plan reminders whenever the app comes back to the front (the queue only covers a few days).
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      getNotificationPermission().then(setPerm);
      setState((cur) => {
        if (cur) syncReminders(cur);
        return cur;
      });
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (state?.setupDone) syncReminders(state);
    // only on first load; later changes go through update()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state === null]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((cur) => {
      if (!cur) return cur;
      const next = fn(cur);
      saveState(next);
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => syncReminders(next), 400);
      return next;
    });
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  if (!state) return <View style={{ flex: 1, backgroundColor: C.brand }} />;

  if (!state.setupDone || rerun) {
    return (
      <Onboarding
        initial={state}
        onDone={async (r: SetupResult) => {
          const p = await requestNotificationPermission();
          setPerm(p);
          update((st) => ({
            ...st,
            setupDone: true,
            meds: r.meds,
            profile: r.profile,
            buddy: { ...st.buddy, ...r.buddy },
            startedOn: st.startedOn || today,
          }));
          setRerun(false);
          setTab('today');
        }}
      />
    );
  }

  const ds = dosesFor(state.meds);
  const dayLog = state.log[today] || {};
  const taken = takenCount(ds, dayLog);
  const nowMin = minutesNow(now);
  const dueNow = ds.filter((d) => nowMin >= d.min && !dayLog[d.key]?.taken);
  const critDue = dueNow.filter((d) => d.med.critical);
  const next = ds.find((d) => nowMin < d.min);
  const msg = critDue.length
    ? `${critDue.length} critical dose${critDue.length > 1 ? 's' : ''} waiting. Antiplatelets keep your stent open.`
    : dueNow.length
      ? `${dueNow.length} dose${dueNow.length > 1 ? 's' : ''} to tick.`
      : ds.length && taken === ds.length
        ? 'All done for today. Well done.'
        : `You’re on track. Next: ${next?.time || 'tomorrow'}.`;
  const week = weekHistory(state, now);
  const greet = nowMin < 12 * 60 ? 'Good morning' : nowMin < 18 * 60 ? 'Good afternoon' : 'Good evening';

  const setEntry = (key: string, fn: (e: AppState['log'][string][string] | undefined) => AppState['log'][string][string] | undefined) =>
    update((st) => {
      const dl = { ...(st.log[today] || {}) };
      const v = fn(dl[key]);
      if (v) dl[key] = v;
      else delete dl[key];
      return { ...st, log: pruneLog({ ...st.log, [today]: dl }, now) };
    });

  const ctx = { state, update, now, today };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: C.brand, paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: '#fff', opacity: 0.9 }}>On My Meds</Text>
            <Text style={{ color: '#fff', opacity: 0.9 }}>
              {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })} · {fmt(nowMin)}
            </Text>
          </View>
          <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 12 }}>
            {greet}
            {state.profile.name ? `, ${state.profile.name}` : ''}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12 }}>
            <View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 10, borderColor: taken === ds.length && ds.length ? '#fff' : 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>
                {taken}/{ds.length}
              </Text>
              <Text style={{ color: '#fff', fontSize: 11, opacity: 0.85 }}>today</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 16, flex: 1, fontWeight: critDue.length ? '700' : '400' }}>{msg}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }} accessibilityLabel="Last 7 days">
            {[...week, { date: now, taken, total: ds.length }].map((w, i) => {
              const full = w.taken !== null && w.total > 0 && w.taken >= w.total;
              const part = w.taken !== null && w.taken > 0 && !full;
              return (
                <View key={i} style={{ flex: 1, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: full ? '#fff' : part ? '#f5a3b2' : 'rgba(255,255,255,.18)', borderWidth: i === 6 ? 2 : 0, borderColor: '#fff' }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: full || part ? C.brand : '#fff' }}>
                    {w.date.toLocaleDateString('en-GB', { weekday: 'short' })}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
        <View style={{ padding: 16 }}>
          {tab === 'today' ? (
            <Today
              {...ctx}
              perm={perm}
              onAskPerm={() => requestNotificationPermission().then((p) => { setPerm(p); syncReminders(state); })}
              onWhy={setWhy}
              onTick={(d) => setEntry(d.key, (e) => (e?.taken ? (e.reason ? { reason: e.reason } : undefined) : { ...e, taken: true, at: fmt(minutesNow(new Date())) }))}
            />
          ) : tab === 'meds' ? (
            <Meds {...ctx} onRerunSetup={() => setRerun(true)} />
          ) : tab === 'support' ? (
            <Support {...ctx} />
          ) : (
            <GetMeds {...ctx} />
          )}
        </View>
      </ScrollView>

      {toast ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + 10, left: 12, right: 12, backgroundColor: '#fff', borderRadius: 16, padding: 12, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, elevation: 6 }}>
          <Text style={{ color: C.ink, fontSize: 15 }}>{toast}</Text>
        </View>
      ) : null}

      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: insets.bottom }}>
        {TABS.map(([k, label]) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={{ flex: 1, alignItems: 'center', paddingVertical: 14 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: tab === k ? C.brand : C.mute }}>{label}</Text>
            <View style={{ height: 3, width: 24, borderRadius: 2, marginTop: 4, backgroundColor: tab === k ? C.brand : 'transparent' }} />
          </Pressable>
        ))}
      </View>

      <WhyMissed
        dose={why}
        state={state}
        onReason={(r) => why && setEntry(why.key, (e) => ({ ...e, reason: r }))}
        onAction={(a) => {
          const d = why;
          setWhy(null);
          if (!d) return;
          if (a.type === 'take') {
            setEntry(d.key, (e) => ({ ...e, taken: true, at: fmt(minutesNow(new Date())) }));
            flash('Ticked. Logged as taken late.');
          } else if (a.type === 'snooze') {
            const at = Date.now() + a.minutes * 60_000;
            update((st) => ({
              ...st,
              snooze: { ...Object.fromEntries(Object.entries(st.snooze).filter(([, t]) => t > Date.now())), [`${today}|${d.key}`]: at },
            }));
            flash(`Okay, we’ll remind you at ${fmt(minutesNow(new Date(at)))}.`);
          }
        }}
      />
    </View>
  );
}
