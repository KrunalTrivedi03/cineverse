import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from '@/now/AppText';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useResource } from '@/now/api';
import { City, usePreferences } from '@/now/preferences';
import { Body, Card, Copy, Heading, ListGroup, ListRow, LoadState, SearchBar, useColors } from '@/now/ui';



export default function LocationScreen() {
  const { city, chooseCity } = usePreferences();
  const colors = useColors();
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState('');
  const cities = useResource<City[]>('/cities');

  const list = cities.data?.filter((item) =>
    [item.name, item.state, item.country].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  );
  const popular = list?.filter(
    (item) => item.popular || /^(mumbai|delhi|bengaluru|bangalore|hyderabad|chennai|pune|kolkata|ahmedabad|chandigarh)$/i.test(item.name),
  );

  function select(item: City) {
    chooseCity(item);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function locate() {
    setLocating(true);
    setNotice('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('Location permission is off. Choose your city below.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [address] = await Location.reverseGeocodeAsync(coords);
      const normalize = (name?: string | null) => name?.normalize('NFKD').replace(/[^a-z]/gi, '').toLowerCase();
      const names = [address?.city, address?.subregion, address?.district].map(normalize).filter(Boolean);
      const country = normalize(address?.country);
      const match = cities.data?.find(
        (item) =>
          names.includes(normalize(item.name)) && (!country || !item.country || normalize(item.country) === country),
      );
      if (!match) throw new Error('We couldn’t match your location to a listed city. Choose one below.');
      select(match);
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setLocating(false);
    }
  }

  return (
    <Body refresh={cities.retry} refreshing={cities.loading}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search city, area or locality" />

      {/* Screenshot 11: Use current location card */}
      {Platform.OS !== 'web' && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (!locating && cities.data?.length) void locate();
          }}
          style={({ pressed }) => [
            local.gpsCard,
            { backgroundColor: colors.secondary, borderColor: colors.primary, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <View style={[local.gpsDotOuter, { borderColor: colors.primary }]}>
            <View style={[local.gpsDotInner, { backgroundColor: colors.primary }]} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
              {locating ? 'Finding your city…' : 'Use current location'}
            </Text>
            <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12 }}>
              {city ? [city.name, city.state].filter(Boolean).join(', ') : 'Detect city automatically via GPS'}
            </Text>
          </View>
          <Text style={{ color: colors.muted, fontSize: 18, fontWeight: '600' }}>›</Text>
        </Pressable>
      )}

      {!!notice && (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      )}

      <LoadState {...cities} />

      {/* Screenshot 11: Popular cities 3-column grid */}
      {!query && !!popular?.length && (
        <View style={{ gap: 10 }}>
          <Heading size="md">Popular cities</Heading>
          <View style={local.grid}>
            {popular.map((item) => {
              const active = city?._id === item._id;
              return (
                <Pressable
                  key={item._id}
                  onPress={() => select(item)}
                  style={({ pressed }) => [
                    local.cityTile,
                    {
                      backgroundColor: active ? colors.secondary : colors.panel,
                      borderColor: active ? colors.primary : colors.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons name={active ? "location" : "business-outline"} size={25} color={active ? colors.primary : colors.muted} />
                  <Text numberOfLines={1} style={{ color: active ? colors.primary : colors.text, fontSize: 13, fontWeight: '700' }}>
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {list && (
        <View style={{ gap: 10 }}>
          {!list.length ? (
            <Card>
              <Copy>No cities found matching &ldquo;{query}&rdquo;.</Copy>
            </Card>
          ) : (
            <ListGroup title={query ? 'Search results' : 'All cities'}>
              {list.map((item, idx, arr) => (
                <ListRow
                  key={item._id}
                  title={item.name}
                  subtitle={[item.state, item.country].filter(Boolean).join(' · ') || undefined}
                  trailing={city?._id === item._id ? '✓' : undefined}
                  onPress={() => select(item)}
                  last={idx === arr.length - 1}
                />
              ))}
            </ListGroup>
          )}
        </View>
      )}
    </Body>
  );
}

const local = StyleSheet.create({
  gpsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  gpsDotOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsDotInner: { width: 10, height: 10, borderRadius: 5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  cityTile: {
    width: '31.5%',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
});
