import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from '@/now/AppText';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useAvailabilityUpdates } from '@/now/availability';
import { usePreferences } from '@/now/preferences';
import { useResource } from '@/now/api';
import { BookingDraft, Checkout } from '@/now/checkout';
import { Body, Card, Copy, FilterChip, Heading, LoadState, PriceFooterBar, useColors, useStyles } from '@/now/ui';

type Slot = { _id: string; time: string; price?: number; ticketTypes?: { name: string; price: number }[] };
type Schedule = {
  _id: string;
  showDate?: string;
  eventDate?: string;
  theatre?: { name: string };
  venue?: { name: string };
  screen?: string;
  language?: string;
  movie?: { languages?: string[]; language?: string };
  showTimes: Slot[];
};
type Court = {
  _id: string;
  name: string;
  slots: { _id: string; startTime: string; endTime: string; price: number; status: string }[];
};

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export default function ScheduleScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { kind, id, title, bookingType } = useLocalSearchParams<{
    kind: string;
    id: string;
    title?: string;
    bookingType?: string;
  }>();
  const { city } = usePreferences();
  const [chosenLanguage, setLanguage] = useState<{ movie: string; value: string }>();
  const [date, setDate] = useState(dateKey(new Date()));
  const [selection, setSelection] = useState<{ courtId: string; slotIds: string[] }>();
  const [draft, setDraft] = useState<BookingDraft>();

  const route =
    id &&
    (kind === 'movies'
      ? city
        ? '/shows/city/' + encodeURIComponent(city._id) + '/movie/'
        : '/shows/movie/'
      : kind === 'events'
        ? '/event-schedules/event/'
        : null);

  const schedules = useResource<Schedule[]>(route ? route + encodeURIComponent(id) : null);
  const play = useResource<{ courts: Court[] }>(
    id && kind === 'play' ? '/play-slots/availability/' + encodeURIComponent(id) + '/' + date : null,
  );
  useAvailabilityUpdates(kind === 'play' && !draft ? 'play' : null, id, date, play.retry);

  const languages = Array.from(
    new Set(
      (schedules.data ?? []).flatMap((show) =>
        show.language ? [show.language] : show.movie?.languages ?? (show.movie?.language ? [show.movie.language] : []),
      ),
    ),
  );
  const language = languages.length === 1 ? languages[0] : chosenLanguage?.movie === id ? chosenLanguage?.value : undefined;
  const visibleSchedules = schedules.data?.filter(
    (show) =>
      kind !== 'movies' ||
      ((!languages.length || (!!language && (!show.language || show.language === language))) &&
        show.showDate?.slice(0, 10) === date),
  );

  const days = Array.from({ length: kind === 'play' ? 14 : 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() + index);
    return {
      key: dateKey(day),
      weekday: day.toLocaleDateString(undefined, { weekday: 'short' }),
      dayNum: day.getDate(),
      month: day.toLocaleDateString(undefined, { month: 'short' }),
    };
  });

  const court = play.data?.courts.find((item) => item._id === selection?.courtId);
  const chosen = court?.slots.filter((slot) => slot.status === 'available' && selection?.slotIds.includes(slot._id)) || [];
  const playSubtotal = chosen.reduce((total, slot) => total + slot.price, 0);

  if (draft) {
    return (
      <Body>
        <Checkout draft={draft} onBack={() => setDraft(undefined)} />
      </Body>
    );
  }

  return (
    <Body
      refresh={kind === 'play' ? play.retry : schedules.retry}
      refreshing={play.refreshing || schedules.refreshing}
      footer={
        kind === 'play' && chosen.length > 0 ? (
          <PriceFooterBar
            summary={`${chosen.length} ${chosen.length === 1 ? 'slot' : 'slots'} · ${court?.name || ''}`}
            totalLabel={`₹${playSubtotal}`}
            ctaLabel="Review booking"
            onPress={() =>
              setDraft({
                kind: 'play',
                itemId: id,
                label: [title, court?.name, date, chosen.map((slot) => slot.startTime).join(', ')].filter(Boolean).join(' · '),
                subtotal: playSubtotal,
                selection: { slotIds: chosen.map((slot) => slot._id) },
              })
            }
          />
        ) : undefined
      }
    >
      <Heading size="xl">{title || 'Availability'}</Heading>

      {kind === 'play' && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map((day) => {
              const active = day.key === date;
              return (
                <Pressable
                  key={day.key}
                  onPress={() => {
                    setDate(day.key);
                    setSelection(undefined);
                  }}
                  style={[
                    local.dayPill,
                    {
                      backgroundColor: active ? colors.primary : colors.panel,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? colors.onPrimary : colors.muted, fontSize: 11, fontWeight: '700' }}>
                    {day.weekday}
                  </Text>
                  <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 17, fontWeight: '800' }}>
                    {day.dayNum}
                  </Text>
                  <Text style={{ color: active ? colors.onPrimary : colors.muted, fontSize: 10, fontWeight: '600' }}>
                    {day.month}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <LoadState {...play} />
          {play.data?.courts.length === 0 && (
            <Card>
              <Copy>No courts are available for this date.</Copy>
            </Card>
          )}

          {play.data?.courts.map((c) => (
            <Card key={c._id}>
              <Heading size="md">{c.name}</Heading>
              {!c.slots.length && <Copy>No slots for this date.</Copy>}
              <View style={styles.row}>
                {c.slots.map((slot) => {
                  const active = selection?.courtId === c._id && selection.slotIds.includes(slot._id);
                  const available = slot.status === 'available';
                  return (
                    <Pressable
                      key={slot._id}
                      disabled={!available}
                      onPress={() => {
                        const previous = selection?.courtId === c._id ? selection.slotIds : [];
                        setSelection({
                          courtId: c._id,
                          slotIds: active ? previous.filter((sid) => sid !== slot._id) : [...previous, slot._id],
                        });
                      }}
                      style={[
                        local.slotPill,
                        {
                          backgroundColor: active ? colors.primary : available ? colors.panel : colors.bg,
                          borderColor: active ? colors.primary : available ? colors.success : colors.border,
                          opacity: available ? 1 : 0.45,
                        },
                      ]}
                    >
                      <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 13, fontWeight: '700' }}>
                        {slot.startTime} – {slot.endTime}
                      </Text>
                      <Text style={{ color: active ? colors.onPrimary : available ? colors.success : colors.muted, fontSize: 12, fontWeight: '700' }}>
                        {available ? `₹${slot.price}` : slot.status}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ))}
        </>
      )}

      <LoadState {...schedules} />

      {kind === 'movies' && !!languages.length && (
        <Card>
          <Heading size="md">{language ? 'Language' : 'Select a language'}</Heading>
          {!language && <Copy>Choose your preferred language to view showtimes.</Copy>}
          <View style={styles.row}>
            {languages.map((option) => (
              <FilterChip
                key={option}
                active={language === option}
                label={option}
                onPress={() => setLanguage({ movie: id, value: option })}
              />
            ))}
          </View>
        </Card>
      )}

      {kind === 'movies' && (!languages.length || language) && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {days.map((day) => {
            const active = day.key === date;
            return (
              <Pressable
                key={day.key}
                onPress={() => setDate(day.key)}
                style={[
                  local.dayPill,
                  {
                    backgroundColor: active ? colors.primary : colors.panel,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.onPrimary : colors.muted, fontSize: 11, fontWeight: '700' }}>
                  {day.weekday}
                </Text>
                <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 17, fontWeight: '800' }}>
                  {day.dayNum}
                </Text>
                <Text style={{ color: active ? colors.onPrimary : colors.muted, fontSize: 10, fontWeight: '600' }}>
                  {day.month}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {visibleSchedules?.length === 0 && (kind !== 'movies' || !languages.length || language) && (
        <Card>
          <Copy>No showtimes are available for this date.</Copy>
        </Card>
      )}

      {visibleSchedules?.map((schedule) => (
        <Card key={schedule._id}>
          <Heading size="md">{schedule.theatre?.name || schedule.venue?.name || 'Schedule'}</Heading>
          <Copy>
            {[
              schedule.screen,
              schedule.showDate || schedule.eventDate ? new Date((schedule.showDate || schedule.eventDate)!).toLocaleDateString() : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Copy>
          <View style={styles.row}>
            {schedule.showTimes.map((slot) => (
              <Pressable
                key={slot._id}
                onPress={() =>
                  router.push({
                    pathname: '/selection',
                    params: {
                      kind,
                      itemId: id,
                      title,
                      scheduleId: schedule._id,
                      slotId: slot._id,
                      time: slot.time,
                      general: bookingType === 'general' ? 'yes' : 'no',
                    },
                  })
                }
                style={({ pressed }) => [
                  local.slotPill,
                  {
                    backgroundColor: colors.panel,
                    borderColor: colors.primary,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '800' }}>{slot.time}</Text>
                {slot.price != null && (
                  <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>₹{slot.price}</Text>
                )}
              </Pressable>
            ))}
          </View>
        </Card>
      ))}
    </Body>
  );
}

const local = StyleSheet.create({
  dayPill: {
    width: 60,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  slotPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    minWidth: 96,
    alignItems: 'center',
    gap: 2,
  },
});
