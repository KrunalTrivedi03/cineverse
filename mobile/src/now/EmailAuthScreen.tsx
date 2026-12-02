import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from './api';
import { checkEmail, forgotPassword, login, register, resendOtp, resetPassword, validEmail, verifyOtp } from './auth';
import { AuthHero } from './AuthHero';
import { Text } from './AppText';
import type { Session } from './session';

type Stage = 'email' | 'login' | 'register' | 'verify' | 'reset';
const labels = { email: 'Continue', login: 'Log in', register: 'Create account', verify: 'Verify code', reset: 'Reset password' };
const terms = process.env.EXPO_PUBLIC_TERMS_URL;
const privacy = process.env.EXPO_PUBLIC_PRIVACY_URL;

function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor="#9997A3" {...props} style={[styles.input, props.style]} />;
}

export function EmailAuthScreen({ onSession, onSkip, children }: {
  onSession: (session: Session) => Promise<void>;
  onSkip: () => void;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const otpInput = useRef<ComponentRef<typeof TextInput>>(null);
  const pending = useRef(false);
  const [stage, setStage] = useState<Stage>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const address = email.trim().toLowerCase();
  const codeStage = stage === 'verify' || stage === 'reset';
  const picksPassword = stage === 'register' || stage === 'reset';

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  function startTimer() {
    setSeconds(30);
    setDeadline(Date.now() + 30_000);
  }

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong. Try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function restart(value: string) {
    setEmail(value);
    setStage('email');
    setPassword('');
    setConfirmation('');
    setName('');
    setOtp('');
    setVisible(false);
    setError('');
    setInfo('');
    setDeadline(0);
    setSeconds(0);
  }

  function verify(code: string) {
    void run(async () => onSession(await verifyOtp(address, code)));
  }

  function submit() {
    if (stage === 'verify') {
      verify(otp);
      return;
    }
    void run(async () => {
      if (stage === 'email') {
        setStage((await checkEmail(address)).exists ? 'login' : 'register');
      } else if (stage === 'login') {
        try {
          await onSession(await login(address, password));
        } catch (failure) {
          if (!(failure instanceof ApiError && failure.requiresOtp)) throw failure;
          setStage('verify');
          setOtp('');
          setError('Verify your email to continue. You can request a new code below.');
        }
      } else if (stage === 'register') {
        const result = await register(address, password, name.trim());
        setStage('verify');
        setOtp('');
        if (result.delivered) startTimer();
        else setError(result.message);
      } else {
        const result = await resetPassword(address, otp, password);
        setStage('login');
        setPassword('');
        setConfirmation('');
        setOtp('');
        setInfo(result.message || 'Password updated. Log in with your new password.');
      }
    });
  }

  const disabled = busy || !validEmail(email) || (codeStage && otp.length !== 6)
    || (stage === 'login' && !password) || (picksPassword && (password.length < 8 || password !== confirmation));

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar style="light" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12 }}>
        <View style={styles.top}>
          <Pressable accessibilityRole="button" disabled={busy} onPress={onSkip} style={styles.skip}><Text style={styles.secondary}>Skip</Text></Pressable>
          <Image source={require('../../assets/images/now-logo.png')} accessibilityLabel="NOW" contentFit="contain" style={styles.logo} />
          {!codeStage && <AuthHero />}
        </View>
        <Animated.View layout={LinearTransition.duration(230)} style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <Text accessibilityRole="header" style={styles.heading}>{stage === 'verify' ? 'Verify your email' : stage === 'reset' ? 'Reset your password' : 'For all your going out plans'}</Text>
          {codeStage ? <>
            <Text style={styles.centerText}>Enter the six-digit code sent to {address}.</Text>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => restart(email)}>
              <Text style={styles.link}>Change email</Text>
            </Pressable>
            <View style={styles.codeRow}>
              {Array.from({ length: 6 }, (_, index) => <View key={index} accessible={false} style={[styles.box, index === otp.length && styles.activeBox]}>
                <Text style={styles.digit}>{otp[index]}</Text>
              </View>)}
              <TextInput
                ref={otpInput}
                accessibilityLabel="Six-digit email code"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                keyboardType="number-pad"
                value={otp}
                maxLength={6}
                editable={!busy}
                onChangeText={(value) => {
                  const code = value.replace(/\D/g, '').slice(0, 6);
                  setOtp(code);
                  setError('');
                  if (stage === 'verify' && code.length === 6) verify(code);
                }}
                style={styles.codeInput}
              />
            </View>
            <Pressable accessibilityRole="button" disabled={busy || seconds > 0} onPress={() => void run(async () => {
              await (stage === 'reset' ? forgotPassword(address) : resendOtp(address));
              setOtp('');
              startTimer();
              otpInput.current?.focus();
            })}>
              <Text style={seconds > 0 ? styles.secondary : styles.link}>{seconds ? 'Resend in ' + seconds + 's' : 'Resend code'}</Text>
            </Pressable>
          </> : <>
            <View style={styles.divider}><View style={styles.line} /><Text style={styles.eyebrow}>LOG IN OR SIGN UP</Text><View style={styles.line} /></View>
            <Input accessibilityLabel="Email address" placeholder="Email address" value={email} onChangeText={restart}
              keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false} editable={!busy} />
          </>}

          {(stage === 'login' || picksPassword) && <Animated.View key={stage} entering={FadeInDown.duration(240)} style={styles.fields}>
            {stage === 'register' && <Input accessibilityLabel="Name (optional)" placeholder="Name (optional)" value={name} onChangeText={setName} autoComplete="name" editable={!busy} maxLength={80} />}
            <View style={styles.passwordRow}>
              <Input accessibilityLabel="Password" placeholder={stage === 'reset' ? 'New password' : 'Password'} value={password} onChangeText={setPassword}
                secureTextEntry={!visible} autoCapitalize="none" editable={!busy} autoComplete={picksPassword ? 'new-password' : 'current-password'} style={styles.password} />
              <Pressable accessibilityRole="button" onPress={() => setVisible(!visible)} style={styles.eye}><Text style={styles.link}>{visible ? 'Hide' : 'Show'}</Text></Pressable>
            </View>
            {stage === 'login' && <Pressable accessibilityRole="button" disabled={busy} onPress={() => void run(async () => {
              await forgotPassword(address);
              setStage('reset');
              setPassword('');
              setOtp('');
              startTimer();
            })}><Text style={styles.link}>Forgot password?</Text></Pressable>}
            {picksPassword && <>
              <Input accessibilityLabel="Confirm password" placeholder="Confirm password" value={confirmation} onChangeText={setConfirmation}
                secureTextEntry={!visible} autoCapitalize="none" editable={!busy} autoComplete="new-password" />
              {password.length > 0 && password.length < 8 && <Text style={styles.secondary}>Use at least 8 characters.</Text>}
              {!!confirmation && password !== confirmation && <Text style={styles.error}>Passwords do not match.</Text>}
            </>}
          </Animated.View>}

          {!!info && <Text accessibilityLiveRegion="polite" style={styles.info}>{info}</Text>}
          {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy }} disabled={disabled} onPress={submit} style={[styles.button, disabled && styles.disabled]}>
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={[styles.buttonText, disabled && styles.secondary]}>{labels[stage]}</Text>}
          </Pressable>
          {!codeStage && <>
            {children}
            <Text style={styles.centerText}>By continuing, you agree to our{'\n'}
              <Text style={styles.legal} onPress={terms ? () => void Linking.openURL(terms).catch(() => setError('Could not open Terms of Service.')) : undefined}>Terms of Service</Text>
              {'  ·  '}
              <Text style={styles.legal} onPress={privacy ? () => void Linking.openURL(privacy).catch(() => setError('Could not open Privacy Policy.')) : undefined}>Privacy Policy</Text>
            </Text>
          </>}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#19142D' },
  top: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: 18 },
  skip: { alignSelf: 'flex-end', backgroundColor: '#27233A', borderRadius: 22, paddingHorizontal: 17, paddingVertical: 9 },
  logo: { width: 98, height: 43, alignSelf: 'center', marginBottom: 7 },
  sheet: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: '#151419', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingTop: 25, gap: 15 },
  heading: { color: '#FAF9FF', fontSize: 26, fontWeight: '800', textAlign: 'center', alignSelf: 'center', maxWidth: 275, lineHeight: 32 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 },
  line: { height: StyleSheet.hairlineWidth, flex: 1, backgroundColor: '#524E60' },
  eyebrow: { color: '#AAA6B8', fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  input: { minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: '#44414F', backgroundColor: '#101014', color: '#FFF', paddingHorizontal: 15, fontSize: 15 },
  fields: { gap: 11 },
  passwordRow: { justifyContent: 'center' },
  password: { paddingRight: 76 },
  eye: { position: 'absolute', right: 5, padding: 10 },
  link: { color: '#CBB0FF', fontWeight: '700', fontSize: 13 },
  button: { minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 28, backgroundColor: '#8643E7' },
  disabled: { backgroundColor: '#36343D' },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  secondary: { color: '#B7B4C3' },
  centerText: { color: '#B7B4C3', fontSize: 12, lineHeight: 19, textAlign: 'center' },
  legal: { color: '#E2DDEB', textDecorationLine: 'underline' },
  error: { color: '#FFA5B4', fontSize: 13 },
  info: { color: '#8FE0B5', fontSize: 13, textAlign: 'center' },
  codeRow: { flexDirection: 'row', gap: 6 },
  box: { flex: 1, height: 48, borderRadius: 11, borderWidth: 1, borderColor: '#51495E', alignItems: 'center', justifyContent: 'center' },
  activeBox: { borderColor: '#CBB0FF' },
  digit: { color: '#FFF', fontSize: 21, fontWeight: '800' },
  codeInput: { ...StyleSheet.absoluteFill, opacity: 0 },
});
