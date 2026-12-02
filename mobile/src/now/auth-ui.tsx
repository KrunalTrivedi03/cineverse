import Ionicons from '@expo/vector-icons/Ionicons';
import { PropsWithChildren, ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, TextInput } from '@/now/AppText';
import { useColors } from '@/now/ui';

/**
 * Building blocks for the sign-in / register / verify screens.
 * Deliberately brand-free and box-free: big headings, underline fields with floating labels, pill buttons,
 * on a soft glow. Everything reads from the palette, so it follows light / dark.
 */

export function AuthScreen({ onBack, children }: PropsWithChildren<{ onBack?: () => void }>) {
  const colors = useColors();
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View pointerEvents="none" style={[styles.glow, { backgroundColor: colors.glowTop }]} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          <View style={styles.column}>
            {onBack ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={8} style={styles.back}>
                <Ionicons name="arrow-back" size={24} color={colors.text} />
              </Pressable>
            ) : (
              <View style={styles.back} />
            )}
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ gap: 10, marginTop: 6 }}>
      <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -1.2 }}>
        {title}
      </Text>
      {!!subtitle && <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22 }}>{subtitle}</Text>}
    </View>
  );
}

/** Underline field with a floating label. */
export function UnderlineField({
  label,
  value,
  onChangeText,
  secureTextEntry,
  ...rest
}: TextInputProps & { label: string; value: string; onChangeText: (text: string) => void }) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const lifted = focused || value.length > 0;
  const [lift] = useState(() => new Animated.Value(lifted ? 1 : 0));
  const [line] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(lift, { toValue: lifted ? 1 : 0, duration: 170, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [lifted, lift]);
  useEffect(() => {
    Animated.timing(line, { toValue: focused ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [focused, line]);

  return (
    <View style={{ height: 64, justifyContent: 'flex-end' }}>
      <Animated.Text
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 24,
          color: focused ? colors.primary : colors.muted,
          fontSize: 16,
          transformOrigin: 'left center',
          transform: [
            { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -22] }) },
            { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] }) },
          ],
        }}
      >
        {label}
      </Animated.Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput
          {...rest}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && hidden}
          accessibilityLabel={label}
          onFocus={(event) => { setFocused(true); rest.onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); rest.onBlur?.(event); }}
          selectionColor={colors.primary}
          style={{ flex: 1, color: colors.text, fontSize: 17, paddingTop: 22, paddingBottom: 10, paddingHorizontal: 0 }}
        />
        {!!secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            style={{ paddingLeft: 12, paddingBottom: 6 }}
          >
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        )}
      </View>
      <View style={{ height: 2, backgroundColor: colors.border }}>
        <Animated.View
          style={{ height: 2, backgroundColor: colors.primary, transformOrigin: 'left center', transform: [{ scaleX: line }] }}
        />
      </View>
    </View>
  );
}

/** Six underline digit cells backed by one hidden input (so SMS autofill and paste just work). */
export function OtpInput({ value, onChange, length = 6, invalid }: { value: string; onChange: (text: string) => void; length?: number; invalid?: boolean }) {
  const colors = useColors();
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <Pressable accessibilityLabel="Verification code" onPress={() => input.current?.focus()} style={{ flexDirection: 'row', gap: 10 }}>
      {Array.from({ length }, (_, index) => {
        const digit = value[index];
        const isActive = focused && index === active;
        return (
          <View
            key={index}
            style={{
              flex: 1,
              height: 60,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 14,
              borderBottomWidth: 3,
              backgroundColor: isActive ? colors.secondary : colors.panel,
              borderBottomColor: invalid ? colors.error : digit || isActive ? colors.primary : colors.border,
            }}
          >
            <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>{digit ?? ''}</Text>
          </View>
        );
      })}
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        caretHidden
        style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.02, color: "transparent" }}
      />
    </Pressable>
  );
}

export function PillButton({
  label,
  onPress,
  disabled,
  loading,
  icon,
  variant = 'solid',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'solid' | 'outline';
}) {
  const colors = useColors();
  const solid = variant === 'solid';
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        solid
          ? { backgroundColor: colors.accent, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 }
          : { borderWidth: 1.5, borderColor: colors.border, opacity: disabled ? 0.5 : pressed ? 0.7 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={solid ? colors.onPrimary : colors.primary} />
      ) : (
        <>
          {!!icon && <Ionicons name={icon} size={19} color={solid ? colors.onPrimary : colors.text} />}
          <Text style={{ color: solid ? colors.onPrimary : colors.text, fontSize: 16, fontWeight: '700' }}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function TextLink({ children, onPress, disabled }: PropsWithChildren<{ onPress: () => void; disabled?: boolean }>) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text style={{ color: disabled ? colors.muted : colors.primary, fontSize: 14, fontWeight: '700' }}>{children}</Text>
    </Pressable>
  );
}

export function OrDivider() {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.border }} />
      <Text style={{ color: colors.muted, fontSize: 13 }}>or</Text>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.border }} />
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: -220, right: -160, width: 460, height: 460, borderRadius: 230, opacity: 0.9 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32 },
  column: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 28 },
  back: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 56, borderRadius: 999, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
});
