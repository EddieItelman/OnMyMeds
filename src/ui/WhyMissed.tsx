import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dose, MissReason, shortName } from '../domain/model';
import { Alert, Btn, C, Note, Step } from './kit';
import { EmergencyAlert, hmoOf, hospitalOf, Pharmacies, PhoneRow } from './Screens';
import type { AppState } from '../domain/model';

export type WhyAction = { type: 'take' } | { type: 'snooze'; minutes: number } | { type: 'close' };

export function WhyMissed(p: {
  dose: Dose | null;
  state: AppState;
  onReason: (r: MissReason) => void;
  onAction: (a: WhyAction) => void;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<MissReason | null>(null);
  useEffect(() => setStep(null), [p.dose?.key]);
  const d = p.dose;
  if (!d) return null;
  const m = d.med;
  const nm = shortName(m);
  const h = hmoOf(p.state);
  const pick = (r: MissReason) => {
    p.onReason(r);
    setStep(r);
  };

  let title = '';
  let body: React.ReactNode = null;
  if (!step) {
    title = `Why haven’t you taken ${nm}?`;
    body = (
      <>
        <Note>
          {m.dose} · due {d.time}
          {m.critical ? ' · critical' : ''}
        </Note>
        {(
          [
            ['forgot', 'I forgot', 'It happens. Let’s sort it out now.'],
            ['none', 'I don’t have any pills', 'Ran out, or didn’t fill the prescription'],
            ['side', 'Side effects or I feel unwell', ''],
            ['other', 'Another reason', ''],
          ] as [MissReason, string, string][]
        ).map(([k, t, sub]) => (
          <Pressable key={k} accessibilityRole="button" onPress={() => pick(k)} style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, marginTop: 10 }}>
            <Text style={{ fontSize: 17, fontWeight: '600', color: C.ink }}>{t}</Text>
            {sub ? <Text style={{ fontSize: 14, color: C.mute }}>{sub}</Text> : null}
          </Pressable>
        ))}
      </>
    );
  } else if (step === 'forgot') {
    title = `Take ${nm} now`;
    body = (
      <>
        {m.critical ? (
          <Alert red>This medicine keeps your stent from clotting. Take it as soon as you remember.</Alert>
        ) : (
          <Alert>Take it now. If it’s almost time for your next dose, skip this one instead. Never take a double dose.</Alert>
        )}
        <Btn label="I’ve taken it" onPress={() => p.onAction({ type: 'take' })} />
        <Btn label="Remind me in 30 min" kind="alt" onPress={() => p.onAction({ type: 'snooze', minutes: 30 })} />
      </>
    );
  } else if (step === 'none') {
    title = `Let’s get you ${nm}`;
    body = (
      <>
        <Note>Work through these in order.</Note>
        <Step n={1} title="Pick it up at a pharmacy">
          <Pharmacies />
          <Text style={{ color: C.mute, fontSize: 12 }}>Sample pharmacies, not real listings yet.</Text>
        </Step>
        <Step n={2} title={`Call ${h.name}`}>
          <Text style={{ color: C.mute, fontSize: 15 }}>No prescription left? The call centre can renew it or point you to an open pharmacy.</Text>
          <PhoneRow first name={`${h.name} call centre`} phone={h.phone} />
        </Step>
        {m.critical ? (
          <Step n={3} crit title="Still no pills today? Go to the hospital">
            <Text style={{ color: '#fff', fontSize: 15 }}>
              Don’t go to sleep without it. Go to the cardiology department or emergency room at {hospitalOf(p.state)}. Say you have a stent and ran out of {nm}. They can give a prescription or pills to bridge you.
            </Text>
          </Step>
        ) : (
          <Alert>Missing one dose of {nm} isn’t dangerous. Restart as soon as you have it, and don’t double up.</Alert>
        )}
        <Btn label="I got it and took it" onPress={() => p.onAction({ type: 'take' })} />
        <Btn label="Remind me in 1 hour" kind="alt" onPress={() => p.onAction({ type: 'snooze', minutes: 60 })} />
      </>
    );
  } else if (step === 'side') {
    title = 'Talk to your doctor before stopping';
    body = (
      <>
        {m.critical ? (
          <Alert red>Do not stop {nm} on your own. Stopping antiplatelets early after a stent can cause a heart attack. Call your cardiologist or family doctor today.</Alert>
        ) : (
          <Alert>Don’t stop on your own. Call your family doctor; there is often a dose or drug that suits you better.</Alert>
        )}
        <EmergencyAlert />
        <Btn label="I’ve taken it anyway" onPress={() => p.onAction({ type: 'take' })} />
        <Btn label="Note it and close" kind="alt" onPress={() => p.onAction({ type: 'close' })} />
      </>
    );
  } else {
    title = 'Thanks for telling us';
    body = (
      <>
        <Note>We’ll note it so your doctor can see the pattern.</Note>
        {m.critical ? <Alert red>{nm} is critical. If anything stops you taking it today, call your cardiologist.</Alert> : null}
        <Btn label="I’ve taken it" onPress={() => p.onAction({ type: 'take' })} />
        <Btn label="Note it and close" kind="alt" onPress={() => p.onAction({ type: 'close' })} />
      </>
    );
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={() => p.onAction({ type: 'close' })}>
      <Pressable accessibilityLabel="Close" onPress={() => p.onAction({ type: 'close' })} style={{ flex: 1, backgroundColor: 'rgba(20,5,10,.5)' }} />
      <View style={{ maxHeight: '92%', backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <Text accessibilityRole="header" style={{ flex: 1, fontSize: 24, fontWeight: '700', color: C.ink, lineHeight: 28 }}>
              {title}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => p.onAction({ type: 'close' })} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 22, color: C.ink }}>×</Text>
            </Pressable>
          </View>
          {body}
        </ScrollView>
      </View>
    </Modal>
  );
}
