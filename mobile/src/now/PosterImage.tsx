import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Shows the WHOLE poster (contain) over a blurred, dimmed copy of itself, so any aspect ratio
 * (portrait poster, landscape banner) is fully visible with no empty bars and no cropping.
 */
export function PosterImage({ uri, style, bottomInset = 0 }: { uri?: string; style?: StyleProp<ViewStyle>; bottomInset?: number }) {
  if (!uri) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Image source={{ uri }} blurRadius={30} contentFit="cover" cachePolicy="memory-disk" recyclingKey={uri} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.28)' }]} />
      <Image source={{ uri }} contentFit="contain" transition={160} cachePolicy="memory-disk" recyclingKey={uri}
        style={[StyleSheet.absoluteFill, { bottom: bottomInset }]} />
    </View>
  );
}
