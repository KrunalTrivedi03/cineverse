import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/now/AppText';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { readPreference, usePreferences, writePreference } from '@/now/preferences';
import { useResource } from '@/now/api';
import { Cards, catalogPath, catalogs, Entry, imageOf, metadata, titleOf } from '@/now/catalog';
import {
  Body,
  Button,
  Card,
  CompactThumbRow,
  Copy,
  Field,
  FilterChip,
  Heading,
  LoadState,
  SearchBar,
  TabUnderline,
  useColors,
  useStyles,
} from '@/now/ui';

type Result = Entry & { kind: 'movie' | 'show' | 'event' | 'venue' | 'artist' | 'sport' };
const sections = { movie: 'movies', show: 'shows', event: 'events', venue: 'play', artist: 'artists' } as const;
const scopes = { all: 'All', movies: 'Movies', events: 'Events', shows: 'Shows', play: 'Play' } as const;
type Scope = keyof typeof scopes;
const fields: Record<Scope, [string, string][]> = {
  all: [['location', 'City or district']],
  movies: [
    ['location', 'City'],
    ['genre', 'Genre'],
    ['language', 'Language'],
    ['type', 'Availability (released, streaming, upcoming)'],
  ],
  shows: [
    ['genre', 'Genre'],
    ['artist', 'Cast or performer'],
    ['type', 'Show type (trending-series, web-original)'],
  ],
  events: [
    ['location', 'City or district'],
    ['category', 'Category'],
    ['venue', 'Venue'],
    ['artist', 'Artist'],
    ['type', 'Event type'],
    ['from', 'From (YYYY-MM-DD)'],
    ['to', 'To (YYYY-MM-DD)'],
  ],
  play: [
    ['location', 'City or district'],
    ['sport', 'Sport'],
    ['venue', 'Venue'],
    ['team', 'Team'],
    ['player', 'Player'],
    ['competition', 'League or tournament'],
    ['from', 'From (YYYY-MM-DD)'],
    ['to', 'To (YYYY-MM-DD)'],
  ],
};
const sorts = { relevance: 'Relevance', date: 'Date', popular: 'Popularity' };
const placeholders = [
  "Search for 'Comedy' or 'Badminton'",
  'Search movies, events, venues…',
  'Find theatres, concerts & courts…',
];

const sportIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  badminton: 'tennisball-outline',
  football: 'football-outline',
  cricket: 'trophy-outline',
  pickleball: 'tennisball-outline',
  tennis: 'tennisball-outline',
  padel: 'tennisball-outline',
  basketball: 'basketball-outline',
  swimming: 'water-outline',
};

function iconForSport(name?: string) {
  const lower = (name || '').toLowerCase();
  const match = Object.keys(sportIcons).find((k) => lower.includes(k));
  return match ? sportIcons[match] : 'fitness-outline';
}

export default function SearchScreen() {
  const styles = useStyles();
  const colors = useColors();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<keyof typeof sorts>('relevance');
  const [advanced, setAdvanced] = useState(false);
  const { city } = usePreferences();
  const [recent, setRecent] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState('');

  useEffect(() => {
    let active = true;
    void readPreference<string[]>('now.recentSearches').then((saved) => {
      if (active && saved) setRecent(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => setSubmitted(buildRequest(query, scope, sort, filters, city?.name)), 300);
    return () => clearTimeout(timer);
  }, [query, scope, sort, filters, city?.name]);

  const resource = useResource<{ sections: { results: Result[] }[] }>(submitted ? '/search?' + submitted : null);
  const results = resource.data?.sections.flatMap((section) => section.results);
  const discovered = useResource<{ sections: { results: Result[] }[] }>(
    !query.trim() ? '/search?' + buildRequest('', scope, 'popular', {}, city?.name) : null,
  );
  const activities = useResource<Entry[]>(scope === 'play' && !query.trim() ? '/play/activities' : null);
  const events = useResource<Entry[]>(scope === 'events' && !query.trim() ? catalogPath('events', 'All', city?._id) : null);
  const theatres = useResource<Entry[]>(
    scope === 'movies' && !query.trim() && city ? '/theatres/city/' + encodeURIComponent(city._id) : null,
  );
  const categories = Array.from(new Set(events.data?.flatMap((item) => (item.category ? [item.category] : []))));
  const sports = results?.filter((item) => item.kind === 'sport');

  function submit() {
    const term = query.trim();
    if (term) {
      const next = [term, ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, 8);
      setRecent(next);
      void writePreference('now.recentSearches', next).catch(() => {});
    }
    const request = buildRequest(query, scope, sort, filters, city?.name);
    if (request === submitted) resource.retry();
    else setSubmitted(request);
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Body tabInset refresh={submitted ? resource.retry : discovered.retry} refreshing={resource.refreshing || discovered.refreshing}>
        {/* Header matching Screenshot 2/4 */}
        <View style={local.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={local.backBtn}
          >
            <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}>←</Text>
          </Pressable>
          <Heading size="lg">Search</Heading>
          <View style={{ flex: 1 }} />
          <FilterChip label={advanced ? 'Hide filters' : 'Filters'} active={advanced} onPress={() => setAdvanced(!advanced)} />
        </View>

        <SearchBar
          value={query}
          placeholders={placeholders}
          onChangeText={(value) => {
            setQuery(value);
            if (!value.trim()) setSubmitted('');
          }}
          onSubmitEditing={submit}
        />

        <TabUnderline
          tabs={(Object.keys(scopes) as Scope[]).map((key) => ({ key, label: scopes[key] }))}
          active={scope}
          onChange={(key) => {
            setScope(key);
            setFilters({});
            setSubmitted('');
          }}
        />

        {advanced && (
          <Card>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>Sort by</Text>
            <View style={styles.row}>
              {(Object.keys(sorts) as (keyof typeof sorts)[]).map((key) => (
                <FilterChip key={key} label={sorts[key]} active={sort === key} onPress={() => setSort(key)} />
              ))}
            </View>
            {fields[scope].map(([key, label]) => (
              <Field
                key={key}
                label={label}
                value={filters[key] || ''}
                onChangeText={(value) => setFilters({ ...filters, [key]: value })}
              />
            ))}
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Button onPress={() => { setFilters({}); setSort('relevance'); }}>Clear filters</Button>
              </View>
              <View style={{ flex: 1 }}>
                <Button active onPress={submit}>Apply</Button>
              </View>
            </View>
          </Card>
        )}

        {/* Recent searches */}
        {!query.trim() && !!recent.length && (
          <View style={styles.group}>
            <View style={local.recentHeader}>
              <Text style={{ color: colors.muted, fontSize: 14, fontWeight: '700' }}>Recent searches</Text>
              <Pressable
                onPress={() => {
                  setRecent([]);
                  void writePreference('now.recentSearches', []).catch(() => {});
                }}
              >
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' }}>Clear</Text>
              </Pressable>
            </View>
            <View style={styles.row}>
              {recent.map((term) => (
                <FilterChip key={term} label={term} onPress={() => setQuery(term)} />
              ))}
            </View>
          </View>
        )}

        <LoadState {...resource} />

        {/* Empty-query discovery matching Screenshots 2, 4, 5, 13, 14 */}
        {!query.trim() && !submitted && (
          <>
            <LoadState {...discovered} />
            <LoadState {...activities} />
            <LoadState {...events} />
            <LoadState {...theatres} />

            {/* Play: Pick a sport grid (Screenshot 14) */}
            {scope === 'play' && !!activities.data?.length && (
              <View style={styles.group}>
                <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '700' }}>Pick a sport</Text>
                <View style={local.grid3}>
                  {activities.data.map((sport) => (
                    <Pressable
                      key={sport._id}
                      onPress={() => router.push({ pathname: '/explore', params: { kind: 'play', activityId: sport._id } })}
                      style={[local.sportCard, { backgroundColor: colors.panel, borderColor: colors.border }]}
                    >
                      <Text numberOfLines={2} style={{ color: colors.text, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>
                        {sport.name || sport.title}
                      </Text>
                      <Ionicons name={iconForSport(sport.name || sport.title)} size={26} color={colors.primary} />
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* Trending in City: 2-column compact thumbnail rows (Screenshots 2, 4, 5, 14) */}
            {(() => {
              const trending = discovered.data?.sections
                .flatMap((section) => section.results)
                .filter((item) => item.kind !== 'sport')
                .slice(0, 6);
              if (!trending?.length) return null;
              return (
                <View style={styles.group}>
                  <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '700' }}>
                    ↗  Trending{city?.name ? ` in ${city.name}` : ''}
                  </Text>
                  <View style={local.thumbGrid}>
                    {trending.map((item) => {
                      const mappedKind = sections[item.kind as keyof typeof sections] || 'movies';
                      return (
                        <CompactThumbRow
                          key={item._id}
                          imagePath={imageOf(item)}
                          title={titleOf(item)}
                          subtitle={metadata(item) || item.address}
                          highlight={item.votes ? `${item.votes}+ are interested!` : undefined}
                          onPress={() => router.push({ pathname: '/item/[kind]/[id]', params: { kind: mappedKind, id: item._id } })}
                        />
                      );
                    })}
                  </View>
                </View>
              );
            })()}

            {/* Movies: Popular theatres near you (Screenshot 2) */}
            {scope === 'movies' && !!theatres.data?.length && (
              <View style={styles.group}>
                <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '700' }}>Popular theatres near you</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
                  {theatres.data.slice(0, 8).map((theatre) => {
                    const label = (theatre.name || 'T').slice(0, 4).toUpperCase();
                    return (
                      <View key={theatre._id} style={local.theatreRow}>
                        <View style={[local.theatreCircle, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '900' }}>{label}</Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text numberOfLines={2} style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>
                            {theatre.name}
                          </Text>
                          {!!theatre.address && (
                            <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11 }}>
                              {theatre.address}
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Events: Explore events 3-column category grid (Screenshots 5 & 13) */}
            {scope === 'events' && !!categories.length && (
              <View style={styles.group}>
                <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '700' }}>Explore events</Text>
                <View style={local.grid3}>
                  {categories.map((category, idx) => (
                    <Pressable
                      key={category}
                      onPress={() => router.push({ pathname: '/explore', params: { kind: 'events', filter: category } })}
                      style={[
                        local.eventCatCard,
                        { backgroundColor: colors.category[idx % colors.category.length], borderColor: colors.border },
                      ]}
                    >
                      <Text numberOfLines={2} style={{ color: colors.text, fontSize: 13, fontWeight: '800', textAlign: 'center' }}>
                        {category}
                      </Text>
                      <Ionicons name="calendar-outline" size={23} color={colors.primary} />
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* All: Popular hotspots near you (Screenshot 4) */}
            {scope === 'all' && (() => {
              const venues = discovered.data?.sections
                .flatMap((section) => section.results)
                .filter((item) => item.kind === 'venue')
                .slice(0, 6);
              if (!venues?.length) return null;
              return (
                <View style={styles.group}>
                  <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '700' }}>Popular hotspots near you</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                    {venues.map((v, idx) => (
                      <Pressable
                        key={v._id}
                        onPress={() => router.push({ pathname: '/item/[kind]/[id]', params: { kind: 'play', id: v._id } })}
                        style={[
                          local.hotspotCard,
                          { backgroundColor: colors.category[idx % colors.category.length], borderColor: colors.border },
                        ]}
                      >
                        <Text numberOfLines={2} style={{ color: colors.text, fontSize: 13, fontWeight: '800', textAlign: 'center' }}>
                          {titleOf(v)}
                        </Text>
                        {!!v.address && (
                          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11 }}>
                            {v.address}
                          </Text>
                        )}
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              );
            })()}
          </>
        )}

        {results?.length === 0 && (
          <Card>
            <Heading size="md">No matches found</Heading>
            <Copy>No titles or venues match your search. Try switching categories or clearing filters.</Copy>
            <View style={styles.row}>
              <FilterChip label="Search all categories" onPress={() => { setScope('all'); setFilters({}); }} />
              <FilterChip label="Clear search" onPress={() => { setQuery(''); setSubmitted(''); }} />
            </View>
          </Card>
        )}

        {Object.entries(sections).map(([type, kind]) => {
          const matches = results?.filter((item) => item.kind === type);
          return (
            !!matches?.length && (
              <View key={kind} style={styles.group}>
                <Heading size="md">{catalogs[kind].name}</Heading>
                <Cards kind={kind} entries={matches} />
              </View>
            )
          );
        })}

        {!!sports?.length && (
          <View style={styles.group}>
            <Heading size="md">Sports</Heading>
            <View style={styles.row}>
              {sports.map((sport) => (
                <FilterChip
                  key={sport._id}
                  label={sport.title || sport.name || 'Sport'}
                  onPress={() => router.push({ pathname: '/explore', params: { kind: 'play', activityId: sport._id } })}
                />
              ))}
            </View>
          </View>
        )}
      </Body>
    </SafeAreaView>
  );
}

function buildRequest(query: string, scope: Scope, sort: keyof typeof sorts, filters: Record<string, string>, city?: string) {
  const params = new URLSearchParams({ q: query.trim(), scope, sort });
  if (city && scope !== 'shows') params.set('location', city);
  for (const [key] of fields[scope]) {
    const value = filters[key]?.trim();
    if (value) params.set(key, value);
  }
  return params.toString();
}

const local = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { paddingVertical: 4, paddingRight: 6 },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  thumbGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  grid3: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  sportCard: {
    width: '31.5%',
    minHeight: 112,
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventCatCard: {
    width: '31.5%',
    minHeight: 106,
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  theatreRow: { width: 204, flexDirection: 'row', alignItems: 'center', gap: 10 },
  theatreCircle: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  hotspotCard: {
    width: 146,
    minHeight: 90,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
