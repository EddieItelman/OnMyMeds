// Shared look and small building blocks.
import React from 'react';
import { isRTL, useI18n } from '../i18n';
import { Pressable, StyleSheet, Switch, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

export const C = {
  bg: '#f4eeea',
  card: '#ffffff',
  ink: '#1d1216',
  mute: '#6f5d63',
  brand: '#7a0f2b',
  brand2: '#f7e3e7',
  line: '#eadde0',
  crit: '#d7261e',
  ok: '#1f7a5a',
  warn: '#b25e00',
  warnBg: '#fff1e0',
};

export function Btn(p: {
  label: string;
  onPress: () => void;
  kind?: 'main' | 'alt' | 'red';
  small?: boolean;
  style?: ViewStyle;
  a11y?: string;
}) {
  const kind = p.kind || 'main';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.a11y}
      onPress={p.onPress}
      style={({ pressed }) => [
        s.btn,
        kind === 'alt' && { backgroundColor: C.brand2 },
        kind === 'red' && { backgroundColor: C.crit },
        p.small && s.btnSm,
        pressed && { opacity: 0.8 },
        p.style,
      ]}
    >
      <Text style={[s.btnTxt, kind === 'alt' && { color: C.ink }, p.small && { fontSize: 14 }]}>{p.label}</Text>
    </Pressable>
  );
}

export function Card(p: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, p.style]}>{p.children}</View>;
}

export function H2(p: { left: string; right?: string }) {
  return (
    <View style={s.h2}>
      <Text style={s.h2t}>{p.left}</Text>
      {p.right ? <Text style={s.h2t}>{p.right}</Text> : null}
    </View>
  );
}

export function Note(p: { children: React.ReactNode }) {
  return <Text style={s.note}>{p.children}</Text>;
}

export function Chip(p: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: p.on }}
      onPress={p.onPress}
      style={[s.chip, p.on && { backgroundColor: C.brand }]}
    >
      <Text style={[s.chipTxt, p.on && { color: '#fff' }]}>{p.label}</Text>
    </Pressable>
  );
}

export function Field(p: TextInputProps & { label: string; hideLabel?: boolean }) {
  const { label, hideLabel, style, ...rest } = p;
  const { lang } = useI18n();
  return (
    <View>
      {hideLabel ? null : <Text style={s.label}>{label}</Text>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#a8979c"
        style={[s.input, { textAlign: isRTL(lang) ? 'right' : 'left' }, style]}
        {...rest}
      />
    </View>
  );
}

export function Toggle(p: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void; color?: string }) {
  return (
    <View style={s.sw}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: C.ink }}>{p.title}</Text>
        {p.sub ? <Text style={{ color: C.mute, fontSize: 13 }}>{p.sub}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={p.title}
        value={p.value}
        onValueChange={p.onChange}
        trackColor={{ true: p.color || C.crit, false: C.line }}
        thumbColor="#fff"
      />
    </View>
  );
}

/** Capsule icon in the drug-class colour, with a red dot for critical drugs. */
export function PillIcon(p: { color: string; critical?: boolean }) {
  return (
    <View style={[s.pillWrap, { backgroundColor: p.color + '22' }]}>
      <View style={[s.pill, { transform: [{ rotate: '-40deg' }] }]}>
        <View style={{ flex: 1, backgroundColor: p.color }} />
        <View style={{ flex: 1, backgroundColor: '#ffffffd9' }} />
      </View>
      {p.critical ? <View style={s.critDot} /> : null}
    </View>
  );
}

export function Tag(p: { label: string }) {
  return (
    <View style={s.tag}>
      <Text style={s.tagTxt}>{p.label}</Text>
    </View>
  );
}

export function Alert(p: { children: React.ReactNode; red?: boolean }) {
  return (
    <View style={[s.alert, p.red && { backgroundColor: C.crit }]}>
      <Text style={{ color: p.red ? '#fff' : C.ink, fontSize: 15 }}>{p.children}</Text>
    </View>
  );
}

export function Step(p: { n: number; title?: string; children?: React.ReactNode; crit?: boolean; style?: ViewStyle }) {
  const fg = p.crit ? '#fff' : C.ink;
  return (
    <View style={[s.step, p.crit && { backgroundColor: C.crit }, p.style]}>
      <View style={[s.stepN, p.crit && { backgroundColor: '#fff' }]}>
        <Text style={{ color: p.crit ? C.crit : '#fff', fontWeight: '700' }}>{p.n}</Text>
      </View>
      <View style={{ flex: 1 }}>
        {p.title ? <Text style={{ fontWeight: '700', fontSize: 17, color: fg, marginTop: 4 }}>{p.title}</Text> : null}
        {p.children}
      </View>
    </View>
  );
}

export const s = StyleSheet.create({
  btn: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 18,
    backgroundColor: C.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  btnSm: { minHeight: 40, paddingHorizontal: 14, marginTop: 0 },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginBottom: 12 },
  h2: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, marginBottom: 8, marginHorizontal: 4 },
  h2t: { fontSize: 15, color: C.mute, fontWeight: '600' },
  note: { fontSize: 13, color: C.mute, marginVertical: 6, marginHorizontal: 4 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: C.brand2,
    justifyContent: 'center',
    marginEnd: 6,
    marginBottom: 6,
  },
  chipTxt: { fontSize: 15, fontWeight: '600', color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  label: { fontSize: 14, color: C.mute, marginTop: 10, marginBottom: 4 },
  input: {
    minHeight: 44,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: C.bg,
    color: C.ink,
  },
  sw: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 10 },
  pillWrap: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pill: { width: 26, height: 12, borderRadius: 6, overflow: 'hidden', flexDirection: 'row' },
  critDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.crit,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  tag: { backgroundColor: C.crit, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1, marginStart: 6 },
  tagTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  alert: { backgroundColor: C.brand2, borderRadius: 14, padding: 12, marginTop: 12 },
  step: { backgroundColor: C.card, borderRadius: 16, padding: 14, marginTop: 10, flexDirection: 'row', gap: 10 },
  stepN: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', gap: 10 },
  ph: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: C.line,
    gap: 8,
  },
});
