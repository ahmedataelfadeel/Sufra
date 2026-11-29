import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { PlaceRow } from '../../components/PlaceRow';
import { PlacesMap } from '../../components/PlacesMap';
import { Chip, Divider, T, Tap, dot, priceLabel } from '../../components/ui';
import { ANCHORS, type Anchor, fmtMiles, matchedDish, matchesFilters, matchesQuery, milesFrom, useStore } from '../../data/store';
import type { HalalFilter } from '../../data/types';
import { usePrefs } from '../../data/usePrefs';
import { color, font, radius, space } from '../../theme';

const FILTERS: { key: HalalFilter; label: string; excludes?: HalalFilter }[] = [
  { key: 'zabiha', label: 'Zabiha', excludes: 'nonZabiha' },
  { key: 'nonZabiha', label: 'Non-zabiha', excludes: 'zabiha' },
  { key: 'hand', label: 'Hand-slaughtered', excludes: 'machine' },
  { key: 'machine', label: 'Machine-slaughtered', excludes: 'hand' },
  { key: 'noPork', label: 'No pork' },
  { key: 'noAlcohol', label: 'No alcohol or wine' },
  { key: 'noCross', label: 'No cross-contamination' },
];

const SUGGESTIONS = ['birria', 'biryani', 'shawarma', 'dumplings', 'burger', 'koobideh'];

type Sort = 'top' | 'near';

const PAGE = 40;

export default function Explore() {
  const insets = useSafeAreaInsets();
  const { restaurants, stats } = useStore();
  const params = useLocalSearchParams<{ focus?: string; view?: 'list' | 'map'; open?: string }>();
  const input = useRef<{ focus: () => void } | null>(null);
  // The feed's search bar opens Explore with the field focused.
  useEffect(() => { if (params.focus) setTimeout(() => input.current?.focus(), 50); }, [params.focus]);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<Set<HalalFilter>>(new Set());
  // The Map tab opens on the map; search and the quick actions open the list.
  const [view, setView] = useState<'list' | 'map'>(params.view ?? 'map');
  useEffect(() => { if (params.view) setView(params.view); }, [params.view, params.focus]);
  const openNow = params.open === '1';
  const [sort, setSort] = useState<Sort>('near');
  const [anchor, setAnchor] = useState<Anchor>(ANCHORS[0]);
  const [certifiedOnly, setCertifiedOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const { visible, answered } = usePrefs();
  const [mineOnly, setMineOnly] = useState(true);
  const tailored = answered && mineOnly;

  const toggle = (f: (typeof FILTERS)[number]) =>
    setFilters((prev) => {
      const next = new Set(prev);
      if (next.has(f.key)) next.delete(f.key);
      else {
        next.add(f.key);
        if (f.excludes) next.delete(f.excludes);
      }
      return next;
    });

  // Distance is from the chosen anchor. Top rated still breaks ties by distance
  // so places nobody has rated yet don't all pile up in random order.
  const results = useMemo(() => {
    const dist = new Map(restaurants.map((r) => [r.id, milesFrom(r, anchor)]));
    const list = restaurants.filter((r) => matchesQuery(r, q) && matchesFilters(r, filters) && (!certifiedOnly || r.halal.path === 'certified') && (!tailored || visible(r)));
    return list
      .map((r) => ({ r, d: dist.get(r.id)!, s: stats(r.id).avg }))
      .sort((a, b) => (sort === 'top' ? b.s - a.s || a.d - b.d : a.d - b.d))
      .map((x) => ({ ...x.r, _miles: x.d }));
  }, [restaurants, q, filters, sort, stats, anchor, certifiedOnly, tailored, visible]);
  const shown = results.slice(0, limit);
  useEffect(() => setLimit(PAGE), [q, filters, sort, certifiedOnly, tailored]);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top + space.md }}>
      <View style={{ paddingHorizontal: space.lg }}>
        <T v="display">Explore</T>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            marginTop: space.md,
            height: 44,
            paddingHorizontal: space.md,
            borderRadius: radius.md,
            backgroundColor: color.sunken,
          }}
        >
          <Icon name="search" size={18} color={color.muted} />
          <TextInput
            ref={input as never}
            value={q}
            onChangeText={setQ}
            placeholder="Search a dish, like “birria”"
            placeholderTextColor={color.muted}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            style={{ flex: 1, fontFamily: font.body, fontSize: 16, color: color.ink, height: 44, outlineWidth: 0 }}
          />
          {q.length > 0 && (
            <Tap onPress={() => setQ('')} accessibilityLabel="Clear search">
              <Icon name="close" size={16} color={color.muted} />
            </Tap>
          )}
        </View>
        {q.length === 0 && (
          <T v="caption" style={{ marginTop: space.sm }}>
            Everything here is halal, so skip the word.{'  '}
            {SUGGESTIONS.map((s, i) => (
              <T key={s} v="caption" style={{ color: color.maroon, fontFamily: font.semibold }} onPress={() => setQ(s)}>
                {s}
                {i < SUGGESTIONS.length - 1 ? '  ' : ''}
              </T>
            ))}
          </T>
        )}
      </View>

      {answered && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, marginTop: space.md }}>
          <Icon name="shield" size={16} color={color.maroon} />
          <T v="small" style={{ flex: 1 }}>
            {tailored ? 'Showing places that fit your halal standard. ' : 'Showing every place. '}
            <T v="smallStrong" style={{ color: color.maroon }} onPress={() => setMineOnly((v) => !v)}>
              {tailored ? 'Show all' : 'Only mine'}
            </T>
          </T>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 36, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm, alignItems: 'center' }}>
        <Chip label="Certified" active={certifiedOnly} onPress={() => setCertifiedOnly((v) => !v)} />
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} active={filters.has(f.key)} onPress={() => toggle(f)} />
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.lg, alignItems: 'center' }}>
        <T v="eyebrow">Near</T>
        {ANCHORS.map((a) => {
          const on = a.key === anchor.key;
          return (
            <Tap key={a.key} haptic onPress={() => { setAnchor(a); setLimit(PAGE); }}>
              <T v="small" style={{ color: on ? color.maroon : color.inkSoft, fontFamily: on ? font.semibold : font.medium, textDecorationLine: on ? 'underline' : 'none' }}>
                {a.label}
              </T>
            </Tap>
          );
        })}
      </ScrollView>

      {openNow && (
        <View style={{ flexDirection: 'row', gap: space.sm, marginHorizontal: space.lg, marginTop: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: color.sunken }}>
          <Icon name="clock" size={16} color={color.inkSoft} />
          <T v="small" style={{ flex: 1 }}>Opening hours aren’t in Sufra yet, so we can’t tell what’s open right now. Each restaurant page will show hours once the public listing data is connected.</T>
        </View>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <T v="small" style={{ flex: 1 }}>
          <T v="smallStrong">{results.length.toLocaleString('en-US')}</T> {results.length === 1 ? 'place' : 'places'}
          {view === 'list' && (
            <>
              {' · '}
              <T v="small" style={{ color: sort === 'top' ? color.ink : color.muted, fontFamily: sort === 'top' ? font.semibold : font.body }} onPress={() => setSort('top')}>
                Top rated
              </T>
              {'  '}
              <T v="small" style={{ color: sort === 'near' ? color.ink : color.muted, fontFamily: sort === 'near' ? font.semibold : font.body }} onPress={() => setSort('near')}>
                Nearest
              </T>
            </>
          )}
        </T>
        <Tap haptic onPress={() => setView(view === 'list' ? 'map' : 'list')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name={view === 'list' ? 'map' : 'list'} size={18} color={color.maroon} />
          <T v="smallStrong" style={{ color: color.maroon }}>
            {view === 'list' ? 'Map' : 'List'}
          </T>
        </Tap>
      </View>

      {view === 'map' ? (
        <PlacesMap places={results} center={anchor} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(r) => r.id}
          onEndReached={() => limit < results.length && setLimit((l) => l + PAGE)}
          onEndReachedThreshold={0.6}
          initialNumToRender={12}
          windowSize={7}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={() => <Divider inset={space.lg + 22 + space.md} />}
          renderItem={({ item, index }) => {
            const dish = matchedDish(item, q);
            return (
              <PlaceRow
                place={item}
                rank={index + 1}
                subtitle={dot(dish && `${dish[0].toUpperCase()}${dish.slice(1)}`, item.cuisine, fmtMiles(item._miles), priceLabel(item.price), item.neighborhood)}
              />
            );
          }}
          ListEmptyComponent={
            <View style={{ padding: space.xxl, alignItems: 'center' }}>
              <T v="heading">Nothing yet</T>
              <T v="small" style={{ textAlign: 'center', marginTop: space.xs }}>
                {tailored ? 'No places match your standard and filters. Try fewer filters, or tap Show all.' : 'No verified spots match. Try fewer filters, or tell us a place we should check.'}
              </T>
            </View>
          }
          ListFooterComponent={
            results.length > shown.length ? (
              <T v="caption" style={{ textAlign: 'center', padding: space.lg }}>
                Showing {shown.length} of {results.length}. Keep scrolling for more.
              </T>
            ) : results.length > 0 ? (
              <T v="caption" style={{ textAlign: 'center', padding: space.lg }}>
                {results.length} certified and listed places. Certified listings come from HMS and HFSAA.
              </T>
            ) : undefined
          }
          contentContainerStyle={{ paddingBottom: space.xxxl }}
        />
      )}
    </View>
  );
}
