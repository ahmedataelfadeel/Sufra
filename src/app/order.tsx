import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, ScrollView, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Button, Reveal, Segmented, T, Tap } from '../components/ui';
import { demoMenu, money, orderLinks, orderTotals, type MenuItem } from '../data/menu';
import { useStore } from '../data/store';
import { CSS_EASE_OUT, duration } from '../motion';
import { color, font, radius, space } from '../theme';

type Mode = 'pickup' | 'delivery';
type Step = 'menu' | 'checkout' | 'sent';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/**
 * Order inside Sufra: menu, cart, checkout. This build is a demo: the menu is a sample, prices
 * are placeholders and nothing is charged or sent. Links out to real ordering apps sit below.
 */
export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { restaurant, me, addOrder } = useStore();
  const place = restaurant(id);
  const menu = useMemo(() => (place ? demoMenu(place) : []), [place]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<Mode>('pickup');
  const [step, setStep] = useState<Step>('menu');
  const [note, setNote] = useState('');

  if (!place) return <T style={{ padding: space.xl }}>We couldn’t find that place.</T>;

  const lines = menu.filter((m) => cart[m.id]).map((m) => ({ ...m, qty: cart[m.id] }));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const t = orderTotals(lines, mode);
  const add = (m: MenuItem, d: number) => setCart((c) => ({ ...c, [m.id]: Math.max(0, (c[m.id] ?? 0) + d) }));
  const sections = (['Mains', 'Sides', 'Drinks'] as const).map((s) => ({ s, items: menu.filter((m) => m.section === s) })).filter((x) => x.items.length);
  const bottomPad = Math.max(insets.bottom, space.md);

  if (step === 'sent') {
    return (
      <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top + 64, paddingHorizontal: space.lg, paddingBottom: bottomPad }}>
        <Animated.View style={{ flex: 1, animationName: { from: { opacity: 0, transform: [{ translateY: 8 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } }, animationDuration: duration.enter, animationTimingFunction: CSS_EASE_OUT }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: color.olive, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={32} color={color.paper} strokeWidth={2.4} />
          </View>
          <T v="display" style={{ marginTop: space.xl }}>
            Order placed
          </T>
          <T v="body" style={{ marginTop: space.sm, color: color.inkSoft }}>
            {place.name} · {mode === 'pickup' ? 'Pickup in about 20 minutes' : 'Delivery in about 35 minutes'}
          </T>
          <View style={{ marginTop: space.xxl, gap: space.lg }}>
            {['Sent to the restaurant', 'Being made', mode === 'pickup' ? 'Ready for pickup' : 'On the way'].map((s, i) => (
              <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: i === 0 ? color.olive : 'transparent', borderWidth: i === 0 ? 0 : 1.5, borderColor: color.lineStrong }} />
                <T v={i === 0 ? 'bodyStrong' : 'body'} style={i === 0 ? undefined : { color: color.muted }}>
                  {s}
                </T>
              </View>
            ))}
          </View>
          <View style={{ marginTop: space.xxl, padding: space.md, borderRadius: radius.md, backgroundColor: color.sunken }}>
            <T v="small">This is a demo order. Nothing was charged and nothing was sent to {place.name}.</T>
          </View>
        </Animated.View>
        <Button label="Done" onPress={back} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: space.sm, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <Tap onPress={() => (step === 'checkout' ? setStep('menu') : back())} accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chevronLeft" size={24} />
        </Tap>
        <T v="heading" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>
          {step === 'checkout' ? 'Checkout' : `Order from ${place.name}`}
        </T>
        <View style={{ width: 44 }} />
      </View>

      {step === 'menu' ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
          <View style={{ paddingHorizontal: space.lg, borderBottomWidth: 1, borderBottomColor: color.line }}>
            <Segmented options={[{ key: 'pickup', label: 'Pickup' }, { key: 'delivery', label: 'Delivery' }]} value={mode} onChange={setMode} />
          </View>
          <View style={{ marginHorizontal: space.lg, marginTop: space.lg, padding: space.md, borderRadius: radius.md, backgroundColor: color.sunken }}>
            <T v="small">Sample menu with placeholder prices. Ordering in Sufra is a demo in this build.</T>
          </View>
          {sections.map(({ s, items }) => (
            <View key={s} style={{ marginTop: space.xl }}>
              <T v="eyebrow" style={{ paddingHorizontal: space.lg, marginBottom: space.xs }}>
                {s}
              </T>
              {items.map((m, i) => {
                const q = cart[m.id] ?? 0;
                return (
                  <View key={m.id}>
                    {i > 0 && <View style={{ height: 1, marginHorizontal: space.lg, backgroundColor: color.line }} />}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md }}>
                      <View style={{ flex: 1 }}>
                        <T v="bodyStrong">{m.name}</T>
                        <T v="small" style={{ fontVariant: ['tabular-nums'] }}>
                          {money(m.price)}
                        </T>
                      </View>
                      {q > 0 ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 999, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.card }}>
                          <Tap haptic onPress={() => add(m, -1)} accessibilityLabel={`Remove one ${m.name}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                            <T v="heading">−</T>
                          </Tap>
                          <Reveal trigger={q} fromScale={0.8} ms={duration.pop}>
                            <T v="bodyStrong" style={{ width: 20, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
                              {q}
                            </T>
                          </Reveal>
                          <Tap haptic onPress={() => add(m, 1)} accessibilityLabel={`Add another ${m.name}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                            <Icon name="plus" size={18} strokeWidth={2.2} />
                          </Tap>
                        </View>
                      ) : (
                        <Tap
                          haptic
                          onPress={() => add(m, 1)}
                          accessibilityLabel={`Add ${m.name}`}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 44, paddingHorizontal: space.lg, borderRadius: 999, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.card }}
                        >
                          <Icon name="plus" size={16} strokeWidth={2.2} />
                          <T v="smallStrong">Add</T>
                        </Tap>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          ))}

          <View style={{ marginHorizontal: space.lg, marginTop: space.xxl, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: color.line }}>
            <T v="eyebrow">Or order through</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
              {orderLinks(place).map((l) => (
                <Tap
                  key={l.label}
                  onPress={() => Linking.openURL(l.url)}
                  style={{ height: 44, paddingHorizontal: space.lg, justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.card }}
                >
                  <T v="smallStrong">{l.label}</T>
                </Tap>
              ))}
            </View>
            <T v="caption" style={{ marginTop: space.sm }}>
              These open a search on each service. We haven’t checked that every place is listed there.
            </T>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: 120 }}>
          <T v="small">
            {mode === 'pickup' ? 'Pickup' : 'Delivery'} · {place.name}
          </T>
          <View style={{ marginTop: space.md, gap: space.sm }}>
            {lines.map((l) => (
              <View key={l.id} style={{ flexDirection: 'row' }}>
                <T v="bodyStrong" style={{ width: 32, fontVariant: ['tabular-nums'] }}>
                  {l.qty}×
                </T>
                <T style={{ flex: 1 }}>{l.name}</T>
                <T style={{ fontVariant: ['tabular-nums'] }}>{money(l.price * l.qty)}</T>
              </View>
            ))}
          </View>
          <View style={{ marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: color.line, gap: 4 }}>
            <Row label="Subtotal" value={money(t.subtotal)} />
            <Row label="Service fee" value={money(t.service)} />
            {mode === 'delivery' && <Row label="Delivery" value={money(t.delivery)} />}
            <Row label="Total" value={money(t.total)} strong />
          </View>
          <T v="eyebrow" style={{ marginTop: space.xl, marginBottom: space.sm }}>
            Note for the restaurant
          </T>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Extra garlic sauce, no onions…"
            placeholderTextColor={color.muted}
            style={{ height: 44, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.card, fontFamily: font.body, fontSize: 16, color: color.ink, outlineWidth: 0 }}
          />
          <View style={{ marginTop: space.xl, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.card }}>
            <T v="smallStrong">{mode === 'pickup' ? `Pickup for ${me.name.split(' ')[0]}` : 'Deliver to USC campus'}</T>
            <T v="small">{mode === 'pickup' ? place.address : 'Demo address'} · ASAP</T>
          </View>
          <T v="caption" style={{ marginTop: space.md }}>
            Demo checkout: no payment is taken and the order isn’t sent.
          </T>
        </ScrollView>
      )}

      {count > 0 && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: bottomPad, backgroundColor: color.paper, borderTopWidth: 1, borderTopColor: color.line }}>
          <Tap
            haptic
            onPress={() => {
              if (step === 'checkout') addOrder({ restaurantId: place.id, total: t.total, createdAt: new Date().toISOString() });
              setStep(step === 'menu' ? 'checkout' : 'sent');
            }}
            accessibilityLabel={step === 'menu' ? `View cart, ${count} items` : 'Place order'}
            style={{ height: 48, borderRadius: radius.md, backgroundColor: color.maroon, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg }}
          >
            <T v="bodyStrong" style={{ color: color.white }}>
              {step === 'menu' ? `View cart · ${count} ${count === 1 ? 'item' : 'items'}` : 'Place order'}
            </T>
            <T v="bodyStrong" style={{ color: color.white, fontVariant: ['tabular-nums'] }}>
              {money(step === 'menu' ? t.subtotal : t.total)}
            </T>
          </Tap>
        </View>
      )}
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', marginTop: strong ? 4 : 0 }}>
      <T v={strong ? 'bodyStrong' : 'small'} style={{ flex: 1 }}>
        {label}
      </T>
      <T v={strong ? 'bodyStrong' : 'small'} style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </T>
    </View>
  );
}
