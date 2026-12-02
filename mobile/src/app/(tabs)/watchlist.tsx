import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useResource } from '@/now/api';
import { Cards, Entry, WatchEntry, watchLabels, WatchStatus } from '@/now/catalog';
import { useSession } from '@/now/session';
import { Body, Button, Card, Copy, FilterChip, Heading, LoadState, useStyles } from '@/now/ui';

export default function WatchlistScreen() {
  const styles = useStyles();
  const { token, restoring } = useSession();
  const [filter, setFilter] = useState<WatchStatus | 'all'>('all');
  const result = useResource<WatchEntry[]>(token ? '/watchlist' : null, token);
  const { retry } = result;
  useFocusEffect(useCallback(() => { retry(); }, [retry]));

  const movies = result.data
    ?.filter((item) => filter === 'all' || filter === item.status)
    .map((item) => item.movie)
    .filter((movie): movie is Entry => !!movie);

  return (
    <Body refresh={token ? result.retry : undefined} refreshing={result.refreshing}>
      {restoring ? (
        <LoadState loading retry={retry} />
      ) : !token || result.status === 401 ? (
        <Card>
          <Heading size="md">{result.status === 401 ? 'Session expired' : 'Save movies for later'}</Heading>
          <Copy>
            {result.status === 401
              ? 'Your session expired. Sign in again to see your watchlist.'
              : 'Sign in to build your personal watchlist and track what you want to watch.'}
          </Copy>
          <Button active onPress={() => router.push('/account')}>
            Sign in
          </Button>
        </Card>
      ) : (
        <>
          <View style={styles.row}>
            {(Object.entries({ all: 'All', ...watchLabels }) as [WatchStatus | 'all', string][]).map(([key, title]) => (
              <FilterChip key={key} active={key === filter} label={title} onPress={() => setFilter(key)} />
            ))}
          </View>
          <LoadState {...result} />
          {movies && !movies.length && !result.loading && (
            <Card>
              <Copy>No movies in this list yet. Tap Save on any movie to add it here.</Copy>
              <Button onPress={() => router.push({ pathname: '/explore', params: { kind: 'movies' } })}>Browse movies</Button>
            </Card>
          )}
          {!!movies?.length && <Cards entries={movies} kind="movies" />}
        </>
      )}
    </Body>
  );
}
