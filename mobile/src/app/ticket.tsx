import { router, useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Text } from '@/now/AppText';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useResource } from '@/now/api';
import { useSession } from '@/now/session';
import { Body, Button, Card, Copy, Heading, LoadState, QRFrame, useColors } from '@/now/ui';

type Ticket = {
  bookingRef: string;
  qr: string;
  title: string;
  venue?: string;
  date?: string;
  time?: string;
  seats?: string[];
  ticketType?: string;
  quantity?: number;
  total?: number;
  certificate?: string;
};

const safeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export default function TicketScreen() {
  const colors = useColors();
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  const { token } = useSession();
  const ticket = useResource<Ticket>(
    token && kind && id ? '/tickets/' + encodeURIComponent(kind) + '/' + encodeURIComponent(id) : null,
    token,
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const details = ticket.data
    ? [
        ticket.data.venue,
        ticket.data.date && new Date(ticket.data.date).toLocaleDateString(),
        ticket.data.time,
        ticket.data.seats?.join(', '),
        ticket.data.ticketType && [ticket.data.ticketType, ticket.data.quantity].filter(Boolean).join(' × '),
        ticket.data.total != null && 'Total ₹' + ticket.data.total.toFixed(2),
      ].filter((item): item is string => Boolean(item))
    : [];

  async function share() {
    if (!ticket.data) return;
    setBusy(true);
    setNotice('');
    try {
      const { title, bookingRef, qr } = ticket.data;
      if (!(await Sharing.isAvailableAsync())) throw new Error('This device does not support sharing files.');
      const html =
        '<!DOCTYPE html><html><meta charset="utf-8"><body style="font:18px sans-serif;padding:30px;color:#16323c">' +
        '<h1>NOW · ' +
        safeHtml(title) +
        '</h1><p>' +
        safeHtml(bookingRef) +
        '</p>' +
        details.map((detail) => '<p>' + safeHtml(detail) + '</p>').join('') +
        '<img alt="Booking QR code" width="220" height="220" src="' +
        safeHtml(qr) +
        '"></body></html>';
      const file = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: 'Save or share your ticket',
      });
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!token || ticket.status === 401) {
    return (
      <Body>
        <Card>
          <Heading size="md">Sign in required</Heading>
          <Copy>Sign in to view your digital pass.</Copy>
          <Button active onPress={() => router.push('/account')}>
            Sign in
          </Button>
        </Card>
      </Body>
    );
  }

  return (
    <Body>
      <LoadState {...ticket} />
      {ticket.data && (
        <>
          <Card style={{ gap: 16 }}>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Text style={{ color: colors.text, fontSize: 21, fontWeight: '800', textAlign: 'center' }}>
                {ticket.data.title}
              </Text>
              {!!ticket.data.certificate && (
                <Copy>{ticket.data.certificate}</Copy>
              )}
            </View>

            <QRFrame uri={ticket.data.qr} />

            <View style={{ gap: 12 }}>
              {!!(ticket.data.date || ticket.data.time) && (
                <View style={{ gap: 2 }}>
                  <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>Date and time</Text>
                  <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>
                    {[ticket.data.date && new Date(ticket.data.date).toLocaleDateString(), ticket.data.time]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>
                </View>
              )}

              {!!(ticket.data.seats?.length || ticket.data.ticketType) && (
                <View style={{ gap: 2 }}>
                  <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>
                    {ticket.data.seats?.length ? 'Seat details' : 'Tickets'}
                  </Text>
                  <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>
                    {ticket.data.seats?.length
                      ? ticket.data.seats.join(', ')
                      : [ticket.data.ticketType, ticket.data.quantity].filter(Boolean).join(' × ')}
                  </Text>
                </View>
              )}

              {!!ticket.data.venue && (
                <View style={local.addressRow}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>Address</Text>
                    <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>{ticket.data.venue}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Directions"
                    onPress={() => {
                      void Linking.openURL(
                        'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ticket.data!.venue!),
                      ).catch(() => setNotice('Could not open directions.'));
                    }}
                    style={[local.dirBtn, { borderColor: colors.border, backgroundColor: colors.elevated }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>↱</Text>
                  </Pressable>
                </View>
              )}
            </View>

            <View style={[local.divider, { borderColor: colors.border }]} />

            <View style={{ alignItems: 'center', gap: 3 }}>
              <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>
                Booking code: {ticket.data.bookingRef}
              </Text>
              {ticket.data.total != null && (
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>
                  Total paid: ₹{ticket.data.total.toFixed(2)}
                </Text>
              )}
            </View>
          </Card>

          {ticket.data.certificate === 'A' && (
            <View style={[local.ageNotice, { backgroundColor: colors.warningTint, borderColor: colors.warning }]}>
              <Text style={{ color: colors.warning, fontSize: 13, fontWeight: '900' }}>18+{'\n'}ONLY</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '800' }}>
                  Adults only, no entry for children
                </Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  Age proof will be checked at the theatre
                </Text>
              </View>
            </View>
          )}

          <Button active disabled={busy} onPress={share}>
            {busy ? 'Creating PDF…' : '↗  Save or share PDF'}
          </Button>
        </>
      )}
      {!!notice && (
        <Card>
          <Copy>{notice}</Copy>
        </Card>
      )}
    </Body>
  );
}

const local = StyleSheet.create({
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dirBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  divider: { borderTopWidth: 1, borderStyle: 'dashed' },
  ageNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
});
