import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, Keyframe, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Text } from './AppText';

const slides = [
  { title: 'Movies', icon: 'movie-open', color: '#A856F4', light: '#E2B9FF', dark: '#641DB3' },
  { title: 'Events', icon: 'ticket', color: '#FC892F', light: '#FFD6A1', dark: '#A9430C' },
  { title: 'Play', icon: 'basketball', color: '#EF4664', light: '#FFC2CD', dark: '#A8183D' },
] as const;

const pinIn = new Keyframe({
  from: { opacity: 0, transform: [{ scale: 0.86 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
}).duration(340);
const pinOut = new Keyframe({
  from: { opacity: 1, transform: [{ scale: 1 }] },
  to: { opacity: 0, transform: [{ scale: 0.93 }] },
}).duration(200);

export function AuthHero() {
  const [index, setIndex] = useState(0);
  const float = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const timer = setInterval(() => setIndex((value) => (value + 1) % slides.length), 2500);
    float.set(withRepeat(withTiming(-7, { duration: 1400 }), -1, true, undefined, ReduceMotion.System));
    return () => clearInterval(timer);
  }, [float]);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: reduceMotion ? 0 : float.get() }] }));
  const slide = slides[index];
  return (
    <View style={styles.hero} accessibilityLabel="Movies, Events and Play" accessible>
      <View style={styles.platform} />
      {[1, 2].map((offset) => {
        const side = slides[(index + offset) % slides.length];
        return <View key={offset} style={[styles.side, offset === 1 ? { left: '12%' } : { right: '12%' }]}>
          <View style={[styles.sidePin, { backgroundColor: side.dark, borderColor: side.color }]} />
        </View>;
      })}
      <Animated.View style={[styles.float, bob]}>
        <Animated.View key={slide.title} entering={reduceMotion ? undefined : pinIn}
          exiting={reduceMotion ? undefined : pinOut} style={styles.slide}>
          <View style={[styles.glow, { backgroundColor: slide.color + '26', shadowColor: slide.color }]} />
          <View style={[styles.pin, { backgroundColor: slide.dark, borderColor: slide.light }]} />
          <View style={[styles.face, { backgroundColor: slide.color, borderColor: slide.light }]}>
            <MaterialCommunityIcons name={slide.icon} size={52} color={slide.light} style={{ transform: [{ rotate: '-14deg' }] }} />
          </View>
        </Animated.View>
      </Animated.View>
      <Animated.View key={slide.title} entering={FadeIn.duration(350)} style={styles.caption}>
        <Text style={[styles.label, { color: slide.light }]}>✦  {slide.title}  ✦</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 232, width: '100%', maxWidth: 395, alignSelf: 'center' },
  platform: { position: 'absolute', top: 134, left: '10%', right: '10%', height: 54, borderRadius: '50%', backgroundColor: '#312353', borderBottomWidth: 1, borderColor: '#7057A8' },
  slide: { position: 'absolute', top: 0, width: 166, height: 174, alignItems: 'center' },
  float: { position: 'absolute', top: 4, width: '100%', alignItems: 'center' },
  glow: { position: 'absolute', top: 2, width: 166, height: 156, borderRadius: 86, shadowOpacity: 0.85, shadowRadius: 28, shadowOffset: { width: 0, height: 0 } },
  pin: { position: 'absolute', top: 36, width: 108, height: 108, borderRadius: 40, borderBottomRightRadius: 8, transform: [{ rotate: '45deg' }], borderWidth: 1 },
  face: { position: 'absolute', top: 12, width: 114, height: 114, borderRadius: 57, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  side: { position: 'absolute', top: 55, transform: [{ rotate: '45deg' }] },
  sidePin: { width: 48, height: 48, borderRadius: 28, borderBottomRightRadius: 4, borderWidth: 1 },
  caption: { position: 'absolute', top: 198, width: '100%', alignItems: 'center' },
  label: { fontSize: 20, fontWeight: '800', letterSpacing: 0.3 },
});
