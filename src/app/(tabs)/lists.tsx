import { router, useLocalSearchParams } from 'expo-router';
import { PageTitle, sectionTitle, WORDMARK } from '../../components/Header';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../../components/Icon';
import { Mosaic } from '../../components/Mosaic';
import { PlaceThumb } from '../../components/PlaceSheet';
import { AvatarStack, priceLabel, Score, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { fmtMiles, milesFrom, useStore } from '../../data/store';
import { color, font, space, PAD } from '../../theme';


export type ListSummary = { id: string; name: string; placeIds: string[]; privacy: 'private' | 'shared'; collaborators: string[]; ownerId: string; icon: IconName };

/** Your lists: "Want to try", lists you made, and lists friends shared with you. */
export function useListSummaries() {
  const { me, wantToTry, lists } = useStore();
  const want: ListSummary = { id: 'want', name: 'Want to try', placeIds: wantToTry[me.id] ?? [], privacy: 'private', collaborators: [], ownerId: me.id, icon: 'bookmark' };
  const all = (lists ?? []).map((l): ListSummary => ({ ...l, icon: l.privacy === 'shared' ? 'people' : 'lists' }));
  return {
    mine: [want, ...all.filter((l) => l.ownerId === me.id)],
    shared: all.filter((l) => l.ownerId !== me.id && l.collaborators.includes(me.id)),
  };
}

type Tab = 'been' | 'want' | 'lists';
type Sort = 'score' | 'near' | 'recent';
const SORTS: Record<Sort, string> = { score: 'Your score', near: 'Distance', recent: 'Most recent' };

export default function Lists() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { me, ratings, wantToTry, restaurant, user } = useStore();
  const { mine, shared: sharedLists } = useListSummaries();
  const [tab, setTab] = useState<Tab>('been');
  const [sort, setSort] = useState<Sort>('score');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [panel, setPanel] = useState<'sort' | 'cuisine' | 'area' | null>(null);
  const [shared, setShared] = useState(false);
  // Old links: lists?tab=board / want
  useEffect(() => {
    if (params.tab === 'board') router.push('/leaderboard');
    else if (params.tab === 'want') setTab('want');
  }, [params.tab]);
  const create = () => router.push('/new-list');

  // Been: every spot you rated. Want to try: every spot you saved.
  const been = useMemo(() => ratings.filter((r) => r.userId === me.id), [ratings, me.id]);
  const base = useMemo(() => {
    if (tab === 'been') return been.map((r) => ({ place: restaurant(r.restaurantId), score: r.score as number | undefined, at: r.createdAt }));
    return (wantToTry[me.id] ?? []).map((id, i) => ({ place: restaurant(id), score: undefined, at: String(1e9 - i) }));
  }, [tab, been, wantToTry, me.id, restaurant]);
  const cuisines = [...new Set(base.map((x) => x.place.cuisine))].sort();
  const areas = [...new Set(base.map((x) => x.place.neighborhood))].sort();
  const rows = base
    .filter((x) => (!cuisine || x.place.cuisine === cuisine) && (!area || x.place.neighborhood === area))
    .sort((a, b) => (sort === 'score' && tab === 'been' ? (b.score ?? 0) - (a.score ?? 0) || b.at.localeCompare(a.at) : sort === 'near' ? milesFrom(a.place) - milesFrom(b.place) : b.at.localeCompare(a.at)));

  const Rows = rows.length === 0 ? (
    <View style={{ margin: PAD, padding: 20, borderRadius: 12, backgroundColor: color.sunken }}>
      <T style={{ fontFamily: font.bold, fontSize: 18 }}>{base.length ? 'Nothing matches those filters' : tab === 'been' ? 'No spots yet' : 'Nothing saved yet'}</T>
      <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 4 }}>
        {base.length ? 'Try clearing a filter.' : tab === 'been' ? 'Rate a place you’ve eaten at and it lands here, ranked by your score.' : 'Tap the bookmark on any spot to save it for later.'}
      </T>
      {!base.length && (
        <Tap onPress={() => (tab === 'been' ? router.push('/rate') : router.push('/explore'))} accessibilityLabel={tab === 'been' ? 'Rate a spot' : 'Explore spots'} style={{ alignSelf: 'flex-start', height: 44, marginTop: space.md, paddingHorizontal: 18, borderRadius: 10, backgroundColor: color.maroon, justifyContent: 'center' }}>
          <T style={{ fontFamily: font.semibold, fontSize: 16, color: color.white }}>{tab === 'been' ? 'Rate a spot' : 'Explore spots'}</T>
        </Tap>
      )}
    </View>
  ) : (
    rows.map(({ place: p, score }, i) => (
      <Tap key={p.id} onPress={() => router.push(`/restaurant/${p.id}`)} accessibilityLabel={`${i + 1}. ${p.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: PAD, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
        <PlaceThumb place={p} size={64} />
        <View style={{ flex: 1 }}>
          <T numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 23 }}>{tab === 'been' && sort === 'score' ? `${i + 1}. ` : ''}{p.name}</T>
          <T numberOfLines={1} style={{ fontSize: 15, lineHeight: 20, color: color.ink, marginTop: 2 }}>{[priceLabel(p.price), p.cuisine].filter(Boolean).join(' · ')}</T>
          <T numberOfLines={1} style={{ fontSize: 14, lineHeight: 19, color: color.inkSoft }}>{p.neighborhood} · {fmtMiles(milesFrom(p))}</T>
        </View>
        {score != null ? <Score value={score} size="md" big /> : <CommunityScore id={p.id} />}
      </Tap>
    ))
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.sm, paddingBottom: 120 }} stickyHeaderIndices={[1]}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: PAD }}>
          <View style={{ flex: 1 }}>
            <Wordmark size={WORDMARK} />
            <PageTitle title="Your lists" sub="Good spots, kept close." style={{ marginTop: space.sm }} />
          </View>
          <Tap onPress={create} accessibilityLabel="New list" style={{ width: 44, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: color.maroon, alignItems: 'center', justifyContent: 'center', marginTop: space.sm }}>
            <Icon name="plus" size={22} color={color.maroon} strokeWidth={1.9} />
          </Tap>
        </View>

        {/* Tabs */}
        <View style={{ backgroundColor: color.paper }}>
          <View style={{ flexDirection: 'row', paddingHorizontal: PAD, marginTop: space.md, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
            {([['been', `Been · ${been.length}`], ['want', `Want to try · ${(wantToTry[me.id] ?? []).length}`], ['lists', 'Collections']] as const).map(([k, label]) => {
              const on = tab === k;
              return (
                <Tap key={k} onPress={() => { setTab(k); setCuisine(null); setArea(null); setPanel(null); setSort(k === 'been' ? 'score' : 'recent'); }} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ height: 48, marginRight: 22, justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: on ? color.maroon : 'transparent', marginBottom: -1 }}>
                  <T style={{ fontFamily: on ? font.bold : font.medium, fontSize: 16, color: on ? color.maroon : color.inkSoft }}>{label}</T>
                </Tap>
              );
            })}
          </View>
        </View>

        {tab !== 'lists' ? (
          <>
            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
              <FilterChip label={cuisine ?? 'Cuisine'} on={!!cuisine} onPress={() => setPanel(panel === 'cuisine' ? null : 'cuisine')} />
              <FilterChip label={area ?? 'Area'} on={!!area} onPress={() => setPanel(panel === 'area' ? null : 'area')} />
              {(cuisine || area) && <FilterChip label="Clear" onPress={() => { setCuisine(null); setArea(null); setPanel(null); }} plain />}
            </ScrollView>
            {panel && panel !== 'sort' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: PAD, marginTop: space.sm }}>
                {(panel === 'cuisine' ? cuisines : areas).map((c) => {
                  const on = (panel === 'cuisine' ? cuisine : area) === c;
                  return <FilterChip key={c} label={c} on={on} plain onPress={() => { (panel === 'cuisine' ? setCuisine : setArea)(on ? null : c); setPanel(null); }} />;
                })}
                {(panel === 'cuisine' ? cuisines : areas).length === 0 && <T style={{ fontSize: 14, color: color.inkSoft }}>Nothing to filter yet.</T>}
              </View>
            )}

            {/* Sort */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: space.sm }}>
              <Tap onPress={() => setPanel(panel === 'sort' ? null : 'sort')} accessibilityLabel={`Sort: ${SORTS[sort]}. Change`} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="sliders" size={16} color={color.maroon} strokeWidth={1.8} />
                <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>{SORTS[sort]}</T>
                <Icon name="chevronDown" size={14} color={color.maroon} strokeWidth={2} />
              </Tap>
            </View>
            {panel === 'sort' && (
              <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: PAD, marginBottom: space.sm }}>
                {(Object.keys(SORTS) as Sort[]).filter((k) => tab === 'been' || k !== 'score').map((k) => (
                  <FilterChip key={k} label={SORTS[k]} on={sort === k} plain onPress={() => { setSort(k); setPanel(null); }} />
                ))}
              </View>
            )}
            {Rows}
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: PAD, marginTop: space.md }}>
              <FilterChip label="Mine" on={!shared} onPress={() => setShared(false)} />
              <FilterChip label="Shared with me" on={shared} onPress={() => setShared(true)} />
            </View>
            {(() => {
              const rows = shared ? sharedLists : mine.filter((l) => l.id !== 'want');
              return (
                <>
      {rows.length === 0 ? (
        <T style={{ paddingHorizontal: PAD, paddingVertical: space.xl, fontSize: 15, lineHeight: 21, color: color.inkSoft }}>
          {shared ? 'When a friend shares a list with you, it shows up here. Only friends can share lists with you.' : 'Make a list to keep good spots close.'}
        </T>
      ) : (
        <View style={{ paddingHorizontal: PAD }}>
          {rows.map((l, i) => {
            const people = l.collaborators.map(user);
            const meta = [`${l.placeIds.length} ${l.placeIds.length === 1 ? 'spot' : 'spots'}`, l.privacy === 'shared' ? 'Shared' : 'Private', shared ? `by ${user(l.ownerId).name.split(' ')[0]}` : null].filter(Boolean).join(' · ');
            return (
              <Tap key={l.id} onPress={() => router.push(`/list/${l.id}`)} accessibilityLabel={`${l.name}, ${meta}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: color.lineStrong }}>
                <Mosaic placeIds={l.placeIds} size={118} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                    <View style={{ marginTop: 2 }}>
                      <Icon name={l.icon} size={20} color={color.ink} strokeWidth={1.7} />
                    </View>
                    <T numberOfLines={2} style={{ flex: 1, fontFamily: font.bold, fontSize: 19, lineHeight: 24 }}>{l.name}</T>
                  </View>
                  <T style={{ fontSize: 16, lineHeight: 22, color: color.inkSoft, marginTop: 4 }}>{meta}</T>
                  {people.length > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <AvatarStack users={people} size={28} />
                      <T style={{ fontSize: 14, color: color.inkSoft }}>{people.length} {people.length === 1 ? 'collaborator' : 'collaborators'}</T>
                    </View>
                  )}
                </View>
                <Icon name="chevronRight" size={20} color={color.ink} strokeWidth={1.7} />
              </Tap>
            );
          })}
        </View>
      )}

      {/* Create prompt */}
      {!shared && (
        <Tap onPress={create} accessibilityLabel="Create a list" style={{ flexDirection: 'row', gap: 16, marginHorizontal: PAD, marginTop: space.md, padding: 20, borderRadius: 12, backgroundColor: color.sunken }}>
          <View style={{ width: 40, height: 40, borderRadius: 8, borderWidth: 1.5, borderColor: color.maroon, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="plus" size={20} color={color.maroon} strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 23 }}>Make a list for your next meal</T>
            <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 2 }}>A neighborhood, a craving, or your people.</T>
            <T style={{ fontFamily: font.semibold, fontSize: 16, color: color.maroon, marginTop: 8 }}>Create a list →</T>
          </View>
        </Tap>
      )}
                </>
              );
            })()}
          </>
        )}
      </ScrollView>

      {tab !== 'lists' && rows.length > 0 && (
        <Tap onPress={() => router.push({ pathname: '/explore', params: { only: tab, k: String(Date.now()) } })} accessibilityLabel="View these spots on the map" style={{ position: 'absolute', right: PAD, bottom: 18, height: 50, paddingHorizontal: 20, borderRadius: 25, backgroundColor: color.maroon, flexDirection: 'row', alignItems: 'center', gap: 8, boxShadow: '0 4px 14px rgba(0,0,0,0.2)' } as object}>
          <Icon name="map" size={20} color={color.white} strokeWidth={1.8} />
          <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.white }}>View map</T>
        </Tap>
      )}
    </View>
  );
}

function FilterChip({ label, on, onPress, plain }: { label: string; on?: boolean; onPress: () => void; plain?: boolean }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, borderColor: on ? color.mustard : color.lineStrong, backgroundColor: on ? color.mustard : color.paper }}>
      <T style={{ fontFamily: font.medium, fontSize: 15 }}>{label}</T>
      {!plain && <Icon name="chevronDown" size={14} strokeWidth={2} />}
    </Tap>
  );
}

/** For saved spots: the community score, or nothing if no one has rated it. */
function CommunityScore({ id }: { id: string }) {
  const { stats } = useStore();
  const st = stats(id);
  if (!st.count) return null;
  return <Score value={Math.round(st.avg * 2) / 2} size="md" />;
}
