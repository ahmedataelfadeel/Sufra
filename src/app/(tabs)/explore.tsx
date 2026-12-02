import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { PlaceRow } from '../../components/PlaceRow';
import { PlacesMap } from '../../components/PlacesMap';
import { Divider, T, Tap, dot, priceLabel } from '../../components/ui';
import { ANCHORS, type Anchor, fmtMiles, matchedDish, matchesQuery, milesFrom, useStore } from '../../data/store';
import { usePrefs } from '../../data/usePrefs';
import { askLocation, resumeLocation, useHere } from '../../data/location';
import { color, font, radius, space } from '../../theme';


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
  // The Map tab opens on the map; search and the quick actions open the list.
  const [view, setView] = useState<'list' | 'map'>(params.view ?? 'map');
  useEffect(() => { if (params.view) setView(params.view); }, [params.view, params.focus]);
  const openNow = params.open === '1';
  const [sort, setSort] = useState<Sort>('near');
  const here = useHere();
  const you = useMemo(() => (here.coords ? { key: 'you', label: 'You', ...here.coords } : undefined), [here.coords]);
  const [picked, setAnchor] = useState<Anchor | null>(null);
  // Once you share your location, Explore centres on you unless you pick another city.
  const anchor = (picked ?? you ?? ANCHORS[0]) as Anchor;
  const anchors = (you ? [you, ...ANCHORS] : ANCHORS) as Anchor[];
  useEffect(() => {
    resumeLocation();
  }, []);
  const [limit, setLimit] = useState(PAGE);
  const { visible, answered } = usePrefs();
  // Your halal standard (set in Profile) always applies here; there are no other halal filters.
  const tailored = answered;

  // Distance is from the chosen anchor. Top rated still breaks ties by distance
  // so places nobody has rated yet don't all pile up in random order.
  const results = useMemo(() => {
    const dist = new Map(restaurants.map((r) => [r.id, milesFrom(r, anchor)]));
    const list = restaurants.filter((r) => matchesQuery(r, q) && (!tailored || visible(r)));
    return list
      .map((r) => ({ r, d: dist.get(r.id)!, s: stats(r.id).avg }))
      .sort((a, b) => (sort === 'top' ? b.s - a.s || a.d - b.d : a.d - b.d))
      .map((x) => ({ ...x.r, _miles: x.d }));
  }, [restaurants, q, sort, stats, anchor, tailored, visible]);
  const shown = results.slice(0, limit);
  useEffect(() => setLimit(PAGE), [q, sort, tailored]);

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
            Showing places that fit your halal standard.{' '}
            <T v="smallStrong" style={{ color: color.maroon }} onPress={() => router.push('/me')}>
              Change it in Profile
            </T>
          </T>
        </View>
      )}


      {here.status !== 'granted' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginHorizontal: space.lg, marginTop: space.md, padding: space.md, borderRadius: 12, backgroundColor: color.sunken }}>
          <Icon name="navigate" size={18} color={color.maroon} />
          <T v="small" style={{ flex: 1 }}>
            {here.status === 'denied'
              ? 'Location is off, so distances are from USC. Turn it on in Settings to see what’s near you.'
              : here.status === 'unavailable'
                ? 'We couldn’t get your location. Distances are from USC for now.'
                : 'See halal spots near you, not just near campus.'}
          </T>
          {(here.status === 'unasked' || here.status === 'asking' || here.status === 'unavailable') && (
            <Tap haptic onPress={() => { setAnchor(null); askLocation(); }} accessibilityLabel="Use my location" style={{ height: 36, paddingHorizontal: 12, borderRadius: 10, backgroundColor: color.maroon, justifyContent: 'center' }}>
              <T style={{ fontFamily: font.semibold, fontSize: 13, color: color.white }}>{here.status === 'asking' ? 'Locating…' : 'Use my location'}</T>
            </Tap>
          )}
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.lg, alignItems: 'center' }}>
        <T v="eyebrow">Near</T>
        {anchors.map((a) => {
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
        <PlacesMap places={results} center={anchor} you={here.coords} />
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
                {tailored ? 'No places match your halal standard here. Try another search, or loosen your standard in Profile.' : 'No spots match. Try another search, or tell us a place we should check.'}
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
