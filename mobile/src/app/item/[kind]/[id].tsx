import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Text } from '@/now/AppText';
import { Image, Linking, Share, StyleSheet, View } from 'react-native';
import { api, assetUrl, movieImageUrl, useResource } from '@/now/api';
import { Cards, catalogs, Entry, imageOf, isKind, metadata, titleOf, watchLabels, WatchStatus } from '@/now/catalog';
import { useSession } from '@/now/session';
import {
  Badge,
  Body,
  Button,
  Card,
  Copy,
  FilterChip,
  Heading,
  LoadState,
  Poster,
  PriceFooterBar,
  useColors,
  useStyles,
} from '@/now/ui';

const sharePaths = { movies: '/movie/', shows: '/web-shows/', events: '/events/', play: '/play/venues/', artists: '/artists/' } as const;
const webOrigin = (process.env.EXPO_PUBLIC_WEB_BASE_URL || 'https://atnow.vercel.app').replace(/\/+$/, '');

export default function ItemScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  const { token } = useSession();
  const valid = isKind(kind) && !!id;
  const resource = useResource<Entry | { venue: Entry }>(valid ? catalogs[kind].path + '/' + encodeURIComponent(id) : null);
  const saved = useResource<{ inWatchlist: boolean; status: WatchStatus | null }>(
    kind === 'movies' && token && id ? '/watchlist/check/' + encodeURIComponent(id) : null,
    token,
  );
  const related = useResource<Entry[]>(
    id && ['artists', 'tours', 'events'].includes(kind)
      ? kind === 'events'
        ? '/events/' + encodeURIComponent(id) + '/similar'
        : '/events/' + (kind === 'artists' ? 'artist' : 'tour') + '/' + encodeURIComponent(id)
      : null,
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const item = resource.data && ('venue' in resource.data ? resource.data.venue : resource.data);

  async function save(status?: WatchStatus) {
    if (!token || saved.status === 401) {
      router.push('/account');
      return;
    }
    const action = !status ? 'remove' : saved.data?.inWatchlist ? 'status' : 'add';
    setBusy(true);
    setNotice('');
    try {
      await api('/watchlist/' + action, {
        method: action === 'status' ? 'PATCH' : 'POST',
        token,
        body: { movieId: id, status },
      });
      saved.retry();
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function vote() {
    setBusy(true);
    setNotice('');
    try {
      await api('/movies/vote/' + encodeURIComponent(id), { method: 'PUT' });
      resource.retry();
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function external(url: string) {
    Linking.openURL(url).catch(() => setNotice('Could not open this link.'));
  }

  if (!valid) return <Body><Copy>This title could not be found.</Copy></Body>;
  if (!item) return <Body><LoadState {...resource} /></Body>;

  const trailer = item.trailerLink || item.trailerUrl;
  const heroPath = kind === 'movies' ? movieImageUrl(item.banner || imageOf(item)) : item.banner || imageOf(item);
  const heroUri = assetUrl(heroPath);
  const genres = Array.isArray(item.genre) ? item.genre : item.genre ? [item.genre] : [];
  const sharePath = isKind(kind) && kind in sharePaths ? sharePaths[kind as keyof typeof sharePaths] : undefined;

  const canBook =
    kind === 'play' ||
    (kind === 'movies' && item.status !== 'upcoming') ||
    (kind === 'events' && !['cancelled', 'completed'].includes(item.status || ''));

  const bookCta = kind === 'movies' ? 'Book tickets' : kind === 'events' ? 'Book now' : 'Find a slot';
  const priceSummary = item.startingPrice != null ? `From ₹${item.startingPrice}` : metadata(item) || catalogs[kind].name;

  return (
    <Body
      refresh={resource.retry}
      refreshing={resource.refreshing}
      footer={
        canBook ? (
          <PriceFooterBar
            summary={titleOf(item)}
            totalLabel={priceSummary}
            ctaLabel={bookCta}
            onPress={() =>
              router.push({
                pathname: '/schedule',
                params: { kind, id, title: titleOf(item), bookingType: item.bookingType },
              })
            }
          />
        ) : undefined
      }
    >
      {/* Blurred / tinted hero backdrop */}
      <View style={[local.heroWrap, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
        {heroUri && <Image source={{ uri: heroUri }} blurRadius={18} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} />}
        <View style={local.heroInner}>
          <View style={local.posterWrap}>
            <Poster path={heroPath} title={titleOf(item)} wide={kind === 'play' || kind === 'offers'} />
          </View>
          <View style={local.heroMeta}>
            <View style={styles.row}>
              {!!(item.certificate || item.ageRestriction) && (
                <Badge label={item.certificate || item.ageRestriction || ''} tone="neutral" />
              )}
              {!!item.rating && <Badge label={`★ ${item.rating}/10`} tone="success" />}
              {!!item.ottPlatform && <Badge label={item.ottPlatform} />}
            </View>
            <Heading size="lg">{titleOf(item)}</Heading>
            {!!item.languages?.length && <Copy>{item.languages.join(' · ')}</Copy>}
            <Copy>
              {[item.duration && `${item.duration} min`, item.releaseYear].filter(Boolean).join(' · ')}
            </Copy>
          </View>
        </View>
      </View>

      {!!genres.length && (
        <View style={styles.row}>
          {genres.map((g) => (
            <Badge key={g} label={g} />
          ))}
        </View>
      )}

      {/* Quick actions row */}
      <View style={styles.row}>
        {!!trailer && /^https?:\/\//i.test(trailer) && (
          <FilterChip
            icon="play-outline" label="Watch trailer"
            onPress={() => {
              void WebBrowser.openBrowserAsync(trailer).catch(() => setNotice('Could not open the trailer.'));
            }}
          />
        )}
        {!!item.streamingUrl && /^https?:\/\//i.test(item.streamingUrl) && (
          <FilterChip active icon="play-outline" label="Watch now" onPress={() => external(item.streamingUrl!)} />
        )}
        {kind === 'movies' && item.status === 'upcoming' && (
          <FilterChip icon="heart-outline" label={`Interested (${item.votes || 0})`} onPress={vote} disabled={busy} />
        )}
        {sharePath && (
          <FilterChip
            icon="share-social-outline" label="Share"
            onPress={() => {
              void Share.share({
                message: titleOf(item) + '\n' + webOrigin + sharePath + encodeURIComponent(id),
              }).catch(() => setNotice('Could not share this listing.'));
            }}
          />
        )}
        {!!item.address && (kind === 'events' || kind === 'play') && (
          <FilterChip
            icon="navigate-outline" label="Directions"
            onPress={() => external('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.address!))}
          />
        )}
      </View>

      {/* Watchlist controls for movies */}
      {kind === 'movies' && (
        <Card>
          <Heading size="md">Watchlist</Heading>
          {saved.data?.inWatchlist ? (
            <>
              <View style={styles.row}>
                {(Object.keys(watchLabels) as WatchStatus[]).map((status) => (
                  <FilterChip
                    key={status}
                    disabled={busy || status === saved.data?.status}
                    active={status === saved.data?.status}
                    label={watchLabels[status]}
                    onPress={() => save(status)}
                  />
                ))}
              </View>
              <Button size="sm" onPress={() => save()} disabled={busy}>
                Remove from watchlist
              </Button>
            </>
          ) : (
            <Button icon="bookmark-outline" onPress={() => save('watching')} disabled={busy || saved.loading}>
              {token && saved.status !== 401 ? 'Add to watchlist' : 'Sign in to save'}
            </Button>
          )}
          {saved.status !== 401 && <LoadState {...saved} />}
        </Card>
      )}

      {!!notice && (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      )}

      {!!(item.description || item.bio || item.address) && (
        <Card>
          <Heading size="md">{kind === 'artists' ? 'About artist' : 'About'}</Heading>
          {!!item.address && <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>{item.address}</Text>}
          {!!(item.description || item.bio) && <Copy>{item.description || item.bio}</Copy>}
        </Card>
      )}

      {!!item.code && (
        <Card tinted={colors.secondary}>
          <Heading size="md">Offer code: {item.code}</Heading>
          {item.termsAndConditions?.map((term, index) => (
            <Copy key={index}>• {term}</Copy>
          ))}
        </Card>
      )}

      {!!item.tour?._id && (
        <Card tinted={colors.secondary}>
          <Heading size="md">Part of a tour</Heading>
          <Copy>Explore all cities and dates for this tour.</Copy>
          <Button active size="sm" onPress={() => router.push({ pathname: '/item/[kind]/[id]', params: { kind: 'tours', id: item.tour!._id } })}>
            View tour timeline
          </Button>
        </Card>
      )}

      {!!item.cast?.length && (
        <Card>
          <Heading size="md">Cast</Heading>
          <View style={styles.row}>
            {item.cast.map((person, idx) => (
              <Badge key={idx} tone="neutral" label={typeof person === 'string' ? person : person.name} />
            ))}
          </View>
        </Card>
      )}

      {!!item.crew?.length && (
        <Card>
          <Heading size="md">Crew</Heading>
          {item.crew.map((person, idx) => (
            <Copy key={idx}>{[person.name, person.position].filter(Boolean).join(' — ')}</Copy>
          ))}
        </Card>
      )}

      {!!item.seasons?.length && (
        <Card>
          <Heading size="md">Seasons</Heading>
          {item.seasons.map((season) => (
            <Copy key={season.seasonNumber}>
              Season {season.seasonNumber} · {season.episodeCount} episodes
            </Copy>
          ))}
        </Card>
      )}

      {!!item.eventRules?.length && (
        <Card>
          <Heading size="md">Event rules</Heading>
          {item.eventRules.map((rule, index) => (
            <Copy key={index}>• {rule}</Copy>
          ))}
        </Card>
      )}

      {!!item.amenities?.length && (
        <Card>
          <Heading size="md">Amenities</Heading>
          <View style={styles.row}>
            {item.amenities.map((amenity) => (
              <Badge key={amenity} tone="neutral" label={amenity} />
            ))}
          </View>
        </Card>
      )}

      {!!item.artists?.some((artist) => artist?._id) && (
        <View style={styles.group}>
          <Heading size="md">Performers</Heading>
          <Cards entries={item.artists.filter((artist) => Boolean(artist?._id))} kind="artists" />
        </View>
      )}

      {!!related.data?.length && (
        <View style={styles.group}>
          <Heading size="md">{kind === 'events' ? 'Similar events' : 'Events'}</Heading>
          <Cards entries={related.data} kind="events" />
        </View>
      )}
    </Body>
  );
}

const local = StyleSheet.create({
  heroWrap: { borderRadius: 22, borderWidth: 1, overflow: 'hidden', padding: 14 },
  heroInner: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  posterWrap: { width: 112 },
  heroMeta: { flex: 1, gap: 6 },
});
