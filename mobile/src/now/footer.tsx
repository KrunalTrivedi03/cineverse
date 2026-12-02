import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/now/AppText';
import { useChrome } from './chromeContext';
import { useColors } from './ui';

const ASPECT = 760 / 1080;

/**
 * Full-bleed closing banner for the Home screen: a night-street scene, a big muted headline and the
 * NOW wordmark, in the spirit of District's footer.
 */
export function BrandFooter() {
  const colors = useColors();
  const dark = colors.mode === "dark";
  const { width } = useWindowDimensions();
  const inset = useChrome()?.inset ?? 24;
  const w = Math.min(width, 760);

  return (
    <View style={[styles.root, { width: w, backgroundColor: dark ? "#0D0A18" : colors.elevated }]}>
      <Image
        source={require('../../assets/images/now-night.jpg')}
        contentFit="cover"
        transition={200}
        style={{ width: w, height: Math.round(w * ASPECT) }}
        accessibilityLabel="Illustration of a lively city street at night"
      />
      <View style={[styles.text, { paddingBottom: inset + 12, marginTop: dark ? -28 : 14 }]}>
        <Text accessibilityRole="header" style={[styles.headline, { color: dark ? "#BAA8F5" : colors.primary }]}>
          YOUR WORLD OF{'\n'}ENTERTAINMENT
        </Text>
        <Text accessible={false} style={[styles.wordmark, { color: dark ? "#C7BCD9" : colors.text }]}>
          now
        </Text>
        <Text style={[styles.tagline, { color: dark ? "#B1A6C0" : colors.muted }]}>Movies  ·  Events  ·  Play  ·  Shows</Text>
        <View style={styles.links}>
          {[
            ['About', '/about'],
            ['Contact', '/contact'],
          ].map(([label, href]) => (
            <Pressable
              key={href}
              accessibilityRole="link"
              hitSlop={10}
              onPress={() => router.push(href as never)}
              style={({ pressed }) => pressed && { opacity: 0.6 }}
            >
              <Text style={[styles.link, { color: dark ? "#E2D9EE" : colors.text }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignSelf: 'center',
    marginTop: 8,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
  },
  text: { paddingHorizontal: 22, gap: 12 },
  headline: { color: 'rgba(167,139,255,0.5)', fontSize: 38, lineHeight: 40, fontWeight: '800', letterSpacing: -1.2 },
  wordmark: { color: 'rgba(255,255,255,0.2)', fontSize: 68, lineHeight: 72, fontWeight: '800', letterSpacing: -3 },
  tagline: { color: 'rgba(255,255,255,0.42)', fontSize: 12, fontWeight: '600', letterSpacing: 0.4 },
  links: { flexDirection: 'row', gap: 22, marginTop: 4 },
  link: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '600' },
});
