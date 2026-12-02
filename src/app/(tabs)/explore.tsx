import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { CommunityLine, PlaceSheet, PlaceThumb } from '../../components/PlaceSheet';
import { PlacesMap } from '../../components/PlacesMap';
import { Avatar, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { askLocation, resumeLocation, useHere } from '../../data/location';
import { ANCHORS, fmtMiles, matchedDish, matchesQuery, milesFrom, useStore } from '../../data/store';
import { usePrefs } from '../../data/usePrefs';
import { color, font, space } from '../../theme';

type Sort = 'near' | 'top';
type Area = { key: string; label: string; lat: number; lng: number };
const PAGE = 40;
const PAD = 18;

export default function Explore() {
  const insets = useSafeAreaInsets();
  const { restaurants, stats, me, wantToTry, toggleWant } = useStore();
  const params = useLocalSearchParams<{ focus?: string; view?: 'list' | 'map'; open?: string }>();
  const input = useRef<{ focus: () => void } | null>(null);
  useEffect(() => {
    if (params.focus) setTimeout(() => input.current?.focus(), 50);
  }, [params.focus]);
  const [q, setQ] = useState('');
  const [view, setView] = useState<'list' | 'map'>(params.view ?? 'map');
  useEffect(() => {
    if (params.view) setView(params.view);
  }, [params.view, params.focus]);
  const [sort, setSort] = useState<Sort>('near');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [panel, setPanel] = useState<'sort' | 'cuisine' | 'area' | null>(null);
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
  const base = useMemo(() => restaurants.filter((r) => !answered || visible(r)), [restaurants, answered, visible]);
  const cuisines = useMemo(() => [...new Set(base.map((r) => r.cuisine))].sort(), [base]);
  const results = useMemo(() => {
    const list = base.filter((r) => matchesQuery(r, q) && (!cuisine || r.cuisine === cuisine));
    return list
      .map((r) => ({ r, d: milesFrom(r, area), s: stats(r.id) }))
      .sort((a, b) => (sort === 'top' ? (b.s.count ? b.s.avg : -1) - (a.s.count ? a.s.avg : -1) || a.d - b.d : a.d - b.d))
      .map((x) => ({ ...x.r, _miles: x.d }));
  }, [base, q, cuisine, sort, stats, area]);
  useEffect(() => setLimit(PAGE), [q, sort, cuisine, area.lat, area.lng]);
  // The map opens with the closest place selected, like the sheet in the design.
  useEffect(() => {
    if (view === 'map' && (!selectedId || !results.some((r) => r.id === selectedId))) setSelectedId(results[0]?.id ?? null);
  }, [view, results]); // eslint-disable-line react-hooks/exhaustive-deps
  const selected = selectedId ? results.find((r) => r.id === selectedId) : undefined;
  const shown = results.slice(0, limit);
  const filtered = !!q || !!cuisine;
  const clear = () => {
    setQ('');
    setCuisine(null);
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

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top + space.sm }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: PAD }}>
        <View style={{ flex: 1 }}>
          <Wordmark size={22} />
          <T style={{ fontFamily: font.extrabold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, marginTop: 2 }}>Explore</T>
        </View>
        <Tap onPress={() => router.push('/me')} accessibilityLabel="Your profile" style={{ marginBottom: 4 }}>
          <Avatar user={me} size={46} />
        </Tap>
      </View>

      {/* Search */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 44, marginHorizontal: PAD, marginTop: space.md, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.sunken, overflow: 'hidden' }}>
        <View style={{ paddingLeft: 14, paddingRight: 8 }}>
          <Icon name="search" size={19} color={color.ink} strokeWidth={1.7} />
        </View>
        <TextInput
          ref={input as never}
          value={q}
          onChangeText={setQ}
          placeholder="Search a spot or dish"
          placeholderTextColor={color.inkSoft}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search a spot or dish"
          style={{ flex: 1, fontFamily: font.body, fontSize: 16, color: color.ink, height: 44, outlineWidth: 0 }}
        />
        {q.length > 0 && (
          <Tap onPress={() => setQ('')} accessibilityLabel="Clear search" style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={16} color={color.inkSoft} />
          </Tap>
        )}
        <Tap onPress={() => toggle('sort')} accessibilityLabel={`Sort: ${sort === 'near' ? 'nearest' : 'top rated'}`} style={{ width: 54, height: 44, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: color.lineStrong, backgroundColor: color.paper }}>
          <Icon name="sliders" size={19} color={color.ink} strokeWidth={1.7} />
        </Tap>
      </View>

      {/* Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: PAD, gap: 10 }}>
        <Chip label={here.status === 'asking' ? 'Locating…' : 'Nearby'} on={nearby} onPress={goNearby} />
        <Chip label={cuisine ?? 'Cuisine'} on={!!cuisine} chevron onPress={() => toggle('cuisine')} />
        <Chip label="Open now" on={false} onPress={() => setHoursNote((v) => !v)} />
      </ScrollView>

      {hoursNote && (
        <View style={{ flexDirection: 'row', gap: space.sm, marginHorizontal: PAD, marginTop: space.sm, padding: space.md, borderRadius: 10, backgroundColor: color.sunken }}>
          <Icon name="clock" size={16} color={color.inkSoft} />
          <T style={{ flex: 1, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>Opening hours aren’t in Sufra yet, so we can’t filter by what’s open. We won’t guess.</T>
          <Tap onPress={() => setHoursNote(false)} accessibilityLabel="Dismiss">
            <Icon name="close" size={14} color={color.inkSoft} />
          </Tap>
        </View>
      )}
      {here.status === 'denied' && nearby === false && chosen == null && (
        <T style={{ marginHorizontal: PAD, marginTop: space.sm, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>Location is off. Pick a city below, or turn location on in Settings.</T>
      )}

      {/* Area + Map/List */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: space.md, marginBottom: space.sm }}>
        <Tap onPress={() => toggle('area')} accessibilityLabel={`Searching ${area.label}. Change area`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 40 }}>
          <Icon name="navigateFill" size={16} color={color.ink} />
          <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 17 }}>{area.label}</T>
          <Icon name="chevronDown" size={15} color={color.inkSoft} strokeWidth={2} />
        </Tap>
        <View style={{ flexDirection: 'row', padding: 2, borderRadius: 8, borderWidth: 1, borderColor: color.lineStrong }}>
          {(['map', 'list'] as const).map((k) => (
            <Tap key={k} onPress={() => setView(k)} accessibilityLabel={`${k === 'map' ? 'Map' : 'List'}${view === k ? ', selected' : ''}`} style={{ height: 36, minWidth: 64, paddingHorizontal: 14, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: view === k ? color.maroon : 'transparent' }}>
              <T style={{ fontFamily: font.medium, fontSize: 15, color: view === k ? color.white : color.ink }}>{k === 'map' ? 'Map' : 'List'}</T>
            </Tap>
          ))}
        </View>
      </View>

      {view === 'map' ? (
        <View style={{ flex: 1 }}>
          <PlacesMap
            places={results}
            center={area}
            you={here.coords}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onSearchArea={(c) => setChosen(you && c.lat === you.lat && c.lng === you.lng ? null : { key: `area-${c.lat.toFixed(3)},${c.lng.toFixed(3)}`, label: 'This map area', ...c })}
            bottomInset={selected ? 196 : 0}
          />
          {selected && (
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
              <PlaceSheet place={selected} from={area} />
            </View>
          )}
          {results.length === 0 && <View style={{ position: 'absolute', left: PAD, right: PAD, bottom: PAD, borderRadius: 12, backgroundColor: color.paper }}>{empty}</View>}
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(r) => r.id}
          onEndReached={() => limit < results.length && setLimit((l) => l + PAGE)}
          onEndReachedThreshold={0.6}
          initialNumToRender={12}
          windowSize={7}
          keyboardShouldPersistTaps="handled"
          style={{ borderTopWidth: 1, borderTopColor: color.lineStrong }}
          ItemSeparatorComponent={() => <View style={{ height: 1, marginLeft: PAD + 72 + 14, backgroundColor: color.lineStrong }} />}
          renderItem={({ item }) => {
            const dish = matchedDish(item, q);
            const saved = (wantToTry[me.id] ?? []).includes(item.id);
            return (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: PAD, paddingRight: PAD - 10, paddingVertical: 12, gap: 14 }}>
                <Tap onPress={() => router.push(`/restaurant/${item.id}`)} accessibilityLabel={`Open ${item.name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <PlaceThumb place={item} size={72} />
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

      {panel === 'sort' && (
        <Popover top={insets.top + 150} right={PAD}>
          {([['near', 'Nearest first'], ['top', 'Top rated by the community']] as const).map(([k, label]) => (
            <Option key={k} label={label} on={sort === k} onPress={() => { setSort(k); setPanel(null); }} />
          ))}
        </Popover>
      )}
      {panel === 'cuisine' && (
        <Popover top={insets.top + 200} left={PAD} maxHeight={340}>
          <Option label="All cuisines" on={!cuisine} onPress={() => { setCuisine(null); setPanel(null); }} />
          {cuisines.map((c) => (
            <Option key={c} label={c} on={cuisine === c} onPress={() => { setCuisine(c); setPanel(null); }} />
          ))}
        </Popover>
      )}
      {panel === 'area' && (
        <Popover top={insets.top + 252} left={PAD}>
          <Option label={here.status === 'granted' ? 'Near you' : here.status === 'denied' ? 'Near you (location is off)' : 'Near you (uses your location)'} on={nearby} onPress={goNearby} />
          {ANCHORS.map((a) => (
            <Option key={a.key} label={a.key === 'usc' ? 'Los Angeles (USC)' : a.label} on={area.key === a.key} onPress={() => { setChosen({ ...a, label: a.key === 'usc' ? 'Los Angeles' : a.label }); setPanel(null); }} />
          ))}
        </Popover>
      )}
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
