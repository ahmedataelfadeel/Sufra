import { useMemo, useState } from 'react';
import { FlatList, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { PlaceRow } from '../../components/PlaceRow';
import { PlacesMap } from '../../components/PlacesMap';
import { Chip, Divider, T, Tap, priceLabel } from '../../components/ui';
import { matchedDish, matchesFilters, matchesQuery, milesFrom, useStore } from '../../data/store';
import type { HalalFilter } from '../../data/types';
import { color, font, radius, space } from '../../theme';

const FILTERS: { key: HalalFilter; label: string; excludes?: HalalFilter }[] = [
  { key: 'zabiha', label: 'Zabiha', excludes: 'nonZabiha' },
  { key: 'nonZabiha', label: 'Non-zabiha', excludes: 'zabiha' },
  { key: 'hand', label: 'Hand-slaughtered', excludes: 'machine' },
  { key: 'machine', label: 'Machine-slaughtered', excludes: 'hand' },
  { key: 'noAlcohol', label: 'No alcohol' },
  { key: 'noPork', label: 'No pork' },
  { key: 'certified', label: 'Certified only' },
];

const SUGGESTIONS = ['birria', 'biryani', 'shawarma', 'wings', 'kunafa', 'chai'];

type Sort = 'top' | 'near';

export default function Explore() {
  const insets = useSafeAreaInsets();
  const { restaurants, stats } = useStore();
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<Set<HalalFilter>>(new Set());
  const [view, setView] = useState<'list' | 'map'>('list');
  const [sort, setSort] = useState<Sort>('top');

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

  const results = useMemo(() => {
    const list = restaurants.filter((r) => matchesQuery(r, q) && matchesFilters(r, filters));
    return list.sort((a, b) => (sort === 'top' ? stats(b.id).avg - stats(a.id).avg : milesFrom(a) - milesFrom(b)));
  }, [restaurants, q, filters, sort, stats]);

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
            value={q}
            onChangeText={setQ}
            placeholder="Search a dish, like “birria”"
            placeholderTextColor={color.muted}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            style={{ flex: 1, fontFamily: font.body, fontSize: 15, color: color.ink, height: 44, outlineWidth: 0 }}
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

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 34, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm, alignItems: 'center' }}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} active={filters.has(f.key)} onPress={() => toggle(f)} />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <T v="small" style={{ flex: 1 }}>
          <T v="smallStrong">{results.length}</T> {results.length === 1 ? 'place' : 'places'}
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
        <Tap haptic onPress={() => setView(view === 'list' ? 'map' : 'list')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={view === 'list' ? 'map' : 'list'} size={18} color={color.maroon} />
          <T v="smallStrong" style={{ color: color.maroon }}>
            {view === 'list' ? 'Map' : 'List'}
          </T>
        </Tap>
      </View>

      {view === 'map' ? (
        <PlacesMap places={results} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(r) => r.id}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={() => <Divider inset={space.lg + 22 + space.md} />}
          renderItem={({ item, index }) => {
            const dish = matchedDish(item, q);
            return (
              <PlaceRow
                place={item}
                rank={index + 1}
                subtitle={`${dish ? `${dish[0].toUpperCase()}${dish.slice(1)} · ` : ''}${item.cuisine} · ${priceLabel(item.price)} · ${milesFrom(item).toFixed(1)} mi`}
              />
            );
          }}
          ListEmptyComponent={
            <View style={{ padding: space.xxl, alignItems: 'center' }}>
              <T v="heading">Nothing yet</T>
              <T v="small" style={{ textAlign: 'center', marginTop: space.xs }}>
                No verified spots match. Try fewer filters, or tell us a place we should check.
              </T>
            </View>
          }
          contentContainerStyle={{ paddingBottom: space.xxxl }}
        />
      )}
    </View>
  );
}
