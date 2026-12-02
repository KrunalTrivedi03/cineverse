import { useResource } from './api';

export type BookingKind = 'movies' | 'events' | 'play';
type Booking = {
  _id: string; bookingRef?: string; status?: string; showDate?: string; eventDate?: string; date?: string;
  showTime?: string; eventTime?: string; playStartTime?: string; movie?: { title?: string }; event?: { title?: string }; eventTitle?: string;
  activityName?: string; venueName?: string; theatre?: { name?: string }; venue?: { name?: string };
  totalAmount?: number; grandTotal?: number; pricing?: { total?: number };
};
export type BookingItem = Booking & { kind: BookingKind };

export function useBookings(token: string | null) {
  const movies = useResource<Booking[]>(token ? '/users/me/bookings' : null, token);
  const events = useResource<Booking[]>(token ? '/users/me/event-bookings' : null, token);
  const play = useResource<Booking[]>(token ? '/users/me/play-bookings' : null, token);
  return {
    entries: [
      ...(movies.data ?? []).map((item): BookingItem => ({ ...item, kind: 'movies' })),
      ...(events.data ?? []).map((item): BookingItem => ({ ...item, kind: 'events' })),
      ...(play.data ?? []).map((item): BookingItem => ({ ...item, kind: 'play' })),
    ],
    loading: movies.loading || events.loading || play.loading,
    refreshing: movies.refreshing || events.refreshing || play.refreshing,
    warming: movies.warming || events.warming || play.warming,
    error: movies.error || events.error || play.error,
    retry: () => { movies.retry(); events.retry(); play.retry(); },
  };
}

export function bookingTitle(item: BookingItem) {
  return item.movie?.title || item.eventTitle || item.event?.title || item.activityName || 'Booking';
}

export function bookingDate(item: BookingItem) {
  const date = item.showDate || item.eventDate || item.date;
  const time = item.showTime || item.eventTime || item.playStartTime;
  if (!date || !time) return date ? Date.parse(date) : NaN;
  const match = time.match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
  if (!match) return Date.parse(date);
  const hours = Number(match[1]);
  const period = match[3]?.toUpperCase();
  const hour = period ? hours % 12 + (period === 'PM' ? 12 : 0) : hours;
  return Date.parse(date.slice(0, 10) + 'T' + String(hour).padStart(2, '0') + ':' + match[2] + ':00+05:30');
}

export function isPast(item: BookingItem) {
  if (!item.showTime && !item.eventTime && !item.playStartTime) {
    const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
    const localDay = (item.showDate || item.eventDate || item.date)?.slice(0, 10);
    return !!localDay && localDay < today;
  }
  return bookingDate(item) < Date.now();
}
