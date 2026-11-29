import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Platform, Pressable, Text as RNText, StyleSheet, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { color, font, radius, scoreTone, space } from '../theme';
import type { User } from '../data/types';

// ── Type ───────────────────────────────────────────────────────────────────

type Variant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'small' | 'smallStrong' | 'caption' | 'eyebrow' | 'quote';

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: font.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.6, color: color.ink },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.3, color: color.ink },
  heading: { fontFamily: font.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.15, color: color.ink },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.ink },
  bodyStrong: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: color.ink },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.inkSoft },
  smallStrong: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: color.ink },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16, color: color.muted },
  eyebrow: { fontFamily: font.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase', color: color.muted },
  quote: { fontFamily: font.displayItalic, fontSize: 16, lineHeight: 22, color: color.ink },
};

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <RNText {...rest} style={[variants[v], style]} />;
}

// ── Pressable with a quiet press state and a light haptic ──────────────────

export function Tap({
  onPress,
  children,
  style,
  haptic,
  hitSlop = 6,
  accessibilityLabel,
}: {
  onPress?: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
  hitSlop?: number;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={hitSlop}
      onPress={() => {
        if (haptic && Platform.OS !== 'web') Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  );
}

// ── Score badge: the number is the hero, like a grade on a paper ───────────

export function Score({ value, size = 'md', label }: { value: number; size?: 'sm' | 'md' | 'lg'; label?: string }) {
  const tone = scoreTone(value);
  const d = size === 'lg' ? 64 : size === 'md' ? 42 : 34;
  const fs = size === 'lg' ? 24 : size === 'md' ? 16 : 13.5;
  return (
    <View style={{ alignItems: 'center' }}>
      <View
        style={{
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: tone.bg,
          borderWidth: tone.bg === tone.ring ? 0 : 1.25,
          borderColor: tone.ring,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <RNText style={{ fontFamily: font.displayBold, fontSize: fs, color: tone.fg, letterSpacing: -0.3, fontVariant: ['tabular-nums'] }}>
          {value.toFixed(1)}
        </RNText>
      </View>
      {label ? <T v="caption" style={{ marginTop: 4, fontSize: 11 }}>{label}</T> : null}
    </View>
  );
}

// ── Avatar: initials on a chosen tint, no stock faces ──────────────────────

export function Avatar({ user, size = 36, ring }: { user: User; size?: number; ring?: boolean }) {
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: user.tint,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 2 : 0,
        borderColor: color.paper,
      }}
    >
      <RNText style={{ fontFamily: font.semibold, fontSize: size * 0.38, color: color.ink, opacity: 0.85 }}>{initials}</RNText>
    </View>
  );
}

export function AvatarStack({ users, size = 22 }: { users: User[]; size?: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {users.slice(0, 3).map((u, i) => (
        <View key={u.id} style={{ marginLeft: i === 0 ? 0 : -size * 0.3 }}>
          <Avatar user={u} size={size} ring />
        </View>
      ))}
    </View>
  );
}

// ── Tags ───────────────────────────────────────────────────────────────────

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'maroon' | 'olive' | 'ochre' }) {
  const t = {
    neutral: { bg: color.sunken, fg: color.inkSoft },
    maroon: { bg: color.maroonTint, fg: color.maroonDeep },
    olive: { bg: color.oliveTint, fg: color.olive },
    ochre: { bg: color.ochreTint, fg: '#7A5716' },
  }[tone];
  return (
    <View style={{ backgroundColor: t.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm }}>
      <RNText style={{ fontFamily: font.medium, fontSize: 12, color: t.fg }}>{children}</RNText>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Tap
      haptic
      onPress={onPress}
      style={[
        styles.chip,
        active && { backgroundColor: color.ink, borderColor: color.ink },
      ]}
    >
      <RNText style={{ fontFamily: font.medium, fontSize: 13, color: active ? color.paper : color.ink }}>{label}</RNText>
    </Tap>
  );
}

// ── Underlined segmented control (Friends / Everyone) ──────────────────────

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: space.xl }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Tap key={o.key} onPress={() => onChange(o.key)} haptic>
            <View style={{ paddingVertical: space.sm, borderBottomWidth: 2, borderBottomColor: on ? color.maroon : 'transparent' }}>
              <RNText style={{ fontFamily: on ? font.semibold : font.medium, fontSize: 15, color: on ? color.ink : color.muted }}>{o.label}</RNText>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color.lineStrong, marginLeft: inset }} />;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = kind === 'primary';
  return (
    <Tap
      haptic
      onPress={disabled ? undefined : onPress}
      style={[
        {
          height: 46,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: space.lg,
          backgroundColor: primary ? color.maroon : color.card,
          borderWidth: primary ? 0 : 1,
          borderColor: color.lineStrong,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      <RNText style={{ fontFamily: font.semibold, fontSize: 15, color: primary ? color.white : color.ink }}>{label}</RNText>
    </Tap>
  );
}

export const priceLabel = (p?: 1 | 2 | 3) => (p ? '$'.repeat(p) : '');

/** Join non-empty parts with a middle dot. */
export const dot = (...parts: (string | false | undefined | null)[]) => parts.filter(Boolean).join(' · ');

const styles = StyleSheet.create({
  chip: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.lineStrong,
    backgroundColor: color.card,
    justifyContent: 'center',
  },
});
