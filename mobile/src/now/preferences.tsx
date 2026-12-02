import * as SecureStore from 'expo-secure-store';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';

export type City = { _id: string; name: string; country?: string; state?: string; popular?: boolean };
export type Appearance = 'light' | 'dark' | 'system';

export async function readPreference<T>(key: string): Promise<T | undefined> {
  try {
    const value = Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) : await SecureStore.getItemAsync(key);
    return value ? JSON.parse(value) as T : undefined;
  } catch {
    return undefined;
  }
}

export async function writePreference(key: string, value: unknown) {
  const json = JSON.stringify(value);
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, json);
  else await SecureStore.setItemAsync(key, json);
}

const Preferences = createContext<{
  city?: City; ready: boolean; appearance: Appearance; dark: boolean;
  chooseCity: (city?: City) => void; chooseAppearance: (appearance: Appearance) => void;
} | null>(null);

export function PreferencesProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const cityChanged = useRef(false);
  const [city, setCity] = useState<City>();
  const [appearance, setAppearance] = useState<Appearance>('system');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([readPreference<City>('now.city'), readPreference<Appearance>('now.appearance')]).then(([savedCity, savedAppearance]) => {
      if (!active) return;
      if (!cityChanged.current) setCity(savedCity ?? undefined);
      if (savedAppearance === 'light' || savedAppearance === 'dark' || savedAppearance === 'system') setAppearance(savedAppearance);
      setReady(true);
    });
    return () => { active = false; };
  }, []);
  const chooseCity = useCallback((value?: City) => {
    cityChanged.current = true;
    setCity(value);
    void writePreference('now.city', value ?? null).catch(() => {});
  }, []);
  return <Preferences.Provider value={{
    city, ready, appearance, dark: appearance === 'dark' || (appearance === 'system' && system === 'dark'),
    chooseCity,
    chooseAppearance: (value) => { setAppearance(value); void writePreference('now.appearance', value).catch(() => {}); },
  }}>{children}</Preferences.Provider>;
}

export function usePreferences() {
  const preferences = useContext(Preferences);
  if (!preferences) throw new Error('Preferences provider missing.');
  return preferences;
}
