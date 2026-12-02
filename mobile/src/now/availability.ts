import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import { origin } from './api';

const events = {
  show: ['seat:locked', 'seat:released', 'seats:released_bulk', 'seats:booked'],
  event: ['event-seat:locked', 'event-seat:released', 'event-seats:released_bulk', 'event-seats:booked'],
  play: ['play-slot:locked', 'play-slot:released', 'play-slots:booked'],
};

export function useAvailabilityUpdates(
  room: keyof typeof events | null, id: string | undefined, slotOrDate: string | undefined, retry: () => void,
) {
  const focused = useIsFocused();
  useEffect(() => {
    if (!room || !id || !slotOrDate || !focused) return;
    const payload = room === 'play' ? { venueId: id, date: slotOrDate }
      : room === 'show' ? { showId: id, slotId: slotOrDate } : { scheduleId: id, slotId: slotOrDate };
    const socket = io(process.env.EXPO_PUBLIC_SOCKET_URL || origin, { transports: ['websocket'] });
    let timer: ReturnType<typeof setTimeout> | undefined;
    function invalidate() {
      clearTimeout(timer);
      timer = setTimeout(retry, 200);
    }
    socket.on('connect', () => {
      socket.emit('join:' + room, payload);
      invalidate();
    });
    events[room].forEach((event) => socket.on(event, invalidate));
    const appState = AppState.addEventListener('change', (state) => { if (state === 'active') invalidate(); });
    const fallback = setInterval(() => { if (AppState.currentState === 'active') invalidate(); }, 25_000);
    return () => {
      clearInterval(fallback);
      clearTimeout(timer);
      appState.remove();
      if (socket.connected) socket.emit('leave:' + room, payload);
      socket.disconnect();
    };
  }, [room, id, slotOrDate, focused, retry]);
}
