import { router } from 'expo-router';
import { Text } from '@/now/AppText';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Badge, Copy, Poster, useStyles } from './ui';
import { movieImageUrl } from './api';

export const catalogs = {
  movies: { name: 'Movies', path: '/movies', filters: ['All', 'Now showing', 'Coming soon', 'Streaming'] },
  events: { name: 'Events', path: '/events', filters: ['All', 'Trending', 'Popular', 'Upcoming', 'Recommended'] },
  shows: { name: 'Web shows', path: '/web-shows', filters: ['All', 'Trending series', 'Web originals'] },
  play: { name: 'Play', path: '/play/venues', filters: ['All'] },
  artists: { name: 'Artists', path: '/artists', filters: ['All'] },
  tours: { name: 'Tours', path: '/tours', filters: ['All'] },
  offers: { name: 'Offers', path: '/offers', filters: ['All'] },
};

export type Kind = keyof typeof catalogs;
export type Entry = {
  _id: string;
  title?: string;
  name?: string;
  description?: string;
  bio?: string;
  poster?: string;
  banner?: string;
  image?: string;
  profileImage?: string;
  images?: string[];
  language?: string;
  genre?: string | string[];
  category?: string;
  subtitle?: string;
  address?: string;
  duration?: number;
  rating?: number;
  startingPrice?: number;
  nextSchedule?: { eventDate?: string; time?: string; startingPrice?: number; venue?: { name?: string } } | null;
  certificate?: string;
  status?: string;
  bookingType?: 'seated' | 'general';
  ageRestriction?: string;
  languages?: string[];
  eventRules?: string[];
  tags?: string[];
  amenities?: string[];
  gallery?: string[];
  artists?: Entry[];
  tour?: Entry;
  trailerLink?: string;
  trailerUrl?: string;
  streamingUrl?: string;
  releaseDate?: string;
  createdAt?: string;
  releaseYear?: number;
  ottPlatform?: string;
  votes?: number;
  code?: string;
  termsAndConditions?: string[];
  cast?: (string | { name: string; role?: string })[];
  crew?: { name: string; position?: string }[];
  seasons?: { seasonNumber: number; episodeCount: number }[];
};
export type WatchStatus = 'watching' | 'completed' | 'favorites';
export type WatchEntry = { _id: string; movie: Entry | null; status: WatchStatus };
export const watchLabels: Record<WatchStatus, string> = { watching: 'Watching', completed: 'Completed', favorites: 'Favorites' };

export function isKind(value: unknown): value is Kind {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(catalogs, value);
}

export function titleOf(item: Entry) {
  return item.title || item.name || 'Untitled';
}

export function imageOf(item: Entry) {
  return item.poster || item.image || item.profileImage || item.images?.[0] || item.gallery?.[0] || item.banner;
}

/** Wide cards crop best from the banner when there is one. */
export function landscapeOf(item: Entry) {
  return item.banner || imageOf(item);
}

export function metadata(item: Entry) {
  const eventDate = item.nextSchedule?.eventDate?.slice(0, 10);
  const price = item.startingPrice ?? item.nextSchedule?.startingPrice;
  return [
    eventDate,
    item.nextSchedule?.venue?.name,
    price != null ? 'From ₹' + price : undefined,
    item.subtitle,
    Array.isArray(item.genre) ? item.genre.join(', ') : item.genre,
    item.language,
    item.category?.replace(/-/g, ' '),
  ]
    .filter(Boolean)
    .join('  •  ');
}

export function catalogPath(kind: Kind, filter: string, city?: string, district?: string, activity?: string) {
  const query = new URLSearchParams();
  let path: string = catalogs[kind].path;
  if (kind === 'movies') {
    if (city) query.set('city', city);
    const status = ({ 'Now showing': 'released', 'Coming soon': 'upcoming', Streaming: 'streaming' } as Record<string, string>)[filter];
    if (status) query.set('status', status);
  }
  if (kind === 'play' && activity) query.set('activity', activity);
  if (kind === 'events' || kind === 'play') {
    if (city && !(kind === 'play' && district)) query.set('city', city);
    if (district) query.set('district', district);
    if (kind === 'events' && filter !== 'All') {
      if (catalogs.events.filters.slice(1, 5).includes(filter)) path += '/' + filter.toLowerCase();
      else query.set('category', filter);
    }
  }
  if (kind === 'shows' && filter !== 'All') {
    query.set('category', filter === 'Trending series' ? 'trending-series' : 'web-original');
  }
  const suffix = query.toString();
  return suffix ? path + '?' + suffix : path;
}

export function Cards({ entries, kind }: { entries: Entry[]; kind: Kind }) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  // Compact grid: three posters across, or two for the wide venue and offer cards.
  const wide = kind === 'play' || kind === 'offers';
  const gap = 12;
  const columns = wide ? 2 : 3;
  const cardWidth = Math.floor((Math.min(width, 760) - 40 - gap * (columns - 1)) / columns);
  if (!entries.length) return <Copy>No results found.</Copy>;
  return (
    <View style={[styles.grid, { gap, justifyContent: 'flex-start' }]}>
      {entries.map((item) => {
        const tag = item.certificate || (item.rating ? `★ ${item.rating}` : undefined) || (item.code ? item.code : undefined);
        return (
          <Pressable
            key={item._id}
            accessibilityRole="button"
            style={({ pressed }) => [styles.card, { width: cardWidth }, pressed && { opacity: 0.85 }]}
            onPress={() => router.push({ pathname: '/item/[kind]/[id]', params: { kind, id: item._id } })}
          >
            <View style={{ position: 'relative' }}>
              <Poster
                path={kind === 'movies' ? movieImageUrl(imageOf(item)) : imageOf(item)}
                title={titleOf(item)}
                wide={wide}
              />
              {!!tag && (
                <View style={local.overlayTag}>
                  <Text style={{ color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.3 }}>{tag}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.cardTitle, !wide && { fontSize: 13, lineHeight: 17 }]} numberOfLines={2}>
              {titleOf(item)}
            </Text>
            {!!(metadata(item) || item.address) && (
              <Text style={[styles.copy, !wide && { fontSize: 11, lineHeight: 15 }]} numberOfLines={2}>
                {metadata(item) || item.address}
              </Text>
            )}
            {!!item.votes && (
              <View style={{ marginTop: 2 }}>
                <Badge label={`${item.votes}+ interested`} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const local = StyleSheet.create({
  overlayTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
});
