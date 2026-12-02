import { router } from 'expo-router';
import { Text } from '@/now/AppText';
import { StyleSheet, View } from 'react-native';
import { useResource } from '@/now/api';
import { Body, Button, Card, Copy, Heading, LoadState, useColors } from '@/now/ui';

export default function AboutScreen() {
  const colors = useColors();
  const stats = useResource<{ bookings: number; movies: number; events: number; playVenues: number; cities: number }>(
    '/platform/stats',
  );

  return (
    <Body>
      <Card tinted={colors.secondary}>
        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '800', letterSpacing: 1 }}>NOW</Text>
        <Heading size="xl">Your world of entertainment</Heading>
        <Copy>Discover movies, live events, web series, and places to play — all in one place.</Copy>
      </Card>

      <LoadState {...stats} />

      {stats.data && (
        <View style={local.grid}>
          <Card style={local.statCard}>
            <Text style={[local.statNum, { color: colors.primary }]}>{stats.data.cities.toLocaleString()}</Text>
            <Copy>Cities</Copy>
          </Card>
          <Card style={local.statCard}>
            <Text style={[local.statNum, { color: colors.primary }]}>
              {(stats.data.movies + stats.data.events + stats.data.playVenues).toLocaleString()}
            </Text>
            <Copy>Listings</Copy>
          </Card>
          <Card style={[local.statCard, { width: '100%' }]}>
            <Text style={[local.statNum, { color: colors.primary }]}>{stats.data.bookings.toLocaleString()}</Text>
            <Copy>Confirmed bookings</Copy>
          </Card>
        </View>
      )}

      <Button active onPress={() => router.push('/contact')}>
        Contact NOW
      </Button>
    </Body>
  );
}

const local = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  statCard: { width: '48.5%', alignItems: 'center', gap: 4 },
  statNum: { fontSize: 24, fontWeight: '800' },
});
