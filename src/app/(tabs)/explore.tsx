import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageTitle, Segment, WORDMARK } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { CommunityLine, PlaceSheet, PlaceThumb } from '../../components/PlaceSheet';
import { PlacesMap } from '../../components/PlacesMap';
import { Avatar, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { askLocation, resumeLocation, useHere } from '../../data/location';
import { ANCHORS, fmtMiles, matchedDish, matchesQuery, milesFrom, useStore } from '../../data/store';
import { usePrefs } from '../../data/usePrefs';
import { color, font, space, PAD } from '../../theme';

type Sort = 'near' | 'top';
type Area = { key: string; label: string; lat: number; lng: number };
const PAGE = 40;

export default function Explore() {
  const insets = useSafeAreaInsets();
  const { restaurants, stats, me, wantToTry, toggleWant } = useStore();
  const params = useLocalSearchParams<{ focus?: string; view?: 'list' | 'map'; open?: string; only?: string; k?: string }>();
  const { height: screenH } = useWindowDimensions();
  const { ratings } = useStore();
  const [only, setOnly] = useState<string | null>(null);
  useEffect(() => setOnly(params.only === 'been' || params.only === 'want' ? params.only : null), [params.only, params.k]);
  const [price, setPrice] = useState<1 | 2 | 3 | null>(null);
  const input = useRef<{ focus: () => void } | null>(null);
  useEffect(() => {
    if (params.focus) setTimeout(() => input.current?.focus(), 50);
  }, [params.focus]);
  const [q, setQ] = useState('');
  // The sheet over the map: half height to browse, full height to read the list.
  const [expanded, setExpanded] = useState(params.view === 'list');
  useEffect(() => {
    if (params.view) setExpanded(params.view === 'list');
  }, [params.view, params.focus]);
  const [sort, setSort] = useState<Sort>('near');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [panel, setPanel] = useState<'sort' | 'cuisine' | 'area' | 'price' | null>(null);
  const [hoursNote, setHoursNote] = useState(params.open === '1');
  const [limit, setLimit] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { visible, answered } = usePrefs();

  // Where we're searching: you (once you share location), a city, or the area you panned to.
  const here = useHere();
  const you = useMemo<Area | undefined>(() => (here.coords ? { key: 'you', label: 'Near you', ...here.coords } : undefined), [here.coords]);
  const [chosen, setChosen] = useState<Area | null>(null);
  const area: Area = chosen ?? you ?? { ...ANCHORS[0], label: 'Los Angeles' };
  useEffect(() => {
    resumeLocation();
  }, []);
  const nearby = area.key === 'you';
  const toggle = (p: NonNullable<typeof panel>) => setPanel((x) => (x === p ? null : p));

  // Your halal standard (set in Profile) always applies.
  const onlyIds = useMemo(() => (only === 'been' ? new Set(ratings.filter((r) => r.userId === me.id).map((r) => r.restaurantId)) : only === 'want' ? new Set(wantToTry[me.id] ?? []) : null), [only, ratings, wantToTry, me.id]);
  const base = useMemo(() => restaurants.filter((r) => (!answered || visible(r)) && (!onlyIds || onlyIds.has(r.id))), [restaurants, answered, visible, onlyIds]);
  const cuisines = useMemo(() => [...new Set(base.map((r) => r.cuisine))].sort(), [base]);
  const results = useMemo(() => {
    const list = base.filter((r) => matchesQuery(r, q) && (!cuisine || r.cuisine === cuisine) && (!price || r.price === price));
    return list
      .map((r) => ({ r, d: milesFrom(r, area), s: stats(r.id) }))
      .sort((a, b) => (sort === 'top' ? (b.s.count ? b.s.avg : -1) - (a.s.count ? a.s.avg : -1) || a.d - b.d : a.d - b.d))
      .map((x) => ({ ...x.r, _miles: x.d }));
  }, [base, q, cuisine, price, sort, stats, area]);
  useEffect(() => setLimit(PAGE), [q, sort, cuisine, area.lat, area.lng]);
  // The map opens with the closest place selected, like the sheet in the design.
  useEffect(() => {
    if (!expanded && (!selectedId || !results.some((r) => r.id === selectedId))) setSelectedId(results[0]?.id ?? null);
  }, [expanded, results]); // eslint-disable-line react-hooks/exhaustive-deps
  const selected = selectedId ? results.find((r) => r.id === selectedId) : undefined;
  const shown = results.slice(0, limit);
  const filtered = !!q || !!cuisine || !!price || !!only;
  const clear = () => {
    setQ('');
    setCuisine(null);
    setPrice(null);
    setOnly(null);
  };

  const goNearby = () => {
    setPanel(null);
    if (here.status === 'granted') setChosen(null);
    else if (here.status === 'denied') setPanel('area');
    else {
      setChosen(null);
      askLocation();
    }
  };

  const empty = (
    <View style={{ padding: space.xxl, alignItems: 'center', gap: space.sm }}>
      <T style={{ fontFamily: font.bold, fontSize: 18 }}>No spots match</T>
      <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, textAlign: 'center' }}>
        {[q && `“${q}”`, cuisine].filter(Boolean).join(' and ') || 'Nothing here'}
        {filtered ? ' didn’t match any halal spots that fit your standard.' : ' fits your halal standard yet.'}
      </T>
      {filtered && (
        <Tap onPress={clear} accessibilityLabel="Clear filters" style={{ height: 44, paddingHorizontal: 18, borderRadius: 10, borderWidth: 1.5, borderColor: color.maroon, justifyContent: 'center', marginTop: space.sm }}>
          <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>Clear filters</T>
        </Tap>
      )}
    </View>
  );

  const sheetH = expanded ? Math.round(screenH * 0.78) : Math.round(screenH * 0.42);
  const chips: [string, boolean, () => void][] = [
    [cuisine ?? 'Cuisine', !!cuisine, () => toggle('cuisine')],
    [area.label, chosen != null, () => toggle('area')],
    [price ? '$'.repeat(price) : 'Price', !!price, () => toggle('price')],
  ];
  const options: { label: string; on: boolean; go: () => void }[] =
    panel === 'sort' ? ([['near', 'Nearest first'], ['top', 'Top rated by the community']] as const).map(([k, label]) => ({ label, on: sort === k, go: () => { setSort(k); setPanel(null); } }))
    : panel === 'cuisine' ? [{ label: 'All cuisines', on: !cuisine, go: () => { setCuisine(null); setPanel(null); } }, ...cuisines.map((c) => ({ label: c, on: cuisine === c, go: () => { setCuisine(c); setPanel(null); } }))]
    : panel === 'price' ? [{ label: 'Any price', on: !price, go: () => { setPrice(null); setPanel(null); } }, ...([1, 2, 3] as const).map((n) => ({ label: '$'.repeat(n), on: price === n, go: () => { setPrice(n); setPanel(null); } }))]
    : panel === 'area' ? [{ label: here.status === 'granted' ? 'Near you' : here.status === 'denied' ? 'Near you (location is off)' : 'Near you (uses your location)', on: nearby, go: goNearby }, ...ANCHORS.map((a) => ({ label: a.key === 'usc' ? 'Los Angeles (USC)' : a.label, on: area.key === a.key, go: () => { setChosen({ ...a, label: a.key === 'usc' ? 'Los Angeles' : a.label }); setPanel(null); } }))]
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      {/* The map fills the screen */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <PlacesMap
          places={results}
          center={area}
          you={here.coords}
          selectedId={selectedId}
          onSelect={(id) => { setSelectedId(id); setExpanded(false); }}
          onSearchArea={(c) => setChosen(you && c.lat === you.lat && c.lng === you.lng ? null : { key: `area-${c.lat.toFixed(3)},${c.lng.toFixed(3)}`, label: 'This map area', ...c })}
          bottomInset={sheetH}
        />
      </View>

      {/* Floating title */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 8, left: PAD, right: PAD, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: color.paper, boxShadow: '0 2px 10px rgba(0,0,0,0.15)' } as object}>
          <Wordmark size={18} />
          <T style={{ fontFamily: font.bold, fontSize: 16 }}>Explore</T>
        </View>
        <View style={{ flex: 1 }} />
        {only && (
          <Tap onPress={() => setOnly(null)} accessibilityLabel="Show all spots" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: color.mustard }}>
            <T style={{ fontFamily: font.semibold, fontSize: 15 }}>{only === 'been' ? 'Your Been list' : 'Want to try'}</T>
            <Icon name="close" size={14} strokeWidth={2} />
          </Tap>
        )}
      </View>

      {/* The sheet */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: sheetH, backgroundColor: color.paper, borderTopLeftRadius: 18, borderTopRightRadius: 18, boxShadow: '0 -4px 18px rgba(0,0,0,0.12)' } as object}>
        <Tap onPress={() => setExpanded((e) => !e)} accessibilityLabel={expanded ? 'Show more map' : 'Show the full list'} style={{ height: 26, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: color.lineStrong }} />
        </Tap>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, marginHorizontal: PAD, paddingHorizontal: 14, borderRadius: 24, backgroundColor: color.sunken }}>
          <Icon name="search" size={20} strokeWidth={1.7} />
          <TextInput
            ref={input as never}
            value={q}
            onChangeText={setQ}
            onFocus={() => setExpanded(true)}
            placeholder="What are you craving?"
            placeholderTextColor={color.inkSoft}
            style={{ flex: 1, height: 48, fontFamily: font.body, fontSize: 17, color: color.ink, outlineWidth: 0 } as object}
            accessibilityLabel="Search a spot or dish"
          />
          {!!q && (
            <Tap onPress={() => setQ('')} accessibilityLabel="Clear search" style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={16} color={color.inkSoft} strokeWidth={2} />
            </Tap>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
          <Tap onPress={() => toggle('sort')} accessibilityLabel={`Sort: ${sort === 'top' ? 'top rated' : 'nearest'}`} style={{ width: 44, height: 38, borderRadius: 19, borderWidth: 1, borderColor: panel === 'sort' ? color.mustard : color.lineStrong, backgroundColor: panel === 'sort' ? color.mustard : color.paper, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="sliders" size={17} strokeWidth={1.8} />
          </Tap>
          {chips.map(([label, on, go]) => <Chip key={label} label={label} on={on} chevron onPress={go} />)}
        </ScrollView>
        {options.length > 0 && (
          <View style={{ maxHeight: 200, marginHorizontal: PAD, marginTop: space.sm, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, overflow: 'hidden' }}>
            <ScrollView>{options.map((o) => <Option key={o.label} label={o.label} on={o.on} onPress={o.go} />)}</ScrollView>
          </View>
        )}

        {!expanded && selected ? (
          <View style={{ flex: 1, marginTop: space.sm }}>
            <PlaceSheet place={selected} from={area} bare />
          </View>
        ) : (
          <FlatList
            data={shown}
            keyExtractor={(r) => r.id}
            onEndReached={() => limit < results.length && setLimit((l) => l + PAGE)}
            onEndReachedThreshold={0.6}
            initialNumToRender={10}
            windowSize={7}
            keyboardShouldPersistTaps="handled"
            style={{ marginTop: space.sm }}
            ItemSeparatorComponent={() => <View style={{ height: 1, marginLeft: PAD + 64 + 14, backgroundColor: color.line }} />}
            renderItem={({ item }) => {
              const dish = matchedDish(item, q);
              const saved = (wantToTry[me.id] ?? []).includes(item.id);
              return (
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: PAD, paddingRight: PAD - 10, paddingVertical: 10, gap: 14 }}>
                  <Tap onPress={() => router.push(`/restaurant/${item.id}`)} accessibilityLabel={`Open ${item.name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <PlaceThumb place={item} size={64} />
                    <View style={{ flex: 1 }}>
                      <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 17, lineHeight: 22 }}>{item.name}</T>
                      <T numberOfLines={1} style={{ fontSize: 14, lineHeight: 20, color: color.inkSoft }}>
                        {[dish && `${dish[0].toUpperCase()}${dish.slice(1)}`, item.cuisine, fmtMiles(item._miles)].filter(Boolean).join(' · ')}
                      </T>
                      <CommunityLine place={item} />
                    </View>
                  </Tap>
                  <Tap haptic onPress={() => toggleWant(item.id)} accessibilityLabel={saved ? `Saved ${item.name}. Tap to remove` : `Save ${item.name} to want to try`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={21} color={saved ? color.maroon : color.ink} strokeWidth={1.6} />
                  </Tap>
                </View>
              );
            }}
            ListEmptyComponent={empty}
            ListFooterComponent={
              results.length > shown.length ? (
                <T style={{ fontSize: 13, color: color.inkSoft, textAlign: 'center', padding: space.lg }}>Showing {shown.length} of {results.length}. Keep scrolling for more.</T>
              ) : results.length > 0 ? (
                <T style={{ fontSize: 13, color: color.inkSoft, textAlign: 'center', padding: space.lg }}>Every spot here fits the halal standard in your profile.</T>
              ) : undefined
            }
            contentContainerStyle={{ paddingBottom: space.xxxl }}
          />
        )}
      </View>
    </View>
  );
}

function Chip({ label, on, chevron, onPress }: { label: string; on: boolean; chevron?: boolean; onPress: () => void }) {
  return (
    <Tap
      haptic
      onPress={onPress}
      accessibilityLabel={`${label}${on ? ', selected' : ''}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 18, borderRadius: 19, borderWidth: 1, borderColor: on ? color.mustard : color.lineStrong, backgroundColor: on ? color.mustard : color.paper }}
    >
      <T style={{ fontFamily: font.medium, fontSize: 15, color: color.ink }}>{label}</T>
      {chevron && <Icon name="chevronDown" size={15} color={color.ink} strokeWidth={2} />}
    </Tap>
  );
}

function Popover({ children, top, left, right, maxHeight }: { children: ReactNode; top: number; left?: number; right?: number; maxHeight?: number }) {
  return (
    <View style={{ position: 'absolute', top, left, right, width: 250, maxHeight, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper, zIndex: 20, boxShadow: '0 6px 20px rgba(0,0,0,0.12)', overflow: 'hidden' } as object}>
      <ScrollView>{children}</ScrollView>
    </View>
  );
}

function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 14 }}>
      <T style={{ flex: 1, fontSize: 15, fontFamily: on ? font.semibold : font.body, color: on ? color.maroon : color.ink }}>{label}</T>
      {on && <Icon name="check" size={16} color={color.maroon} strokeWidth={2.2} />}
    </Tap>
  );
}
