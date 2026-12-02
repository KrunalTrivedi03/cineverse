import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { usePreferences } from '@/now/preferences';
import { useResource } from '@/now/api';
import { Cards, catalogPath, catalogs, Entry, isKind, Kind, metadata, titleOf } from '@/now/catalog';
import { Body, Card, Copy, FilterChip, Heading, LoadState, SearchBar, TabUnderline, useStyles } from '@/now/ui';

type Place = { _id: string; name: string };

export default function ExploreScreen() {
  const styles = useStyles();
  const args = useLocalSearchParams<{ kind?: string; filter?: string; activityId?: string }>();
  const [kind, setKind] = useState<Kind>(isKind(args.kind) ? args.kind : 'movies');
  const [filter, setFilter] = useState(args.filter ?? 'All');
  const [search, setSearch] = useState('');
  const { city: defaultCity } = usePreferences();
  const [overrideCity, setCity] = useState<Place | null>();
  const city = overrideCity === undefined ? defaultCity : overrideCity;
  const [district, setDistrict] = useState<Place>();
  const [activity, setActivity] = useState(args.activityId);
  const [locationPicker, setLocationPicker] = useState<'cities' | 'districts'>();

  const locationPath =
    locationPicker === 'districts' && city
      ? '/districts/city/' + encodeURIComponent(city._id)
      : locationPicker
        ? '/' + locationPicker
        : null;
  const places = useResource<Place[]>(locationPath);
  const activities = useResource<Place[]>(kind === 'play' ? '/play/activities' : null);
  const catalog = catalogs[kind];
  const needsLocation = kind === 'play' && !city && !district;
  const cityNameOrId = kind === 'movies' ? city?.name : city?._id;
  const resource = useResource<Entry[]>(needsLocation ? null : catalogPath(kind, filter, cityNameOrId, district?._id, activity));
  const query = search.trim().toLowerCase();
  const entries = resource.data?.filter((item) =>
    [titleOf(item), metadata(item), item.address].some((field) => field?.toLowerCase().includes(query)),
  );

  return (
    <Body refresh={resource.retry} refreshing={resource.loading}>
      <Heading size="xl">{catalog.name}</Heading>

      <TabUnderline
        tabs={(Object.keys(catalogs) as Kind[]).map((option) => ({ key: option, label: catalogs[option].name }))}
        active={kind}
        onChange={(option) => {
          setKind(option);
          setFilter('All');
        }}
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder={'Search ' + catalog.name.toLowerCase() + '…'} />

      {['movies', 'events', 'play'].includes(kind) && (
        <View style={styles.row}>
          <FilterChip
            active={locationPicker === 'cities'}
            icon="location-outline" label={city?.name || (kind === 'play' ? 'Choose city' : 'All cities')}
            onPress={() => setLocationPicker(locationPicker === 'cities' ? undefined : 'cities')}
          />
          {kind !== 'movies' && (
            <FilterChip
              active={locationPicker === 'districts'}
              label={district?.name || (kind === 'play' ? 'Choose district' : 'All districts')}
              onPress={() => setLocationPicker(locationPicker === 'districts' ? undefined : 'districts')}
            />
          )}
        </View>
      )}

      {locationPicker && (
        <Card>
          <LoadState {...places} />
          <View style={styles.row}>
            <FilterChip
              label="Show all"
              onPress={() => {
                if (locationPicker === 'cities') setCity(null);
                setDistrict(undefined);
                setLocationPicker(undefined);
              }}
            />
            {places.data?.map((place) => (
              <FilterChip
                key={place._id}
                label={place.name}
                active={locationPicker === 'cities' ? city?._id === place._id : district?._id === place._id}
                onPress={() => {
                  if (locationPicker === 'cities') {
                    setCity(place);
                    setDistrict(undefined);
                  } else setDistrict(place);
                  setLocationPicker(undefined);
                }}
              />
            ))}
          </View>
        </Card>
      )}

      {needsLocation && (
        <Card>
          <Copy>Choose a city or district above to see nearby Play venues.</Copy>
        </Card>
      )}

      {kind === 'play' && !!activities.data?.length && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <FilterChip active={!activity} label="All sports" onPress={() => setActivity(undefined)} />
          {activities.data.map((option) => (
            <FilterChip key={option._id} active={activity === option._id} label={option.name} onPress={() => setActivity(option._id)} />
          ))}
        </ScrollView>
      )}

      {catalog.filters.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {catalog.filters.map((option) => (
            <FilterChip key={option} active={option === filter} label={option} onPress={() => setFilter(option)} />
          ))}
        </ScrollView>
      )}

      <LoadState {...resource} />
      {entries && <Cards kind={kind} entries={entries} />}
    </Body>
  );
}
