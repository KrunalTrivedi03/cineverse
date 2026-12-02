import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_HEIGHT, useChrome } from './chromeContext';
import { useColors } from './ui';

type RouteLike = { key: string; name: string; params?: object };

/** The few fields of the navigator's tab-bar props that this component relies on. */
export type TabBarProps = {
  state: { index: number; routes: RouteLike[] };
  navigation: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
};

const ITEMS: Record<string, { label: string; on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap }> = {
  index: { label: 'Home', on: 'home', off: 'home-outline' },
  watchlist: { label: 'Watchlist', on: 'bookmark', off: 'bookmark-outline' },
  search: { label: 'Search', on: 'search', off: 'search-outline' },
};

/**
 * A floating tab bar that shrinks while scrolling down.
 */
export function FloatingTabBar({ state, navigation }: TabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const compact = useChrome()?.compact;
  const bottom = Math.max(insets.bottom, 12) + 4;
  const dark = colors.mode === 'dark';

  const slide = useAnimatedStyle(() => {
    const h = compact ? compact.value : 0;
    return {
      transform: [{ scale: interpolate(h, [0, 1], [1, 0.87]) }],
    };
  });

  return (
    <Animated.View style={[styles.wrap, { bottom, pointerEvents: 'box-none' }, slide]}>
      <View
        style={[
          styles.pill,
          {
            backgroundColor: colors.elevated,
            borderColor: colors.border,
            shadowColor: colors.shadow,
            shadowOpacity: dark ? 0.5 : 0.14,
          },
        ]}
      >
        {state.routes
          .filter((route) => ITEMS[route.name])
          .map((route) => {
            const item = ITEMS[route.name];
            const focused = state.routes[state.index]?.key === route.key;
            const tint = focused ? (dark ? colors.text : colors.primary) : colors.muted;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
                }}
                style={({ pressed }) => [
                  styles.item,
                  focused && { width: 80, backgroundColor: dark ? 'rgba(255,255,255,0.12)' : colors.secondary },
                  pressed && !focused && { opacity: 0.6 },
                ]}
              >
                <Ionicons name={focused ? item.on : item.off} size={26} color={tint} />
              </Pressable>
            );
          })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: TAB_BAR_HEIGHT,
    padding: 6,
    borderRadius: 36,
    borderWidth: StyleSheet.hairlineWidth,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: { width: 64, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
