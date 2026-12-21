import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppState } from '../domain/model';
import { Dose, MissReason, shortName } from '../domain/model';
import { useI18n } from '../i18n';
import { Alert, Btn, C, Note, Step } from './kit';
import { EmergencyAlert, hmoOf, hospitalOf, Pharmacies, PhoneRow } from './Screens';

export type WhyAction = { type: 'take' } | { type: 'snooze'; minutes: number } | { type: 'close' };

const REASONS: MissReason[] = ['forgot', 'none', 'side', 'other'];

export function WhyMissed(p: { dose: Dose | null; state: AppState; onReason: (r: MissReason) => void; onAction: (a: WhyAction) => void }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const [step, setStep] = useState<MissReason | null>(null);
  useEffect(() => setStep(null), [p.dose?.key]);
  const d = p.dose;
  if (!d) return null;
  const m = d.med;
  const nm = shortName(m);
  const hn = t(`hmo_${hmoOf(p.state).id}`);
  const hosp = hospitalOf(p.state, t);
  const pick = (r: MissReason) => {
    p.onReason(r);
    setStep(r);
  };

  let title = '';
  let body: React.ReactNode = null;
  if (!step) {
    title = t('whyTitle', { m: nm });
    body = (
      <>
        <Note>
          {t('dueAt', { dose: m.dose, t: d.time })}
          {m.critical ? ' · ' + t('critLower') : ''}
        </Note>
        {REASONS.map((k) => {
          const sub = k === 'forgot' ? t('optSub_forgot') : k === 'none' ? t('optSub_none') : '';
          return (
            <Pressable key={k} accessibilityRole="button" onPress={() => pick(k)} style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, marginTop: 10 }}>
              <Text style={{ fontSize: 17, fontWeight: '600', color: C.ink }}>{t(`opt_${k}`)}</Text>
              {sub ? <Text style={{ fontSize: 14, color: C.mute }}>{sub}</Text> : null}
            </Pressable>
          );
        })}
      </>
    );
  } else if (step === 'forgot') {
    title = t('forgotTitle', { m: nm });
    body = (
      <>
        {m.critical ? <Alert red>{t('forgotCrit')}</Alert> : <Alert>{t('forgotNon')}</Alert>}
        <Btn label={t('tookIt')} onPress={() => p.onAction({ type: 'take' })} />
        <Btn label={t('remind30')} kind="alt" onPress={() => p.onAction({ type: 'snooze', minutes: 30 })} />
      </>
    );
  } else if (step === 'none') {
    title = t('noneTitle', { m: nm });
    body = (
      <>
        <Note>{t('workOrder')}</Note>
        <Step n={1} title={t('step1')}>
          <Pharmacies />
          <Text style={{ color: C.mute, fontSize: 12 }}>{t('samplePharm')}</Text>
        </Step>
        <Step n={2} title={t('step2', { h: hn })}>
          <Text style={{ color: C.mute, fontSize: 15 }}>{t('step2Body')}</Text>
          <PhoneRow first name={t('callCentre', { h: hn })} phone={hmoOf(p.state).phone} />
        </Step>
        {m.critical ? (
          <Step n={3} crit title={t('step3')}>
            <Text style={{ color: '#fff', fontSize: 15 }}>{t('step3Body', { hosp, m: nm })}</Text>
          </Step>
        ) : (
          <Alert>{t('noneNonCrit', { m: nm })}</Alert>
        )}
        <Btn label={t('gotIt')} onPress={() => p.onAction({ type: 'take' })} />
        <Btn label={t('remind60')} kind="alt" onPress={() => p.onAction({ type: 'snooze', minutes: 60 })} />
      </>
    );
  } else if (step === 'side') {
    title = t('sideTitle');
    body = (
      <>
        {m.critical ? <Alert red>{t('sideCrit', { m: nm })}</Alert> : <Alert>{t('sideNon')}</Alert>}
        <EmergencyAlert />
        <Btn label={t('tookAnyway')} onPress={() => p.onAction({ type: 'take' })} />
        <Btn label={t('noteClose')} kind="alt" onPress={() => p.onAction({ type: 'close' })} />
      </>
    );
  } else {
    title = t('otherTitle');
    body = (
      <>
        <Note>{t('otherNote')}</Note>
        {m.critical ? <Alert red>{t('otherCrit', { m: nm })}</Alert> : null}
        <Btn label={t('tookIt')} onPress={() => p.onAction({ type: 'take' })} />
        <Btn label={t('noteClose')} kind="alt" onPress={() => p.onAction({ type: 'close' })} />
      </>
    );
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={() => p.onAction({ type: 'close' })}>
      <View style={{ flex: 1, direction: lang === 'he' ? 'rtl' : 'ltr' }}>
        <Pressable accessibilityLabel={t('close')} onPress={() => p.onAction({ type: 'close' })} style={{ flex: 1, backgroundColor: 'rgba(20,5,10,.5)' }} />
        <View style={{ maxHeight: '92%', backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <Text accessibilityRole="header" style={{ flex: 1, fontSize: 24, fontWeight: '700', color: C.ink, lineHeight: 30 }}>
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('close')}
                onPress={() => p.onAction({ type: 'close' })}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ fontSize: 22, color: C.ink }}>×</Text>
              </Pressable>
            </View>
            {body}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
