import * as SecureStore from 'expo-secure-store';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { usePreferences } from './preferences';
import { clearBookingReminders } from './reminders';
import { api, ApiError, registerTokenHandler } from './api';

export type Session = { accessToken: string; refreshToken?: string };
const key = 'now.mobileSession';
const activityKey = 'now.lastActiveAt';
const inactivityMs = 3 * 60 * 60_000;
const native = Platform.OS !== 'web';
const SessionContext = createContext<{
  token: string | null; restoring: boolean; managed: boolean; update: (value: Session | null) => Promise<void>;
} | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const { chooseCity } = usePreferences();
  const lastActive = useRef(0);
  const lastSaved = useRef(0);
  const [token, setToken] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [managed, setManaged] = useState(false);
  const current = useRef<Session | null>(null);
  const initialToken = useRef<string | null>(null);
  const refreshing = useRef<Promise<string> | null>(null);

  useEffect(() => {
    async function restore() {
      try {
        if (!native) return;
        const stored = await SecureStore.getItemAsync(key);
        const activity = Number(await SecureStore.getItemAsync(activityKey));
        if (stored && activity && Date.now() - activity >= inactivityMs) {
          const { refreshToken } = JSON.parse(stored) as Session;
          await SecureStore.deleteItemAsync(key);
          chooseCity(undefined);
          void clearBookingReminders().catch(() => {});
          if (refreshToken) void api('/auth/mobile/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
          return;
        }
        if (!stored) return;
        const session = JSON.parse(stored) as Session;
        if (!session.accessToken) return;
        lastActive.current = activity || Date.now();
        current.current = session;
        initialToken.current = session.accessToken;
        setManaged(!!session.refreshToken);
        setToken(session.accessToken);
      } finally {
        setRestoring(false);
      }
    }
    restore().catch(() => {});
    return registerTokenHandler({
      current: (presented) => presented === initialToken.current ? current.current?.accessToken || presented : presented,
      refresh: async (presented) => {
        const previous = current.current;
        if (!previous?.refreshToken) throw new ApiError('Sign in to continue', 401);
        if (presented !== previous.accessToken) {
          if (presented === initialToken.current) return previous.accessToken;
          throw new ApiError('Sign in to continue', 401);
        }
        if (!refreshing.current) {
          refreshing.current = api<Session>('/auth/mobile/refresh', { method: 'POST', body: { refreshToken: previous.refreshToken } })
            .then(async (next) => {
              if (current.current !== previous) throw new ApiError('Sign in to continue', 401);
              if (native) await SecureStore.setItemAsync(key, JSON.stringify(next));
              current.current = next;
              return next.accessToken;
            })
            .catch(async (error) => {
              if (error instanceof ApiError && error.status === 401 && current.current === previous) {
                current.current = null;
                initialToken.current = null;
                setManaged(false);
                setToken(null);
                chooseCity(undefined);
                void clearBookingReminders().catch(() => {});
                if (native) await SecureStore.deleteItemAsync(key).catch(() => {});
              }
              throw error;
            })
            .finally(() => { refreshing.current = null; });
        }
        return refreshing.current;
      },
    });
  }, [chooseCity]);

  const touch = useCallback(() => {
    lastActive.current = Date.now();
    if (native && current.current && lastActive.current - lastSaved.current > 60_000) {
      lastSaved.current = lastActive.current;
      void SecureStore.setItemAsync(activityKey, String(lastActive.current)).catch(() => {});
    }
  }, []);

  const update = useCallback(async (value: Session | null) => {
    if (value) {
      if (native) await SecureStore.setItemAsync(key, JSON.stringify(value));
    } else {
      if (refreshing.current) await refreshing.current.catch(() => {});
      const refreshToken = current.current?.refreshToken;
      if (native) await SecureStore.deleteItemAsync(key);
      if (refreshToken) void api('/auth/mobile/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
      chooseCity(undefined);
      void clearBookingReminders().catch(() => {});
    }
    current.current = value;
    initialToken.current = value?.accessToken || null;
    setManaged(!!value?.refreshToken);
    setToken(initialToken.current);
    if (value) { lastSaved.current = 0; touch(); }
  }, [chooseCity, touch]);

  useEffect(() => {
    if (!token) return;
    function check() {
      if (Date.now() - lastActive.current >= inactivityMs) void update(null).catch(() => {});
    }
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') check(); });
    const timer = setInterval(check, 60_000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, [token, update]);

  return <SessionContext.Provider value={{ token, restoring, managed, update }}><View style={{ flex: 1 }} onTouchStart={touch}>{children}</View></SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Session provider missing.');
  return session;
}
