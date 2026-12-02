import { Platform } from 'react-native';
import { api } from './api';
import { BookingItem, bookingDate, bookingTitle } from './bookings';

const prefix = 'now-booking-';
const channelId = 'booking-reminders';

export async function clearBookingReminders() {
  if (Platform.OS === 'web') return;
  const notifications = await import('expo-notifications');
  const scheduled = await notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((item) => item.identifier.startsWith(prefix))
    .map((item) => notifications.cancelScheduledNotificationAsync(item.identifier)));
}

export async function scheduleBookingReminders(items: BookingItem[], token: string) {
  const notifications = await import('expo-notifications');
  if (Platform.OS === 'android') {
    await notifications.setNotificationChannelAsync(channelId, { name: 'Booking reminders', importance: notifications.AndroidImportance.DEFAULT });
  }
  const { status } = await notifications.requestPermissionsAsync();
  if (status !== 'granted') throw new Error('Allow notifications in device settings to receive reminders.');
  const bookings = await Promise.all(items.slice(0, 40).map(async (item) => {
    if (item.kind !== 'play') return item;
    const ticket = await api<{ time?: string }>('/tickets/play/' + encodeURIComponent(item._id), { token }).catch(() => undefined);
    return { ...item, playStartTime: ticket?.time?.match(/^\d{1,2}:\d{2}/)?.[0] };
  }));
  await clearBookingReminders();
  const reminders = bookings.filter((item) => (item.showTime || item.eventTime || item.playStartTime) && bookingDate(item) - 7_200_000 > Date.now())
    .sort((a, b) => bookingDate(a) - bookingDate(b)).slice(0, 40);
  await Promise.all(reminders.map((item) => notifications.scheduleNotificationAsync({
    identifier: prefix + item.kind + item._id,
    content: { title: bookingTitle(item), body: 'Your NOW booking starts in two hours.' },
    trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date: new Date(bookingDate(item) - 7_200_000), channelId },
  })));
  return reminders.length;
}
