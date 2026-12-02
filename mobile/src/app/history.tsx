import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from '@/now/AppText';
import { Alert, StyleSheet, View } from 'react-native';
import { api } from '@/now/api';
import { bookingDate, bookingTitle, isPast, useBookings } from '@/now/bookings';
import { useSession } from '@/now/session';
import {
  Badge,
  Body,
  Button,
  Card,
  Copy,
  Heading,
  ListGroup,
  ListRow,
  LoadState,
  TabUnderline,
  useColors,
  useStyles,
} from '@/now/ui';

const tabs = ['Upcoming', 'Past', 'Cancelled'] as const;
type Tab = (typeof tabs)[number];

export default function HistoryScreen() {
  const { token, restoring } = useSession();
  const styles = useStyles();
  const colors = useColors();
  const bookings = useBookings(token);
  const [tab, setTab] = useState<Tab>('Upcoming');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const items = bookings.entries
    .filter((item) => {
      if (tab === 'Cancelled') return item.status === 'cancelled' || item.status === 'refunded';
      return item.status === 'confirmed' && (tab === 'Past' ? isPast(item) : !isPast(item));
    })
    .sort((a, b) => (bookingDate(a) - bookingDate(b)) * (tab === 'Upcoming' ? 1 : -1));

  async function manage(path: string, bookingId: string) {
    setBusy(true);
    setNotice('');
    try {
      const response = await api<{ message: string }>(path, { method: 'POST', token, body: { bookingId } });
      setNotice(response.message);
      bookings.retry();
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (restoring) return <Body><LoadState loading retry={bookings.retry} /></Body>;
  if (!token) {
    return (
      <Body>
        <Card>
          <Heading size="md">Your tickets</Heading>
          <Copy>Sign in to view your upcoming passes, QR tickets, and booking history.</Copy>
          <Button active onPress={() => router.push('/account')}>Sign in</Button>
        </Card>
      </Body>
    );
  }

  return (
    <Body refresh={bookings.retry} refreshing={bookings.refreshing}>
      <TabUnderline
        tabs={tabs.map((option) => ({ key: option, label: option }))}
        active={tab}
        onChange={setTab}
      />

      <LoadState {...bookings} />

      {!bookings.loading && !bookings.error && !items.length && (
        <Card>
          <Copy>No {tab.toLowerCase()} bookings yet.</Copy>
        </Card>
      )}

      {!!notice && (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      )}

      {items.map((item) => {
        const total = item.totalAmount ?? item.grandTotal ?? item.pricing?.total;
        const venue = item.theatre?.name || item.venue?.name || item.venueName;
        const date = item.showDate || item.eventDate || item.date;
        const categoryIdx = item.kind === 'movies' ? 0 : item.kind === 'events' ? 2 : 3;
        const kindLabel = item.kind === 'movies' ? 'Movie' : item.kind === 'events' ? 'Event' : 'Play';

        return (
          <View
            key={item.kind + item._id}
            style={[local.ticketCard, { backgroundColor: colors.category[categoryIdx], borderColor: colors.border }]}
          >
            <View style={local.topRow}>
              <Badge label={kindLabel} tone="neutral" />
              {item.status && (
                <Badge
                  label={item.status.toUpperCase()}
                  tone={item.status === 'confirmed' ? 'success' : 'error'}
                />
              )}
            </View>
            <Text style={{ color: colors.text, fontSize: 19, fontWeight: '800' }}>{bookingTitle(item)}</Text>
            {!!venue && <Text style={{ color: colors.muted, fontSize: 14, fontWeight: '600' }}>{venue}</Text>}
            <View style={[local.divider, { borderColor: colors.border }]} />
            <View style={local.metaRow}>
              <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>
                {[date?.slice(0, 10), item.showTime || item.eventTime || item.playStartTime].filter(Boolean).join(' · ')}
              </Text>
              {total != null && <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>₹{total}</Text>}
            </View>
            {!!item.bookingRef && (
              <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>Ref: {item.bookingRef}</Text>
            )}
            {item.status === 'confirmed' && (
              <View style={[styles.row, { marginTop: 4 }]}>
                <Button
                  active
                  size="sm"
                  onPress={() => router.push({ pathname: '/ticket', params: { kind: item.kind, id: item._id } })}
                >
                  View ticket
                </Button>
                {item.kind !== 'play' && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onPress={() =>
                      void manage(
                        item.kind === 'movies' ? '/payment/resend-confirmation' : '/event-payment/resend-confirmation',
                        item._id,
                      )
                    }
                  >
                    Resend email
                  </Button>
                )}
                {item.kind === 'play' && tab === 'Upcoming' && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onPress={() =>
                      Alert.alert(
                        'Cancel this booking?',
                        'An eligible refund goes to your original payment method.',
                        [
                          { text: 'Keep booking', style: 'cancel' },
                          { text: 'Cancel booking', style: 'destructive', onPress: () => void manage('/play-payment/cancel', item._id) },
                        ],
                      )
                    }
                  >
                    Cancel & refund
                  </Button>
                )}
              </View>
            )}
          </View>
        );
      })}

      <ListGroup>
        <ListRow
          icon="receipt-outline"
          title="Transaction history"
          subtitle="View payment receipts and remove old entries"
          onPress={() => router.push('/transactions')}
          last
        />
      </ListGroup>
    </Body>
  );
}

const local = StyleSheet.create({
  ticketCard: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  divider: { borderTopWidth: 1, borderStyle: 'dashed', marginVertical: 4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
