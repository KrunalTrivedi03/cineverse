import Ionicons from '@expo/vector-icons/Ionicons';
import type { Tabs } from 'expo-router';
import { ComponentProps, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from '@/now/AppText';
import { resetChrome, useCompactChrome } from '@/now/chrome';
import { useColors } from '@/now/ui';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

type Item = { name: string; label: string; icon: keyof typeof Ionicons.glyphMap; iconActive: keyof typeof Ionicons.glyphMap };

const ITEMS: Item[] = [
  { name: 'index', label: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'search', label: 'Search', icon: 'search-outline', iconActive: 'search' },
  { name: 'profile', label: 'Profile', icon: 'person-outline', iconActive: 'person' },
];

// Expanded: icon over label. Compact (scrolling down): icon only.
const FULL = { w: 78, h: 62 };
const COMPACT = { w: 46, h: 38 };

/**
 * Floating pill navigation. It is not fixed in size: it collapses to an icon-only pill while the user scrolls
 * down and expands again on scroll up / at the top. The animation runs on the UI thread (reanimated), and the
 * scroll signal comes from a tiny external store, so the screens never re-render while scrolling.
 */
export default function PillTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const colors = useColors();
  const compact = useCompactChrome();
  const progress = useSharedValue(0);
  const activeName = state.routes[state.index]?.name;

  useEffect(() => {
    progress.value = withTiming(compact ? 1 : 0, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [compact, progress]);

  useEffect(() => { resetChrome(); }, [activeName]);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + 4 }]}>
      <View
        accessibilityRole="tablist"
        style={[
          styles.pill,
          {
            backgroundColor: colors.elevated,
            borderColor: colors.border,
            shadowColor: colors.shadow,
            shadowOpacity: colors.mode === 'light' ? 0.12 : 0.5,
          },
        ]}
      >
        {ITEMS.map((item) => {
          const route = state.routes.find((r) => r.name === item.name);
          if (!route) return null;
          const focused = activeName === item.name;
          return (
            <TabButton
              key={item.name}
              item={item}
              focused={focused}
              progress={progress}
              onPress={() => {
                // Same sequence as the stock bar: emit tabPress (screens may cancel it), then switch.
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

function TabButton({
  item,
  focused,
  progress,
  onPress,
}: {
  item: Item;
  focused: boolean;
  progress: { value: number };
  onPress: () => void;
}) {
  const colors = useColors();

  const box = useAnimatedStyle(() => ({
    width: interpolate(progress.value, [0, 1], [FULL.w, COMPACT.w]),
    height: interpolate(progress.value, [0, 1], [FULL.h, COMPACT.h]),
  }));
  const label = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.55], [1, 0], 'clamp'),
    height: interpolate(progress.value, [0, 1], [14, 0]),
    marginTop: interpolate(progress.value, [0, 1], [3, 0]),
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      hitSlop={4}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.item,
            box,
            { backgroundColor: focused ? colors.secondary : 'transparent', opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name={focused ? item.iconActive : item.icon} size={22} color={focused ? colors.primary : colors.muted} />
          <Animated.View style={[styles.labelBox, label]}>
            <Text numberOfLines={1} style={{ color: focused ? colors.text : colors.muted, fontSize: 11, fontWeight: '700' }}>
              {item.label}
            </Text>
          </Animated.View>
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth * 2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  item: { alignItems: 'center', justifyContent: 'center', borderRadius: 999, overflow: 'hidden' },
  labelBox: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
