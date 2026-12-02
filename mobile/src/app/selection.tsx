import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from '@/now/AppText';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useAvailabilityUpdates } from '@/now/availability';
import { useResource } from '@/now/api';
import { BookingDraft, Checkout } from '@/now/checkout';
import { Badge, Body, Button, Card, Copy, Heading, LoadState, PriceFooterBar, useColors } from '@/now/ui';

type Seat = { id: string; row: string; col: number; status: string; priceAdd: number; category: string };
type Ticket = { _id: string; name: string; price: number; available: number };
type Inventory = {
  seats?: Record<string, Seat>;
  layout?: { row: string }[];
  basePrice?: number;
  maxSeatsPerBooking?: number;
  ticketTypes?: Ticket[];
};

export default function SelectionScreen() {
  const colors = useColors();
  const { kind, scheduleId, slotId, time, general, title, itemId } = useLocalSearchParams<{
    kind: 'movies' | 'events';
    scheduleId: string;
    slotId: string;
    time?: string;
    general?: string;
    title?: string;
    itemId?: string;
  }>();
  const isGeneral = kind === 'events' && general === 'yes';
  const base = kind === 'movies' ? '/seats/layout' : isGeneral ? '/event-seats/availability' : '/event-seats/layout';
  const inventory = useResource<Inventory>(
    scheduleId && slotId ? base + '/' + encodeURIComponent(scheduleId) + '/' + encodeURIComponent(slotId) : null,
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [tickets, setTickets] = useState<{ id: string; quantity: number }>();
  const [draft, setDraft] = useState<BookingDraft>();
  useAvailabilityUpdates(draft ? null : kind === 'movies' ? 'show' : 'event', scheduleId, slotId, inventory.retry);

  const seats = Object.values(inventory.data?.seats || {});
  const ticketTypes = inventory.data?.ticketTypes || [];
  const selectedSeats = seats.filter((seat) => selected.includes(seat.id) && seat.status === 'available');
  const ticket = ticketTypes.find((type) => type._id === tickets?.id);
  const quantity = ticket ? Math.min(ticket.available, tickets?.quantity || 0) : 0;
  const subtotal =
    selectedSeats.reduce((amount, seat) => amount + (inventory.data?.basePrice || 0) + seat.priceAdd, 0) +
    (ticket?.price || 0) * quantity;

  const seatLimit = inventory.data?.maxSeatsPerBooking ?? 10;
  const columns = Math.max(0, ...seats.map((seat) => seat.col));
  const firstColumn = Math.min(1, ...seats.map((seat) => seat.col));

  if (draft) {
    return (
      <Body>
        <Checkout draft={draft} onBack={() => setDraft(undefined)} />
      </Body>
    );
  }

  const readyToProceed = isGeneral ? quantity > 0 : selectedSeats.length > 0;
  const selectionSummary = isGeneral
    ? `${quantity} × ${ticket?.name || 'Ticket'}`
    : `${selectedSeats.length} ${selectedSeats.length === 1 ? 'seat' : 'seats'} (${selectedSeats.map((s) => s.id).join(', ')})`;

  return (
    <Body
      refresh={inventory.retry}
      refreshing={inventory.refreshing}
      footer={
        inventory.data ? (
          <PriceFooterBar
            summary={readyToProceed ? selectionSummary : 'Select ' + (isGeneral ? 'tickets' : 'seats') + ' to continue'}
            totalLabel={subtotal > 0 ? `₹${subtotal}` : '₹0'}
            ctaLabel="Proceed"
            disabled={!readyToProceed}
            onPress={() =>
              setDraft({
                kind,
                itemId,
                subtotal,
                label: [title, time, isGeneral ? `${quantity} × ${ticket?.name}` : selectedSeats.map((seat) => seat.id).join(', ')]
                  .filter(Boolean)
                  .join(' · '),
                selection: {
                  ...(kind === 'movies' ? { showId: scheduleId } : { scheduleId }),
                  slotId,
                  ...(isGeneral ? { ticketTypeName: ticket?.name, quantity } : { seatIds: selectedSeats.map((seat) => seat.id) }),
                },
              })
            }
          />
        ) : undefined
      }
    >
      <View style={local.headerRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Heading size="xl">{isGeneral ? 'Select tickets' : 'Select seats'}</Heading>
          {!!time && <Copy>{[title, time].filter(Boolean).join(' · ')}</Copy>}
        </View>
        <Button size="sm" onPress={inventory.retry}>↻ Refresh</Button>
      </View>

      <LoadState {...inventory} />

      {inventory.data && (
        <>
          {isGeneral ? (
            <>
              {!ticketTypes.length && (
                <Card>
                  <Copy>No tickets are available.</Copy>
                </Card>
              )}
              {ticketTypes.map((t) => {
                const qty = tickets?.id === t._id ? Math.min(t.available, tickets.quantity) : 0;
                return (
                  <Card key={t._id}>
                    <View style={local.headerRow}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Heading size="md">{t.name}</Heading>
                        <Copy>₹{t.price} per ticket · {t.available} available</Copy>
                      </View>
                      <View style={local.stepper}>
                        <Pressable
                          disabled={qty === 0}
                          onPress={() => setTickets({ id: t._id, quantity: qty - 1 })}
                          style={[local.stepBtn, { borderColor: colors.border, opacity: qty === 0 ? 0.35 : 1 }]}
                        >
                          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>−</Text>
                        </Pressable>
                        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800', minWidth: 24, textAlign: 'center' }}>
                          {qty}
                        </Text>
                        <Pressable
                          disabled={qty >= t.available}
                          onPress={() => setTickets({ id: t._id, quantity: qty + 1 })}
                          style={[local.stepBtn, { borderColor: colors.primary, backgroundColor: colors.secondary, opacity: qty >= t.available ? 0.35 : 1 }]}
                        >
                          <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '800' }}>+</Text>
                        </Pressable>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </>
          ) : (
            <>
              {/* Curved screen / stage */}
              <View style={[local.screenArc, { borderTopColor: colors.primary }]}>
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase' }}>
                  {kind === 'movies' ? 'All eyes this way · Screen' : 'Stage'}
                </Text>
              </View>

              {/* Legend */}
              <View style={local.legend}>
                <View style={local.legendItem}>
                  <View style={[local.legendDot, { backgroundColor: colors.panel, borderColor: colors.primary }]} />
                  <Copy>Available</Copy>
                </View>
                <View style={local.legendItem}>
                  <View style={[local.legendDot, { backgroundColor: colors.primary, borderColor: colors.primary }]} />
                  <Copy>Selected</Copy>
                </View>
                <View style={local.legendItem}>
                  <View style={[local.legendDot, { backgroundColor: colors.border, borderColor: colors.border }]} />
                  <Copy>Sold</Copy>
                </View>
              </View>

              {selected.length > selectedSeats.length && (
                <Badge label="A selected seat was just taken" tone="error" />
              )}

              <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={local.map}>
                <View style={{ gap: 8 }}>
                  {(inventory.data.layout || []).map(({ row }) => {
                    const rowSeats = new Map(seats.filter((seat) => seat.row === row).map((seat) => [seat.col, seat]));
                    return (
                      <View key={row} style={local.seatRow}>
                        <View style={local.rowLabel}>
                          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '800' }}>{row}</Text>
                        </View>
                        {Array.from({ length: columns - firstColumn + 1 }, (_, index) => {
                          const col = index + firstColumn;
                          const seat = rowSeats.get(col);
                          if (!seat) return <View key={col} style={local.seat} />;
                          const active = selectedSeats.some((item) => item.id === seat.id);
                          const unavailable = seat.status !== 'available';
                          const disabled = unavailable || (!active && selectedSeats.length >= seatLimit);
                          return (
                            <Pressable
                              key={col}
                              accessibilityRole="button"
                              accessibilityLabel={seat.id + ', ' + seat.category}
                              accessibilityState={{ selected: active, disabled }}
                              disabled={disabled}
                              style={[
                                local.seat,
                                {
                                  borderColor: active ? colors.primary : unavailable ? colors.border : colors.primary,
                                  backgroundColor: active ? colors.primary : unavailable ? colors.border : colors.panel,
                                  opacity: unavailable ? 0.35 : 1,
                                },
                              ]}
                              onPress={() => {
                                const ids = selectedSeats.map((item) => item.id);
                                setSelected(active ? ids.filter((id) => id !== seat.id) : [...ids, seat.id]);
                              }}
                            >
                              <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 11, fontWeight: '700' }}>
                                {seat.id}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    );
                  })}
                </View>
              </ScrollView>

              {selectedSeats.length >= seatLimit && (
                <Badge label={`Maximum ${seatLimit} seats per booking`} tone="warning" />
              )}
              {!!selectedSeats.length && (
                <Card>
                  <Copy>
                    Selected: {selectedSeats.map((seat) => `${seat.id} (${seat.category})`).join(', ')}
                  </Copy>
                </Card>
              )}
            </>
          )}
        </>
      )}
    </Body>
  );
}

const local = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  screenArc: {
    borderTopWidth: 4,
    borderTopLeftRadius: 60,
    borderTopRightRadius: 60,
    alignItems: 'center',
    paddingTop: 10,
    marginTop: 4,
  },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingVertical: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 16, height: 16, borderRadius: 5, borderWidth: 1.5 },
  map: { paddingBottom: 12, paddingRight: 16 },
  seatRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  rowLabel: { width: 24, alignItems: 'center', justifyContent: 'center' },
  seat: { width: 40, height: 40, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 36, height: 36, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
