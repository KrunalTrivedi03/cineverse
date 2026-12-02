import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, PropsWithChildren, ReactNode, useEffect, useState } from 'react';
import { Text, TextInput } from '@/now/AppText';
import { Image } from 'expo-image';
import { Platform, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, TextInputProps, View, ViewStyle } from 'react-native';
import { usePreferences } from './preferences';
import { assetUrl } from './api';
import { reportScroll } from './chrome';
import { PosterImage } from './PosterImage';

// District-style palette: near-black canvas, violet brand colour, generous radii.
const light = {
  mode: 'light' as 'light' | 'dark',
  bg: '#F6F5FA',
  panel: '#FFFFFF',
  elevated: '#FFFFFF',
  secondary: '#EEE9FF',
  primary: '#6A3DE8',
  onPrimary: '#FFFFFF',
  text: '#14131A',
  muted: '#6B6A78',
  accent: '#6A3DE8',
  border: '#E9E7F1',
  success: '#12915F',
  error: '#D63B4B',
  warning: '#B76E00',
  successTint: '#E4F6EE',
  failureTint: '#FDE8EA',
  warningTint: '#FFF1D6',
  scrim: 'rgba(10,8,20,0.52)',
  shadow: '#1A1033',
  glowTop: '#EEE9FF',
  ghost: '#E4DFF4',
  category: ['#EEE9FF', '#FCE7F6', '#DDF3F8', '#FFEBD9', '#DDF5E8', '#FFF3CC'],
  categoryAccent: ['#6A3DE8', '#C026A3', '#0E7490', '#C2570C', '#15803D', '#A16207'],
};

const dark: typeof light = {
  mode: 'dark',
  bg: '#0B0B10',
  panel: '#15151C',
  elevated: '#1C1C25',
  secondary: 'rgba(139,108,255,0.16)',
  primary: '#A78BFF',
  onPrimary: '#FFFFFF',
  text: '#F5F5F8',
  muted: '#9A9AAA',
  accent: '#7C4DFF',
  border: 'rgba(255,255,255,0.08)',
  success: '#34D399',
  error: '#FF6B7A',
  warning: '#FBBF24',
  successTint: '#0F2A22',
  failureTint: '#34151B',
  warningTint: '#33260D',
  scrim: 'rgba(0,0,0,0.74)',
  shadow: '#000000',
  glowTop: '#1A1233',
  ghost: '#1C1B28',
  category: ['#1B1533', '#2A1430', '#10262E', '#2B1D12', '#13261C', '#2B2110'],
  categoryAccent: ['#A78BFF', '#FF7AD9', '#5CD4E8', '#FFA45C', '#56D9A3', '#FFD166'],
};

export type NowColors = typeof light;

export function useColors() {
  return usePreferences().dark ? dark : light;
}

export function useStyles() {
  return usePreferences().dark ? darkStyles : lightStyles;
}

export function Body({
  children,
  refresh,
  refreshing = false,
  noPadding = false,
  footer,
  tabInset = false,
}: PropsWithChildren<{
  refresh?: () => void;
  refreshing?: boolean;
  noPadding?: boolean;
  footer?: ReactNode;
  /** Reserve room for the floating pill tab bar (tab screens only). */
  tabInset?: boolean;
}>) {
  const styles = useStyles();
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScroll={reportScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.scroll, footer ? { paddingBottom: 110 } : undefined]}
        refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} /> : undefined}
      >
        <View style={[styles.content, noPadding && { paddingHorizontal: 0, paddingTop: 0 }, tabInset && { paddingBottom: 124 }]}>{children}</View>
      </ScrollView>
      {footer}
    </View>
  );
}

export function Heading({ children, size = 'lg' }: PropsWithChildren<{ size?: 'md' | 'lg' | 'xl' }>) {
  const styles = useStyles();
  const extra = size === 'xl' ? styles.headingXl : size === 'md' ? styles.headingMd : undefined;
  return (
    <Text accessibilityRole="header" style={[styles.heading, extra]}>
      {children}
    </Text>
  );
}

export function Copy({ children, numberOfLines, style }: PropsWithChildren<{ numberOfLines?: number; style?: StyleProp<ViewStyle | object> }>) {
  const styles = useStyles();
  return (
    <Text numberOfLines={numberOfLines} style={[styles.copy, style as never]}>
      {children}
    </Text>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel = 'See all',
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={shared.sectionHeader}>
      <View style={{ flex: 1, gap: 2 }}>
        <Heading size="md">{title}</Heading>
        {!!subtitle && <Copy numberOfLines={1}>{subtitle}</Copy>}
      </View>
      {!!onAction && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel + ' ' + title}
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [shared.sectionAction, { backgroundColor: colors.secondary, opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>{actionLabel}</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.primary} />
        </Pressable>
      )}
    </View>
  );
}

export function Badge({
  label,
  tone = 'primary',
}: {
  label: string;
  tone?: 'primary' | 'neutral' | 'success' | 'error' | 'warning';
}) {
  const colors = useColors();
  const map = {
    primary: { bg: colors.secondary, fg: colors.primary },
    neutral: { bg: colors.elevated, fg: colors.muted },
    success: { bg: colors.successTint, fg: colors.success },
    error: { bg: colors.failureTint, fg: colors.error },
    warning: { bg: colors.warningTint, fg: colors.warning },
  }[tone];
  return (
    <View
      style={[
        shared.badge,
        {
          backgroundColor: map.bg,
          borderColor: tone === 'neutral' ? colors.border : 'transparent',
          borderWidth: tone === 'neutral' ? 1 : 0,
        },
      ]}
    >
      <Text style={{ color: map.fg, fontSize: 11, fontWeight: '700', letterSpacing: 0.2 }}>{label}</Text>
    </View>
  );
}

export function Card({
  children,
  style,
  tinted,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; tinted?: string }>) {
  const styles = useStyles();
  return <View style={[styles.surfaceCard, tinted ? { backgroundColor: tinted } : undefined, style]}>{children}</View>;
}

export function Button({
  children,
  icon,
  onPress,
  active,
  disabled,
  size = 'md',
}: {
  children: ReactNode;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        active && styles.active,
        (pressed || disabled) && styles.dim,
      ]}
    >
      {icon && <Ionicons accessible={false} name={icon} size={18} color={active ? colors.onPrimary : colors.primary} />}
      <Text style={[styles.buttonLabel, size === 'sm' && { fontSize: 13 }, active && styles.activeLabel]}>
        {children}
      </Text>
    </Pressable>
  );
}

export function FilterChip({
  label,
  icon,
  active,
  onPress,
  disabled,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        shared.chip,
        {
          backgroundColor: active ? colors.accent : colors.panel,
          borderColor: active ? colors.accent : colors.border,
          opacity: pressed || disabled ? 0.65 : 1,
        },
      ]}
    >
      {icon && <Ionicons accessible={false} name={icon} size={17} color={active ? colors.onPrimary : colors.muted} />}
      <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 13, fontWeight: active ? '700' : '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder,
  placeholders,
  onSubmitEditing,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  placeholders?: string[];
  onSubmitEditing?: () => void;
}) {
  const colors = useColors();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!placeholders?.length || value) return;
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % placeholders.length), 3200);
    return () => clearInterval(timer);
  }, [placeholders, value]);
  const activePlaceholder = placeholders?.length ? placeholders[index] : placeholder || 'Search';

  return (
    <View style={[shared.searchBar, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
      <Ionicons name="search-outline" size={21} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={activePlaceholder}
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        onSubmitEditing={onSubmitEditing}
        accessibilityLabel={activePlaceholder}
        style={[shared.searchInput, { color: colors.text }]}
      />
      {!!value && (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChangeText('')} hitSlop={8}>
          <View style={[shared.clearPill, { backgroundColor: colors.secondary }]}>
            <Ionicons name="close" size={18} color={colors.primary} />
          </View>
        </Pressable>
      )}
    </View>
  );
}

export function TabUnderline<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
}) {
  const colors = useColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}
      contentContainerStyle={{ gap: 24, paddingHorizontal: 2 }}
    >
      {tabs.map((item) => {
        const selected = item.key === active;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(item.key)}
            style={[shared.tabItem, { borderBottomColor: selected ? colors.primary : 'transparent' }]}
          >
            <Text style={{ color: selected ? colors.text : colors.muted, fontSize: 15, fontWeight: selected ? '800' : '600' }}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function CategoryTile({
  label,
  subtitle,
  icon,
  bg,
  accent,
  onPress,
}: {
  label: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  bg: string;
  accent: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${label}, ${subtitle}` : label}
      onPress={onPress}
      style={({ pressed }) => [shared.categoryTile, { opacity: pressed ? 0.75 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
    >
      <View style={[shared.categoryCard, { backgroundColor: bg, borderColor: colors.border }]}>
        <View style={[shared.categoryIconBadge, { backgroundColor: accent }]}>
          <Ionicons name={icon} size={24} color="#FFFFFF" />
        </View>
        <Text numberOfLines={1} style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>
          {label}
        </Text>
        {!!subtitle && (
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 10.5, fontWeight: '500' }}>
            {subtitle}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

/**
 * Small poster card used in every home rail. memo'd + fixed size so lists stay cheap to scroll.
 * `chip` is a coloured category label (used by "In the spotlight"); `price` sits on the bottom of the art.
 */
export const SmallCard = memo(function SmallCard({
  uri,
  title,
  subtitle,
  badge,
  chip,
  price,
  width = 118,
  ratio = 1.5,
  onPress,
}: {
  uri?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  chip?: { label: string; color: string; icon?: keyof typeof Ionicons.glyphMap };
  price?: string;
  width?: number;
  /** art height divided by width */
  ratio?: number;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[chip?.label, title, subtitle, price].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [{ width, gap: 7, opacity: pressed ? 0.8 : 1 }]}
    >
      <View style={[shared.smallArt, { height: width * ratio, backgroundColor: colors.secondary, borderColor: colors.border }]}>
        <Text style={{ color: colors.primary, fontSize: 22, fontWeight: '800' }}>{title[0]?.toUpperCase() || 'N'}</Text>
        <PosterImage uri={uri} />
        {!!chip && (
          <View style={[shared.smallChip, { backgroundColor: chip.color }]}>
            {!!chip.icon && <Ionicons name={chip.icon} size={10} color="#FFFFFF" />}
            <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>{chip.label}</Text>
          </View>
        )}
        {!chip && !!badge && (
          <View style={shared.smallBadge}>
            <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>{badge}</Text>
          </View>
        )}
        {!!price && (
          <View style={shared.smallPrice}>
            <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{price}</Text>
          </View>
        )}
      </View>
      <View style={{ gap: 1 }}>
        <Text numberOfLines={1} style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>{title}</Text>
        {!!subtitle && <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11 }}>{subtitle}</Text>}
      </View>
    </Pressable>
  );
});

export function CompactThumbRow({
  imagePath,
  title,
  subtitle,
  highlight,
  onPress,
}: {
  imagePath?: string;
  title: string;
  subtitle?: string;
  highlight?: string;
  onPress: () => void;
}) {
  const colors = useColors();
  const uri = assetUrl(imagePath);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [shared.thumbRow, pressed && { opacity: 0.75 }]}
    >
      <View style={[shared.thumbImgBox, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '800' }}>{title[0]?.toUpperCase() || 'N'}</Text>
        {uri && <Image source={{ uri }} contentFit="cover" transition={120} cachePolicy="memory-disk" style={StyleSheet.absoluteFill} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>
          {title}
        </Text>
        {!!highlight ? (
          <Text numberOfLines={1} style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
            {highlight}
          </Text>
        ) : !!subtitle ? (
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function ListGroup({ children, title }: PropsWithChildren<{ title?: string }>) {
  const colors = useColors();
  return (
    <View style={{ gap: 10 }}>
      {!!title && (
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800', paddingHorizontal: 2 }}>{title}</Text>
      )}
      <View style={[shared.listGroup, { backgroundColor: colors.panel, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  trailing,
  onPress,
  destructive,
  last,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  trailing?: string;
  onPress?: () => void;
  destructive?: boolean;
  last?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        shared.listRow,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        pressed && onPress && { opacity: 0.65 },
      ]}
    >
      {!!icon && (
        <View style={[shared.listIcon, { backgroundColor: destructive ? colors.failureTint : colors.elevated }]}>
          <Ionicons name={icon} size={21} color={destructive ? colors.error : colors.primary} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: destructive ? colors.error : colors.text, fontSize: 15, fontWeight: '700' }}>{title}</Text>
        {!!subtitle && <Text style={{ color: colors.muted, fontSize: 12 }}>{subtitle}</Text>}
      </View>
      {trailing ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>{trailing}</Text>
          {onPress && <Ionicons name="chevron-forward" size={17} color={colors.muted} />}
        </View>
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={17} color={colors.muted} />
      ) : null}
    </Pressable>
  );
}

export function StatusHero({
  tone,
  title,
  subtitle,
  children,
}: PropsWithChildren<{ tone: 'success' | 'error'; title: string; subtitle?: string }>) {
  const colors = useColors();
  const isSuccess = tone === 'success';
  const bg = isSuccess ? colors.successTint : colors.failureTint;
  const accent = isSuccess ? colors.success : colors.error;
  return (
    <View accessibilityLiveRegion="polite" style={[shared.statusHero, { backgroundColor: bg, borderColor: accent }]}>
      <View style={[shared.statusBadge, { backgroundColor: accent }]}>
        <Ionicons accessible={false} name={isSuccess ? "checkmark" : "alert"} size={28} color="#FFFFFF" />
      </View>
      <Text style={{ color: colors.text, fontSize: 23, fontWeight: '800', textAlign: 'center' }}>{title}</Text>
      {!!subtitle && (
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', paddingHorizontal: 10 }}>
          {subtitle}
        </Text>
      )}
      {children}
    </View>
  );
}

export function PriceFooterBar({
  summary,
  totalLabel,
  ctaLabel,
  onPress,
  disabled,
}: {
  summary?: string;
  totalLabel: string;
  ctaLabel: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={[shared.priceFooter, { backgroundColor: colors.elevated, borderTopColor: colors.border }]}>
      <View style={{ flex: 1, gap: 2 }}>
        {!!summary && (
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>
            {summary}
          </Text>
        )}
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{totalLabel}</Text>
      </View>
      <View style={{ minWidth: 152 }}>
        <Button active disabled={disabled} onPress={onPress}>
          {ctaLabel}
        </Button>
      </View>
    </View>
  );
}

export function QRFrame({ uri, size = 210 }: { uri: string; size?: number }) {
  const colors = useColors();
  return (
    <View style={[shared.qrFrame, { borderColor: colors.primary }]}>
      <Image source={{ uri }} accessibilityLabel="Booking QR code" style={{ width: size, height: size, borderRadius: 8 }} />
    </View>
  );
}

export function Skeleton({ height = 16, width = '100%', radius = 10 }: { height?: number; width?: number | `${number}%`; radius?: number }) {
  const colors = useColors();
  return <View style={{ height, width, borderRadius: radius, backgroundColor: colors.border, opacity: 0.7 }} />;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[styles.input, props.multiline && { minHeight: 100, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

export function LoadState({
  loading,
  warming,
  error,
  retry,
}: {
  loading: boolean;
  warming?: boolean;
  error?: string;
  retry: () => void;
}) {
  const styles = useStyles();
  const colors = useColors();
  if (warming) {
    return (
      <View style={[styles.feedback, { borderColor: colors.primary, borderWidth: 1 }]}>
        <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>Waking up the server…</Text>
        <Copy>This can take a few seconds after idle.</Copy>
      </View>
    );
  }
  if (loading) {
    return (
      <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={styles.feedback}>
        <Skeleton height={16} width="82%" />
        <Skeleton height={14} width="58%" />
        <Skeleton height={14} width="40%" />
      </View>
    );
  }
  if (!error) return null;
  return (
    <View style={[styles.feedback, { borderColor: colors.error, borderWidth: 1 }]}>
      <Text accessibilityLiveRegion="polite" style={[styles.copy, { color: colors.error, fontWeight: '600' }]}>
        {error}
      </Text>
      <Button onPress={retry}>Try again</Button>
    </View>
  );
}

export function Poster({ path, title, wide }: { path?: string; title: string; wide?: boolean }) {
  const styles = useStyles();
  const uri = assetUrl(path);
  return (
    <View style={[styles.poster, wide && styles.wide]}>
      <Text style={styles.posterLabel} numberOfLines={3}>
        {title}
      </Text>
      <PosterImage uri={uri} />
    </View>
  );
}

const shared = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  chip: { minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    minHeight: 52,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 10 },
  clearPill: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tabItem: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 2.5, paddingHorizontal: 2 },
  categoryTile: { flex: 1, minWidth: 0, paddingTop: 20 },
  categoryCard: { alignItems: 'center', gap: 2, paddingTop: 30, paddingBottom: 12, paddingHorizontal: 4, borderRadius: 20, borderWidth: 1 },
  categoryIconBadge: {
    position: 'absolute', top: -20, width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    transform: [{ rotate: '-7deg' }],
  },
  smallArt: { width: '100%', borderRadius: 16, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  smallChip: { position: 'absolute', top: 7, left: 7, maxWidth: '88%', flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  smallBadge: { position: 'absolute', top: 7, left: 7, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.6)' },
  smallPrice: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: 'rgba(0,0,0,0.62)' },
  thumbRow: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '48%' },
  thumbImgBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listGroup: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  listIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statusHero: { borderRadius: 28, borderWidth: 1, padding: 24, alignItems: 'center', gap: 10 },
  statusBadge: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  priceFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 18,
    borderWidth: 2,
    alignSelf: 'center',
  },
});

const makeStyles = (colors: NowColors) =>
  StyleSheet.create({
    scroll: { flexGrow: 1 },
    content: {
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 56,
      gap: 24,
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
    },
    heading: { color: colors.text, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.5 },
    headingMd: { fontSize: 19, lineHeight: 24, letterSpacing: -0.3 },
    headingXl: { fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
    copy: { color: colors.muted, fontSize: 13, lineHeight: 19 },
    button: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingVertical: 13,
      paddingHorizontal: 20,
      minHeight: 52,
      justifyContent: 'center',
      borderRadius: 18,
      backgroundColor: colors.panel,
      borderWidth: 1,
      borderColor: colors.border,
    },
    buttonSm: { minHeight: 44, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 10 },
    buttonLabel: { color: colors.text, fontWeight: '700', fontSize: 15, textAlign: 'center' },
    active: { backgroundColor: colors.accent, borderColor: colors.accent },
    activeLabel: { color: colors.onPrimary },
    dim: { opacity: 0.55 },
    field: { gap: 6 },
    fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '700' },
    input: {
      backgroundColor: colors.panel,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 11,
      minHeight: 52,
      color: colors.text,
      borderRadius: 16,
      fontSize: 15,
    },
    group: { gap: 12 },
    loadingLine: { height: 14, borderRadius: 7, backgroundColor: colors.border, width: '88%' },
    feedback: { gap: 12, backgroundColor: colors.panel, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: colors.border },
    surfaceCard: {
      backgroundColor: colors.elevated,
      borderRadius: 24,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
      shadowColor: colors.shadow,
      shadowOpacity: colors.mode === 'light' ? 0.07 : 0,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: colors.mode === 'light' ? 2 : 0,
    },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 22 },
    card: { width: '48%', gap: 6 },
    cardTitle: { color: colors.text, fontWeight: '700', fontSize: 15, lineHeight: 20 },
    poster: {
      width: '100%',
      aspectRatio: 0.72,
      borderRadius: 22,
      overflow: 'hidden',
      justifyContent: 'center',
      padding: 12,
      backgroundColor: colors.secondary,
      borderWidth: 1,
      borderColor: colors.border,
    },
    wide: { aspectRatio: 1.65 },
    posterLabel: { color: colors.primary, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  });

const lightStyles = makeStyles(light);
const darkStyles = makeStyles(dark);
