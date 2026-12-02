import Ionicons from '@expo/vector-icons/Ionicons';
import { View, useWindowDimensions } from 'react-native';
import { Text } from '@/now/AppText';
import { useColors } from '@/now/ui';

/**
 * Theme-aware NOW wordmark built from the app palette — no bitmap, so it follows light/dark automatically:
 * "N" uses the text colour, the play-ring "O" and the "W" use the brand violet.
 * `ghost` renders it in the muted footer tone.
 */
export function NowLogo({ height = 28, ghost = false }: { height?: number; ghost?: boolean }) {
  const colors = useColors();
  const ink = ghost ? colors.ghost : colors.text;
  const accent = ghost ? colors.ghost : colors.primary;
  const letter = { fontSize: height * 1.22, lineHeight: height * 1.3, fontWeight: '800' as const, letterSpacing: -height * 0.04, includeFontPadding: false };
  const ring = height * 0.92;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="NOW"
      style={{ flexDirection: 'row', alignItems: 'center', height, gap: height * 0.04 }}
    >
      <Text style={[letter, { color: ink }]}>N</Text>
      <View
        style={{
          width: ring, height: ring, borderRadius: ring / 2, borderWidth: ring * 0.2, borderColor: accent,
          alignItems: 'center', justifyContent: 'center',
        }}
      >
        <Ionicons name="play" size={ring * 0.4} color={ink} style={{ marginLeft: ring * 0.04 }} />
      </View>
      <Text style={[letter, { color: accent }]}>W</Text>
    </View>
  );
}

/** Big muted sign-off at the end of the home screen (same idea as the Zomato / District footer). */
export function NowFooter() {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const size = Math.min(Math.max((Math.min(width, 760) - 40) / 9.1, 24), 64);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ paddingTop: 22, paddingBottom: 8, gap: 22 }}>
      <Text style={{ color: colors.ghost, fontSize: size, lineHeight: size * 1.02, fontWeight: '800', letterSpacing: -size * 0.05 }}>
        YOUR WORLD OF{'\n'}ENTERTAINMENT
      </Text>
      <NowLogo height={Math.round(size * 1.15)} ghost />
    </View>
  );
}
