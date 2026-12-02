import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { bookingDate, bookingTitle, isPast, useBookings } from '@/now/bookings';
import { clearBookingReminders, scheduleBookingReminders } from '@/now/reminders';
import { readPreference, writePreference } from '@/now/preferences';
import { useSession } from '@/now/session';
import { Badge, Body, Button, Card, Copy, Heading, LoadState, useStyles } from '@/now/ui';

export default function NotificationsScreen() {
  const { token } = useSession();
  const styles = useStyles();
  const bookings = useBookings(token);
  const [read, setRead] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const upcoming = bookings.entries.filter((item) => item.status === 'confirmed' && !isPast(item));

  useEffect(() => {
    let active = true;
    void readPreference<string[]>('now.readReminders').then((saved) => {
      if (active && saved) setRead(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  async function reminders(enable: boolean) {
    setBusy(true);
    try {
      if (enable) {
        if (!token) return;
        const count = await scheduleBookingReminders(upcoming, token);
        setNotice(
          count
            ? 'Reminders are set for two hours before your bookings.'
            : 'No upcoming bookings have a start time far enough away for a reminder.',
        );
      } else {
        await clearBookingReminders();
        setNotice('Booking reminders are off.');
      }
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Body refresh={token ? bookings.retry : undefined} refreshing={bookings.refreshing}>
      {!token ? (
        <Card>
          <Heading size="md">Booking reminders</Heading>
          <Copy>Sign in to schedule 2-hour pre-show reminders for your bookings.</Copy>
          <Button active onPress={() => router.push('/account')}>
            Sign in
          </Button>
        </Card>
      ) : (
        <>
          <LoadState {...bookings} />
          {Platform.OS !== 'web' && (
            <Card>
              <Heading size="md">Pre-show reminders</Heading>
              <Copy>Receive a local notification 2 hours before your scheduled movie, event or Play slot.</Copy>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Button active disabled={busy || bookings.loading || !!bookings.error} onPress={() => void reminders(true)}>
                    Enable reminders
                  </Button>
                </View>
                <View style={{ flex: 1 }}>
                  <Button disabled={busy} onPress={() => void reminders(false)}>
                    Clear all
                  </Button>
                </View>
              </View>
            </Card>
          )}
          {!!notice && (
            <Card>
              <Copy>{notice}</Copy>
            </Card>
          )}
          {!bookings.loading && !bookings.error && !upcoming.length && (
            <Card>
              <Copy>No upcoming booking reminders.</Copy>
            </Card>
          )}
          {upcoming.map((item) => {
            const key = item.kind + item._id;
            const isRead = read.includes(key);
            return (
              <Card key={key}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Badge label={isRead ? 'READ' : 'UPCOMING'} tone={isRead ? 'neutral' : 'primary'} />
                </View>
                <Heading size="md">{bookingTitle(item)}</Heading>
                <Copy>
                  {Number.isFinite(bookingDate(item))
                    ? (item.showDate || item.eventDate || item.date)?.slice(0, 10)
                    : item.bookingRef}
                </Copy>
                {!isRead && (
                  <Button
                    size="sm"
                    onPress={() => {
                      const next = [...read, key].slice(-40);
                      setRead(next);
                      void writePreference('now.readReminders', next).catch(() => {});
                    }}
                  >
                    Mark as read
                  </Button>
                )}
              </Card>
            );
          })}
        </>
      )}
    </Body>
  );
}
