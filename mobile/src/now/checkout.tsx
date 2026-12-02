import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import type { Receipt } from 'react-native-razorpay';
import { api, useResource } from './api';
import { useSession } from './session';
import { Badge, Button, Card, Copy, Field, Heading, ListGroup, ListRow, LoadState, StatusHero, useColors, useStyles } from './ui';

export type BookingDraft = {
  kind: 'movies' | 'events' | 'play';
  itemId?: string;
  label: string;
  subtotal: number;
  selection: {
    showId?: string;
    scheduleId?: string;
    slotId?: string;
    seatIds?: string[];
    ticketTypeName?: string;
    quantity?: number;
    slotIds?: string[];
  };
};
type Order = {
  orderId: string;
  bookingId: string;
  bookingRef: string;
  keyId: string;
  currency: string;
  amount: number;
  convenienceFee: number;
  discountAmount?: number;
  expiresAt?: string;
};
type Verified = { bookingRef: string; booking: { status: string } };
const routes = { movies: '/payment', events: '/event-payment', play: '/play-payment' };

export function Checkout({ draft, onBack }: { draft: BookingDraft; onBack: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  const { token, managed } = useSession();
  const profile = useResource<{ id: string; username: string; email: string; phone?: string }>(token ? '/users/me' : null, token);
  const [offersOpen, setOffersOpen] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [offer, setOffer] = useState<{ id: string; title: string; discount: number }>();
  const [order, setOrder] = useState<Order>();
  const [lockExpiry, setLockExpiry] = useState<string>();
  const [clock, setClock] = useState(() => Date.now());
  const [paymentFailed, setPaymentFailed] = useState(false);
  const expiry =
    lockExpiry && order?.expiresAt && Date.parse(order.expiresAt) < Date.parse(lockExpiry)
      ? order.expiresAt
      : lockExpiry || order?.expiresAt;
  const remaining = expiry ? Math.max(0, Math.ceil((Date.parse(expiry) - clock) / 1000)) : undefined;

  useEffect(() => {
    if (!expiry) return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiry]);

  const [receipt, setReceipt] = useState<Receipt>();
  const [confirmation, setConfirmation] = useState<Verified>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [orderAttemptFailed, setOrderAttemptFailed] = useState(false);

  const suggestion = useResource<{ bestOffer?: { _id: string; title: string } }>(
    draft.kind !== 'play' && draft.itemId && !order && !offer
      ? '/offers/applicable?type=' + draft.kind + '&id=' + encodeURIComponent(draft.itemId) + '&price=' + draft.subtotal
      : null,
  );
  const action = useRef(false);
  const nativeCheckout = Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
  const route = routes[draft.kind];

  async function run(task: () => Promise<void>) {
    if (action.current) return;
    action.current = true;
    setNotice('');
    setBusy(true);
    try {
      await task();
    } catch (error) {
      const detail = error as { message?: string; description?: string };
      setNotice(detail.description || detail.message || 'Checkout was interrupted. Check your booking history before trying again.');
    } finally {
      action.current = false;
      setBusy(false);
    }
  }

  async function applyCoupon(offerId?: string) {
    const data = await api<{ offer: { _id: string; title: string }; discountAmount: number }>('/offers/validate', {
      method: 'POST',
      body: { code: offerId ? undefined : coupon.trim(), offerId, type: draft.kind, id: draft.itemId, amount: draft.subtotal },
    });
    setOffer({ id: data.offer._id, title: data.offer.title, discount: data.discountAmount });
    setOffersOpen(false);
  }

  async function createOrder() {
    if (!profile.data || !token) return;
    if (!orderAttemptFailed && draft.kind === 'play') {
      const lock = await api<{ expiresAt: string }>('/play-slots/lock', { method: 'POST', token, body: draft.selection });
      setLockExpiry(lock.expiresAt);
    } else if (!orderAttemptFailed && draft.selection.seatIds?.length) {
      const lockPath = draft.kind === 'movies' ? '/seats/lock' : '/event-seats/lock';
      const lock = await api<{ expiresAt: string }>(lockPath, {
        method: 'POST',
        token,
        body: { ...draft.selection, userId: profile.data.id },
      });
      setLockExpiry(lock.expiresAt);
    }
    try {
      const created = await api<Order>(route + '/create-order', {
        method: 'POST',
        token,
        body: { ...draft.selection, offerId: offer?.id },
      });
      setOrder(created);
      setOrderAttemptFailed(false);
    } catch (error) {
      setNotice((error as Error).message + ' Check your booking history if the order is still processing.');
      setOrderAttemptFailed(true);
    }
  }

  async function verify(activeOrder: Order, result: Receipt) {
    if (result.razorpay_order_id !== activeOrder.orderId) throw new Error('The payment returned for a different order.');
    const verified = await api<Verified>(route + '/verify', {
      method: 'POST',
      token,
      body: { ...result, bookingId: activeOrder.bookingId },
    });
    if (verified.booking.status !== 'confirmed') throw new Error('Booking confirmation is pending.');
    setConfirmation(verified);
  }

  async function pay() {
    if (!order || !profile.data) return;
    if (receipt) return verify(order, receipt);
    if (expiry && Date.parse(expiry) <= Date.now()) {
      throw new Error('The reservation expired. Check booking history before starting a new booking.');
    }
    const Razorpay = (await import('react-native-razorpay')).default;
    const { username, email, phone } = profile.data;
    setPaymentFailed(false);
    const result = await Razorpay.open({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: 'NOW',
      description: draft.label,
      prefill: { name: username, email, contact: phone || undefined },
      theme: { color: colors.primary },
    }).catch((error: unknown) => {
      setPaymentFailed(true);
      throw error;
    });
    setReceipt(result);
    await verify(order, result);
  }

  /* Screenshot 10: Booking Confirmed */
  if (confirmation) {
    return (
      <View style={styles.group}>
        <StatusHero tone="success" title="Booking confirmed" />

        {order && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/ticket', params: { kind: draft.kind, id: order.bookingId } })}
          >
            <Card style={local.compactTicket}>
              <View style={[local.qrThumb, { borderColor: colors.primary }]}>
                <Text style={{ color: '#111111', fontSize: 11, fontWeight: '900' }}>QR</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>
                  {confirmation.bookingRef}
                </Text>
                <Text numberOfLines={2} style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>
                  {draft.label}
                </Text>
              </View>
              <Text style={{ color: colors.muted, fontSize: 18, fontWeight: '700' }}>⤢</Text>
            </Card>
          </Pressable>
        )}

        <View style={{ gap: 8 }}>
          <Heading size="md">Order details</Heading>
          {!!order && (
            <Pressable
              onPress={() => void Share.share({ message: `Order ID: ${order.orderId} · Ref: ${confirmation.bookingRef}` }).catch(() => {})}
            >
              <Copy>Order ID: {order.orderId}  ⧉</Copy>
            </Pressable>
          )}
          {!!order && (
            <ListGroup>
              <ListRow
                icon="receipt-outline"
                title={`Total bill ₹${(order.amount / 100).toFixed(2)}`}
                subtitle="Incl. taxes & fees"
                onPress={() => router.push({ pathname: '/ticket', params: { kind: draft.kind, id: order.bookingId } })}
                last
              />
            </ListGroup>
          )}
        </View>

        <ListGroup title="Need help with booking">
          <ListRow
            icon="chatbubble-outline"
            title="Chat with support"
            subtitle="Questions about your pass or refund"
            onPress={() => router.push('/contact')}
            last
          />
        </ListGroup>

        <Button active onPress={() => router.replace({ pathname: '/history', params: { tab: draft.kind } })}>
          View all tickets
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.group}>
      {/* Screenshot 3: Payment Failed */}
      {paymentFailed ? (
        <StatusHero
          tone="error"
          title="Payment failed"
          subtitle="Any amount deducted will be refunded immediately and credited within 5–7 working days"
        >
          {nativeCheckout && managed && (
            <Pressable
              disabled={busy || !profile.data || (remaining === 0 && !receipt)}
              onPress={() => run(order ? pay : createOrder)}
              style={[local.pillRetryBtn, { backgroundColor: colors.text, opacity: busy ? 0.55 : 1 }]}
            >
              <Text style={{ color: colors.bg, fontSize: 15, fontWeight: '800' }}>
                {busy ? 'Please wait…' : 'Retry booking'}
              </Text>
            </Pressable>
          )}
        </StatusHero>
      ) : (
        <Heading size="xl">{receipt ? 'Confirming payment' : 'Review booking'}</Heading>
      )}

      {remaining != null && !receipt && (
        <Badge
          tone={remaining > 0 ? 'warning' : 'error'}
          label={
            remaining > 0
              ? `Reservation expires in ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
              : 'Reservation expired'
          }
        />
      )}

      <Card>
        <Heading size="md">Booking summary</Heading>
        <Copy>{draft.label}</Copy>
        <View style={[local.divider, { borderColor: colors.border }]} />
        <View style={local.rowBetween}>
          <Copy>Subtotal</Copy>
          <Text style={{ color: colors.text, fontWeight: '700' }}>₹{draft.subtotal.toFixed(2)}</Text>
        </View>
        {!!order && (
          <>
            <View style={local.rowBetween}>
              <Copy>Convenience fee</Copy>
              <Text style={{ color: colors.text, fontWeight: '700' }}>₹{order.convenienceFee.toFixed(2)}</Text>
            </View>
            {!!order.discountAmount && (
              <View style={local.rowBetween}>
                <Copy>Offer discount</Copy>
                <Text style={{ color: colors.success, fontWeight: '700' }}>−₹{order.discountAmount.toFixed(2)}</Text>
              </View>
            )}
            <View style={[local.divider, { borderColor: colors.border }]} />
            <View style={local.rowBetween}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>Total</Text>
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 20 }}>₹{(order.amount / 100).toFixed(2)}</Text>
            </View>
            <Copy>Booking reference: {order.bookingRef}</Copy>
          </>
        )}
      </Card>

      {!token || profile.status === 401 ? (
        <Card>
          <Copy>Sign in to lock your selection and complete payment.</Copy>
          <Button active onPress={() => router.push({ pathname: '/account', params: { resume: 'booking' } })}>
            Sign in to continue
          </Button>
        </Card>
      ) : (
        <>
          <LoadState {...profile} />
          {profile.data && (
            <Card>
              <Heading size="md">Contact details</Heading>
              <Copy>{[profile.data.username, profile.data.email, profile.data.phone].filter(Boolean).join(' · ')}</Copy>
            </Card>
          )}

          {nativeCheckout && managed && draft.kind !== 'play' && !order && !orderAttemptFailed && (
            <Card>
              {offer ? (
                <View style={local.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.success, fontWeight: '800', fontSize: 14 }}>{offer.title}</Text>
                    <Copy>Saved ₹{offer.discount}</Copy>
                  </View>
                  <Button size="sm" disabled={busy} onPress={() => setOffer(undefined)}>
                    Remove
                  </Button>
                </View>
              ) : (
                <Button disabled={busy} onPress={() => setOffersOpen(true)}>
                  %  Apply offers & coupons
                </Button>
              )}

              <Modal visible={offersOpen} transparent animationType="slide" onRequestClose={() => setOffersOpen(false)}>
                <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim }}>
                  <View style={[styles.feedback, { paddingBottom: 38, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }]}>
                    <Heading size="md">Offers & coupons</Heading>
                    <LoadState {...suggestion} />
                    {suggestion.data?.bestOffer && (
                      <Button active disabled={busy} onPress={() => run(() => applyCoupon(suggestion.data?.bestOffer?._id))}>
                        Apply: {suggestion.data.bestOffer.title}
                      </Button>
                    )}
                    <Field label="Coupon code" value={coupon} onChangeText={setCoupon} autoCapitalize="characters" editable={!busy} />
                    <Button active disabled={busy || !coupon.trim() || !draft.itemId} onPress={() => run(applyCoupon)}>
                      Apply coupon
                    </Button>
                    {!!notice && <Copy>{notice}</Copy>}
                    <Button onPress={() => { setOffersOpen(false); setNotice(''); }}>Close</Button>
                  </View>
                </View>
              </Modal>
            </Card>
          )}

          {!nativeCheckout && (
            <Card>
              <Copy>Install the NOW development build to use native Razorpay checkout.</Copy>
            </Card>
          )}
          {nativeCheckout && !managed && (
            <Card>
              <Copy>Sign out and sign in on the updated NOW backend to enable checkout.</Copy>
            </Card>
          )}

          {nativeCheckout && managed && !paymentFailed && (
            <Button
              active
              disabled={busy || !profile.data || (remaining === 0 && !receipt)}
              onPress={() => run(order ? pay : createOrder)}
            >
              {busy
                ? 'Please wait…'
                : receipt
                  ? 'Check payment status'
                  : order
                    ? 'Pay with Razorpay'
                    : orderAttemptFailed
                      ? 'Retry order'
                      : 'Proceed to pay'}
            </Button>
          )}
        </>
      )}

      {!!notice && (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      )}
      {(orderAttemptFailed || receipt) && <Button onPress={() => router.push('/history')}>Check booking history</Button>}
      {(!order && !orderAttemptFailed || (remaining === 0 && !receipt)) && (
        <Button disabled={busy} onPress={onBack}>
          Edit selection
        </Button>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  divider: { borderTopWidth: 1, marginVertical: 4 },
  compactTicket: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qrThumb: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillRetryBtn: {
    marginTop: 6,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 999,
  },
});
