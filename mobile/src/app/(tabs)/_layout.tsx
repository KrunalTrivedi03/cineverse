import { Tabs } from 'expo-router';
import PillTabBar from '@/now/PillTabBar';
import { useColors } from '@/now/ui';

/**
 * Three tabs: Home, Search and Profile. Wishlist and Offers now live inside Profile, and the booking history is a
 * regular stack screen. The tab bar is a floating pill that collapses while scrolling (see PillTabBar).
 */
export default function TabsLayout() {
  const colors = useColors();
  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        lazy: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
