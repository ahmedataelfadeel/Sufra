import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Button, T, Tap } from '../components/ui';
import { OPEN_PREFS, TRUST_OPTIONS, useStore, visibleFor } from '../data/store';
import type { HalalPrefs, TrustSource } from '../data/types';
import { CSS_EASE_OUT, duration } from '../motion';
import { color, font, radius, space } from '../theme';

/**
 * The halal-standard questionnaire. One question a screen, answers you can change later from
 * your profile. Every requirement is optional: "any halal" is a valid standard.
 */
export default function Welcome() {
  const insets = useSafeAreaInsets();
  const editing = useLocalSearchParams<{ edit?: string }>().edit === '1';
  const { prefs, setPrefs, restaurants } = useStore();
  const [p, setP] = useState<HalalPrefs>(prefs ?? OPEN_PREFS);
  const [step, setStep] = useState(editing ? 1 : 0);
  const set = (patch: Partial<HalalPrefs>) => setP((x) => ({ ...x, ...patch }));
  const count = useMemo(() => restaurants.filter((r) => visibleFor(r, p)).length, [restaurants, p]);

  const leave = () => (editing && router.canGoBack() ? router.back() : router.replace('/'));
  const finish = () => {
    setPrefs(p);
    leave();
  };

  const steps: { title: string; body?: string; content: ReactNode; canNext?: boolean }[] = [
    {
      title: 'Halal means different things to different people.',
      body: 'Tell us your standard once and Sufra only shows you places that fit it. It takes a minute, and you can change it any time.',
      content: null,
    },
    {
      title: 'How strict are you on meat?',
      content: (
        <>
          <Group label="Meat">
            <Choice on={!p.zabihaOnly} onPress={() => set({ zabihaOnly: false })} title="Any halal meat" detail="Zabiha or general halal are both fine." />
            <Choice on={p.zabihaOnly} onPress={() => set({ zabihaOnly: true })} title="Zabiha only" detail="Slaughtered by a Muslim with the name of Allah." />
          </Group>
          <Group label="Slaughter">
            <Choice on={!p.handSlaughterOnly} onPress={() => set({ handSlaughterOnly: false })} title="Hand or machine" />
            <Choice on={p.handSlaughterOnly} onPress={() => set({ handSlaughterOnly: true })} title="Hand-slaughtered only" />
          </Group>
        </>
      ),
    },
    {
      title: 'What else is on the menu?',
      body: 'Some halal places also serve pork, alcohol or wine.',
      content: (
        <>
          <Group label="Pork">
            <Choice on={p.noPork} onPress={() => set({ noPork: true })} title="Skip places that serve pork" />
            <Choice on={!p.noPork} onPress={() => set({ noPork: false })} title="Fine if they serve pork" detail="As long as my food is halal." />
          </Group>
          <Group label="Alcohol and wine">
            <Choice on={p.noAlcohol} onPress={() => set({ noAlcohol: true })} title="Skip places that serve alcohol or wine" />
            <Choice on={!p.noAlcohol} onPress={() => set({ noAlcohol: false })} title="Fine if they serve alcohol or wine" />
          </Group>
        </>
      ),
    },
    {
      title: 'How about the kitchen?',
      body: 'Cross-contamination is when halal food shares grills, fryers or utensils with non-halal food.',
      content: (
        <Group label="Cross-contamination">
          <Choice on={p.noCrossContamination} onPress={() => set({ noCrossContamination: true })} title="Avoid it" detail="Halal food must be cooked separately." />
          <Choice on={!p.noCrossContamination} onPress={() => set({ noCrossContamination: false })} title="Not a dealbreaker" />
        </Group>
      ),
    },
    {
      title: 'Whose word do you trust?',
      body: 'Places are only shown when their halal status comes from a source you pick.',
      canNext: p.trust.length > 0,
      content: (
        <Group label="Trusted sources">
          {TRUST_OPTIONS.map((t) => {
            const on = p.trust.includes(t.key);
            return (
              <Choice
                key={t.key}
                multi
                on={on}
                onPress={() => set({ trust: on ? p.trust.filter((k) => k !== t.key) : ([...p.trust, t.key] as TrustSource[]) })}
                title={t.label}
                detail={t.detail}
              />
            );
          })}
        </Group>
      ),
    },
    {
      title: 'When something isn’t confirmed yet?',
      body: 'We only mark facts we’ve confirmed. For most places some details are still unknown.',
      content: (
        <Group label="Unconfirmed details">
          <Choice on={!p.strict} onPress={() => set({ strict: false })} title="Show the place, marked “Not confirmed yet”" detail="Recommended while we fill in the details." />
          <Choice on={p.strict} onPress={() => set({ strict: true })} title="Hide it until it’s confirmed" />
        </Group>
      ),
    },
  ];
  const last = step === steps.length - 1;
  const s = steps[step];

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, height: 56 }}>
        {step > 0 ? (
          <Tap onPress={() => setStep(step - 1)} accessibilityLabel="Back" style={{ width: 40, height: 40, marginLeft: -8, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="chevronLeft" size={24} />
          </Tap>
        ) : (
          <T style={{ fontFamily: font.extrabold, fontSize: 22, letterSpacing: -0.8, color: color.maroon }}>sufra</T>
        )}
        <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
          {steps.map((_, k) => (
            <Animated.View
              key={k}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: k <= step ? color.maroon : color.line,
                transitionProperty: 'backgroundColor',
                transitionDuration: duration.select,
                transitionTimingFunction: CSS_EASE_OUT,
              }}
            />
          ))}
        </View>
        {editing && (
          <Tap onPress={leave} accessibilityLabel="Close" style={{ width: 40, height: 40, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={22} />
          </Tap>
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.xxl, paddingBottom: space.xl }}>
        <Animated.View key={step} style={{ animationName: { from: { opacity: 0, transform: [{ translateY: 8 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } }, animationDuration: duration.enter, animationTimingFunction: CSS_EASE_OUT }}>
          {step === 0 && (
            <T v="eyebrow" style={{ color: color.maroon, marginBottom: space.sm }}>
              Your halal standard
            </T>
          )}
          <T v="display" style={step === 0 ? { fontSize: 40, lineHeight: 44, letterSpacing: -1.2 } : undefined}>
            {s.title}
          </T>
          {s.body && (
            <T v="body" style={{ marginTop: space.md, color: color.inkSoft }}>
              {s.body}
            </T>
          )}
          <View style={{ marginTop: space.xl, gap: space.xl }}>{s.content}</View>
        </Animated.View>
      </ScrollView>

      <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: Math.max(insets.bottom, space.lg), borderTopWidth: 1, borderTopColor: color.line }}>
        {step > 0 && (
          <T v="small" style={{ textAlign: 'center', marginBottom: space.md }} accessibilityLiveRegion="polite">
            <T v="smallStrong">{count.toLocaleString('en-US')}</T> of {restaurants.length.toLocaleString('en-US')} places fit so far
          </T>
        )}
        <Button label={step === 0 ? 'Set my standard' : last ? 'Show me places' : 'Next'} disabled={s.canNext === false} onPress={() => (last ? finish() : setStep(step + 1))} />
        {step === 0 && !editing && (
          <Tap
            onPress={() => {
              setPrefs(OPEN_PREFS);
              router.replace('/');
            }}
            style={{ height: 44, marginTop: space.sm, alignItems: 'center', justifyContent: 'center' }}
          >
            <T v="smallStrong" style={{ color: color.inkSoft }}>
              Skip for now
            </T>
          </Tap>
        )}
      </View>
    </View>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View>
      <T v="eyebrow" style={{ marginBottom: space.sm }}>
        {label}
      </T>
      <View style={{ gap: space.sm }}>{children}</View>
    </View>
  );
}

function Choice({ on, onPress, title, detail, multi }: { on: boolean; onPress: () => void; title: string; detail?: string; multi?: boolean }) {
  return (
    <Tap
      haptic
      onPress={onPress}
      accessibilityLabel={title}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: 56,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: on ? color.maroon : color.lineStrong,
        backgroundColor: on ? color.maroonTint : color.card,
      }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: multi ? 6 : 12,
          borderWidth: 1.5,
          borderColor: on ? color.maroon : color.lineStrong,
          backgroundColor: on ? color.maroon : color.card,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {on && <Icon name="check" size={16} color={color.white} strokeWidth={2.4} />}
      </View>
      <View style={{ flex: 1 }}>
        <T v="bodyStrong">{title}</T>
        {detail && <T v="small">{detail}</T>}
      </View>
    </Tap>
  );
}
