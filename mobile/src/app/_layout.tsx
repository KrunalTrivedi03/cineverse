import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { FONT_ASSETS, setFontsReady, FONT } from '@/theme/typography';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PreferencesProvider, usePreferences } from '@/now/preferences';
import { SessionProvider } from '@/now/session';
import { useColors } from '@/now/ui';

export default function RootLayout() {
  const [client] = useState(() => new QueryClient());
  const [loaded, error] = useFonts({ ...FONT_ASSETS, ...Ionicons.font });
  setFontsReady(loaded);
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={client}>
        <PreferencesProvider>
          <SessionProvider>
            <Navigation />
          </SessionProvider>
        </PreferencesProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function Navigation() {
  const { dark } = usePreferences();
  const colors = useColors();

  return <>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <Stack screenOptions={{
      headerStyle: { backgroundColor: colors.bg },
      headerTitleStyle: { fontFamily: FONT.semibold },
      headerTintColor: colors.text,
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.bg },
      animation: 'slide_from_right',
      animationDuration: 240,
      freezeOnBlur: true,
      fullScreenGestureEnabled: true,
    }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="explore" options={{ title: 'Browse' }} />
      <Stack.Screen name="item/[kind]/[id]" options={{ title: 'Details' }} />
      <Stack.Screen name="account" options={{ headerShown: false }} />
      <Stack.Screen name="watchlist" options={{ title: 'Wishlist' }} />
      <Stack.Screen name="history" options={{ title: 'Bookings' }} />
      <Stack.Screen name="appearance" options={{ title: 'Appearance', presentation: 'formSheet' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="transactions" options={{ title: 'Transactions' }} />
      <Stack.Screen name="location" options={{ title: 'Select location' }} />
      <Stack.Screen name="quickpay" options={{ title: 'QuickPay' }} />
      <Stack.Screen name="about" options={{ title: 'About NOW' }} />
      <Stack.Screen name="ticket" options={{ title: 'Booking ticket' }} />
      <Stack.Screen name="contact" options={{ title: 'Contact NOW' }} />
      <Stack.Screen name="schedule" options={{ title: 'Availability' }} />
      <Stack.Screen name="selection" options={{ title: 'Ticket options' }} />
    </Stack>
  </>;
}
