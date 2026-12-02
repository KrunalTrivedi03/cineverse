import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/now/AppText';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { api, ApiError, assetUrl, useResource } from '@/now/api';
import GoogleWebButton from '@/now/GoogleWebButton';
import { ConfirmDialog } from '@/now/ConfirmDialog';
import { usePreferences } from '@/now/preferences';
import { Session, useSession } from '@/now/session';
import { AuthHeading, AuthScreen, OrDivider, OtpInput, PillButton, TextLink, UnderlineField } from '@/now/auth-ui';
import {
  Body,
  Button,
  Card,
  Copy,
  Field,
  Heading,
  ListGroup,
  ListRow,
  LoadState,
  useColors,
  useStyles,
} from '@/now/ui';

type Profile = { username: string; email: string; phone?: string; city?: string; avatar?: string };
type Mode = 'login' | 'register' | 'verify';

/** `asTab` = rendered as the Profile tab (no back button, leaves room for the floating tab bar). */
export default function AccountScreen({ asTab = false }: { asTab?: boolean }) {
  const colors = useColors();
  const { appearance } = usePreferences();
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const { token, restoring, update } = useSession();
  const profile = useResource<Profile>(token ? '/users/me' : null, token);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNoticeText] = useState('');
  const [noticeError, setNoticeError] = useState(false);
  const [editing, setEditing] = useState(false);
  const setNotice = (message: string) => { setNoticeError(false); setNoticeText(message); };
  const fail = (message: string) => { setNoticeError(true); setNoticeText(message); };

  const signedIn = token && profile.status !== 401;
  const configuredClient = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const googleConfig = useResource<{ clientId: string | null }>(configuredClient ? null : '/auth/mobile/google/config');
  const googleClient = configuredClient || googleConfig.data?.clientId || undefined;
  const googleIos = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const googleAvailable =
    !!googleClient &&
    (Platform.OS === 'android' || (Platform.OS === 'ios' && !!googleIos)) &&
    Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

  const appearanceLabel = appearance[0].toUpperCase() + appearance.slice(1);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setNotice('');
    try {
      await action();
    } catch (error) {
      if (error instanceof ApiError && error.requiresOtp) {
        setMode('verify');
        setNotice('Verify your email to continue. You can resend the code below.');
      } else fail((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    const address = email.trim();
    run(async () => {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: { username: username.trim(), email: address, password } });
        setMode('verify');
        setNotice('Enter the code sent to your email.');
      } else if (mode === 'verify') {
        await api('/auth/verify-otp', { method: 'POST', body: { email: address, otp: otp.trim() } });
        setMode('login');
        setOtp('');
        setNotice('Email verified. Sign in to continue.');
      } else {
        const options = { method: 'POST', body: { email: address, password } };
        const session = await api<Session>('/auth/mobile/login', options).catch((error) => {
          if (error instanceof ApiError && error.status === 404) return api<Session>('/auth/login', options);
          throw error;
        });
        await update(session);
        setPassword('');
        if (resume && router.canGoBack()) router.back();
      }
    });
  }

  function googleSignIn(link: boolean) {
    run(async () => {
      if (!googleAvailable) throw new Error(Constants.executionEnvironment === ExecutionEnvironment.StoreClient
        ? 'Google sign-in needs the installed NOW app. You can use email in Expo Go.'
        : 'Google sign-in is unavailable in this build. You can continue with email.');
      const { GoogleSignin, isSuccessResponse } = await import('@react-native-google-signin/google-signin');
      GoogleSignin.configure({ webClientId: googleClient, iosClientId: googleIos });
      if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const result = await GoogleSignin.signIn();
      if (!isSuccessResponse(result)) return;
      const idToken = result.data.idToken;
      if (!idToken) throw new Error('Google did not return an ID token.');
      if (link) {
        await api('/auth/mobile/google/link', { method: 'POST', token, body: { idToken } });
        setNotice('Google account linked.');
      } else {
        await update(await api<Session>('/auth/mobile/google', { method: 'POST', body: { idToken } }));
        if (resume && router.canGoBack()) router.back();
      }
    });
  }

  function signOut() {
    run(async () => {
      await update(null);
      router.replace('/location');
      if (googleAvailable) {
        const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
        await GoogleSignin.signOut().catch(() => {});
      }
    });
  }

  async function pickAvatar() {
    if (!token) return;
    setBusy(true);
    setNotice('');
    try {
      const choice = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (choice.canceled) return;
      const photo = choice.assets[0];
      const body = new FormData();
      body.append('avatar', {
        uri: photo.uri,
        type: photo.mimeType || 'image/jpeg',
        name: photo.fileName || 'avatar.jpg',
      } as unknown as Blob);
      await api('/users/me/avatar', { method: 'POST', token, body });
      profile.retry();
    } catch (error) {
      fail((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (restoring) return <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}><Body tabInset={asTab}><LoadState loading retry={() => {}} /></Body></SafeAreaView>;

  if (!signedIn) {
    const canDisable = busy || !email.trim() || (mode === 'verify' ? otp.trim().length < 4 : !password || (mode === 'register' && !username.trim()));
    const onBack = mode === 'verify'
      ? () => { setMode('login'); setNotice(''); }
      : mode === 'register'
        ? () => { setMode('login'); setNotice(''); }
        : !asTab && router.canGoBack() ? () => router.back() : undefined;

    return (
      <AuthScreen onBack={onBack}>
        <AuthHeading
          title={mode === 'register' ? 'Create account' : mode === 'verify' ? 'Enter the code' : 'Welcome back'}
          subtitle={mode === 'register'
            ? 'Book movies, events and Play courts in a few taps.'
            : mode === 'verify'
              ? <>We sent a verification code to <Text style={{ color: colors.text, fontWeight: '700' }}>{email.trim() || 'your email'}</Text>.</>
              : 'Sign in to see your tickets, wishlist and faster checkout.'}
        />

        {profile.status === 401 && <Text style={{ color: colors.warning, fontSize: 14 }}>Your session expired. Sign in again to continue.</Text>}

        <View style={{ gap: 14 }}>
          {mode === 'register' && (
            <UnderlineField label="Full name" value={username} onChangeText={setUsername} autoCapitalize="words" autoComplete="name" />
          )}
          {mode === 'verify' ? (
            <View style={{ gap: 18, marginTop: 4 }}>
              <OtpInput value={otp} onChange={setOtp} invalid={noticeError} />
              <TextLink disabled={busy || !email.trim()} onPress={() => run(async () => {
                await api('/auth/resend-otp', { method: 'POST', body: { email: email.trim() } });
                setNotice('A new code was sent.');
              })}>Resend code</TextLink>
            </View>
          ) : (
            <>
              <UnderlineField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
              <UnderlineField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
            </>
          )}
        </View>

        <ConfirmDialog visible={confirmingSignOut} title="Sign out?" message="You’ll need to log in again to book tickets or see your wishlist." confirmLabel="Sign out"
        onCancel={() => setConfirmingSignOut(false)} onConfirm={() => { setConfirmingSignOut(false); signOut(); }} />
      {!!notice && (
          <Text accessibilityLiveRegion="polite" style={{ color: noticeError ? colors.error : colors.muted, fontSize: 14, lineHeight: 20, marginTop: -8 }}>
            {notice}
          </Text>
        )}

        <View style={{ gap: 14 }}>
          <PillButton
            label={mode === 'register' ? 'Continue' : mode === 'verify' ? 'Verify email' : 'Sign in'}
            loading={busy}
            disabled={canDisable}
            onPress={submit}
          />

          {mode !== 'verify' && (
            <>
              <OrDivider />
              {Platform.OS === 'web' && googleClient ? <GoogleWebButton clientId={googleClient}
                onError={fail} onCredential={(idToken) => run(async () => {
                  await update(await api<Session>('/auth/mobile/google', { method: 'POST', body: { idToken } }));
                  if (resume && router.canGoBack()) router.back();
                })} /> : <>
                <PillButton variant="outline" icon="logo-google" label="Continue with Google" disabled={busy || !googleAvailable} onPress={() => googleSignIn(false)} />
                {!googleAvailable && <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>{googleConfig.loading ? 'Checking Google sign-in availability…'
                  : Constants.executionEnvironment === ExecutionEnvironment.StoreClient ? 'Google sign-in needs the installed NOW app. Email works in Expo Go.'
                  : 'Google sign-in is unavailable for this build.'}</Text>}
              </>}
            </>
          )}
        </View>

        {mode !== 'verify' && (
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: colors.muted, fontSize: 14 }}>{mode === 'login' ? 'New here?' : 'Already have an account?'}</Text>
            <TextLink disabled={busy} onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setNotice(''); }}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </TextLink>
          </View>
        )}
      </AuthScreen>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
    <Body tabInset={asTab}>
      {!asTab && (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} hitSlop={8} style={{ width: 44, height: 44, marginLeft: -10, marginBottom: -12, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
      )}
      {signedIn ? (
        <>
          {/* Screenshot 12: Centered blurred hero with avatar + camera badge + username */}
          <View style={[local.heroBanner, { backgroundColor: colors.glowTop, borderColor: colors.border }]}>
            {profile.data?.avatar && (
              <Image
                source={{ uri: assetUrl(profile.data.avatar) }}
                blurRadius={26}
                contentFit="cover"
                style={[StyleSheet.absoluteFill, { opacity: 0.35 }]}
              />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit profile"
              onPress={() => setEditing(!editing)}
              style={[local.editBtn, { backgroundColor: colors.elevated, borderColor: colors.border }]}
            >
              <Ionicons name="create-outline" size={20} color={colors.primary} />
            </Pressable>

            <View style={local.avatarWrap}>
              <View style={[local.avatarCircle, { backgroundColor: colors.panel, borderColor: colors.border }]}>
                {profile.data?.avatar ? (
                  <Image source={{ uri: assetUrl(profile.data.avatar) }} accessibilityLabel="Profile photo" contentFit="cover" cachePolicy="memory-disk" style={local.avatarImg} />
                ) : (
                  <Text style={{ color: colors.primary, fontSize: 38, fontWeight: '800' }}>
                    {profile.data?.username?.[0]?.toUpperCase() || 'N'}
                  </Text>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change photo"
                disabled={busy}
                onPress={() => void pickAvatar()}
                style={[local.cameraBadge, { backgroundColor: '#FFFFFF', borderColor: colors.border }]}
              >
                <Ionicons name="camera-outline" size={20} color={'#18263A'} />
              </Pressable>
            </View>

            <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>
              {profile.data?.username || 'Your account'}
            </Text>
            {!!profile.data?.email && (
              <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>{profile.data.email}</Text>
            )}
          </View>

          <LoadState {...profile} />

          {editing && !!profile.data && (
            <ProfileEditor key={profile.data.email} profile={profile.data} token={token} onProfileChange={profile.retry} />
          )}

          {/* Screenshot 8 & 15: Grouped rows */}
          <ListGroup title="Activity">
            <ListRow icon="ticket-outline" title="Bookings" subtitle="Upcoming, past and cancelled tickets" onPress={() => router.push('/history')} />
            <ListRow icon="bookmark-outline" title="Wishlist" subtitle="Movies you’ve saved to watch" onPress={() => router.push('/watchlist')} />
            <ListRow icon="pricetag-outline" title="Offers" subtitle="Coupons and deals on bookings" onPress={() => router.push({ pathname: '/explore', params: { kind: 'offers' } })} />
            <ListRow icon="notifications-outline" title="Notifications" subtitle="2-hour pre-show reminders" onPress={() => router.push('/notifications')} last />
          </ListGroup>

          <ListGroup title="Manage">
            <ListRow
              icon="create-outline"
              title={editing ? 'Hide account settings' : 'Account settings'}
              subtitle="Update name, phone, city & password"
              onPress={() => setEditing(!editing)}
            />
            <ListRow
              icon="contrast-outline"
              title="Appearance"
              trailing={appearanceLabel}
              onPress={() => router.push('/appearance')}
            />
            <ListRow icon="location-outline" title="City & location" onPress={() => router.push('/location')} last={!googleAvailable} />
            {googleAvailable && !!profile.data && (
              <ListRow icon="logo-google" title="Link Google account" onPress={() => googleSignIn(true)} last />
            )}
          </ListGroup>

          <ListGroup title="Support">
            <ListRow icon="mail-outline" title="Share feedback" onPress={() => router.push('/contact')} />
            <ListRow icon="information-circle-outline" title="About NOW" onPress={() => router.push('/about')} last />
          </ListGroup>

          <ListGroup>
            <ListRow icon="log-out-outline" title="Sign out" destructive onPress={() => setConfirmingSignOut(true)} last />
          </ListGroup>
        </>
      ) : null}

      {!!notice && (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      )}
    </Body>
    </SafeAreaView>
  );
}

function ProfileEditor({
  profile,
  token,
  onProfileChange,
}: {
  profile: Profile;
  token: string;
  onProfileChange: () => void;
}) {
  const styles = useStyles();
  const { update } = useSession();
  const [form, setForm] = useState({ username: profile.username, phone: profile.phone || '', city: profile.city || '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function save(path: string, body: object) {
    setBusy(true);
    try {
      const response = await api<{ message?: string }>(path, { method: 'PUT', token, body });
      if (path.endsWith('/password')) await update(null);
      else setNotice(response.message || 'Profile saved.');
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto() {
    setBusy(true);
    setNotice('');
    try {
      await api('/users/me/avatar', { method: 'DELETE', token });
      onProfileChange();
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={styles.row}>
        <Heading size="md">Edit profile</Heading>
        {!!profile.avatar && (
          <Button size="sm" disabled={busy} onPress={removePhoto}>
            Remove photo
          </Button>
        )}
      </View>
      <Field label="Username" value={form.username} onChangeText={(username) => setForm({ ...form, username })} />
      <Field label="Phone" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} keyboardType="phone-pad" />
      <Field label="City" value={form.city} onChangeText={(city) => setForm({ ...form, city })} />
      <Button active disabled={busy || !form.username.trim()} onPress={() => save('/users/me', form)}>
        Save profile
      </Button>

      <Heading size="md">Change password</Heading>
      <Field
        label="Current password"
        value={password.currentPassword}
        onChangeText={(currentPassword) => setPassword({ ...password, currentPassword })}
        secureTextEntry
      />
      <Field
        label="New password"
        value={password.newPassword}
        onChangeText={(newPassword) => setPassword({ ...password, newPassword })}
        secureTextEntry
      />
      <Button
        disabled={busy || !password.currentPassword || !password.newPassword}
        onPress={() => save('/users/me/password', password)}
      >
        Update password
      </Button>
      {!!notice && <Copy>{notice}</Copy>}
    </Card>
  );
}

const local = StyleSheet.create({
  heroBanner: {
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 26,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  editBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: { position: 'relative', marginBottom: 4 },
  avatarCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 104, height: 104, borderRadius: 52 },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
