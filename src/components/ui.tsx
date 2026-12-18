import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme';

const noOutline = { outlineStyle: 'none' } as object;

export function Btn({ label, onPress, kind = 'plain', disabled, a11y }: {
  label: string; onPress: () => void; kind?: 'plain' | 'primary' | 'danger'; disabled?: boolean; a11y?: string;
}) {
  const t = useTheme();
  const color = kind === 'danger' ? t.danger : kind === 'primary' ? '#fff' : t.accent;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={a11y ?? label}
      style={[s.btn, kind === 'primary' && { backgroundColor: t.accent }, kind !== 'primary' && { backgroundColor: t.card }, disabled && { opacity: 0.4 }]}>
      <Text style={{ color, fontWeight: '600', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, a11y }: { label: string; active?: boolean; onPress: () => void; a11y?: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label} accessibilityState={{ selected: !!active }}
      style={[s.chip, { backgroundColor: active ? t.accent : t.card, borderColor: active ? t.accent : t.line }]}>
      <Text style={{ color: active ? '#fff' : t.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export const ChipRow = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={[s.row, style]} keyboardShouldPersistTaps="handled">
    {children}
  </ScrollView>
);

export function Input(props: TextInputProps) {
  const t = useTheme();
  return <TextInput placeholderTextColor={t.sub} {...props}
    style={[s.input, { backgroundColor: t.card, color: t.text, borderColor: t.line }, noOutline, props.style]} />;
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return <View style={s.seg}>{options.map((o) => <Chip key={o.v} label={o.label} active={o.v === value} onPress={() => onChange(o.v)} />)}</View>;
}

export function SwitchRow({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <View style={s.switchRow}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ color: t.text, fontSize: 16 }}>{label}</Text>
        {sub ? <Text style={{ color: t.sub, fontSize: 13, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: t.accent }} />
    </View>
  );
}

export function Label({ children }: { children: string }) {
  const t = useTheme();
  return <Text style={{ color: t.sub, fontSize: 13, fontWeight: '600', marginTop: 14, marginBottom: 6, textTransform: 'uppercase' }}>{children}</Text>;
}

const s = StyleSheet.create({
  btn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, minHeight: 36, justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 6, alignItems: 'center' },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, borderWidth: StyleSheet.hairlineWidth },
  seg: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
});
