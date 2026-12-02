import { useState } from 'react';
import { Text } from '@/now/AppText';
import { Alert, StyleSheet, View } from 'react-native';
import { api, useResource } from '@/now/api';
import { useSession } from '@/now/session';
import { Badge, Body, Button, Card, Copy, Heading, LoadState, useColors, useStyles } from '@/now/ui';

type Transaction = { _id: string; title?: string; subtitle?: string; amount?: number; status?: string };

export default function TransactionsScreen() {
  const { token } = useSession();
  const styles = useStyles();
  const colors = useColors();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const feed = useResource<{ transactions: Transaction[]; pagination: { pages: number } }>(
    token ? '/quickpay/transactions?page=' + page : null,
    token,
  );

  async function remove(id: string) {
    setBusy(true);
    setMessage('');
    try {
      await api('/quickpay/transactions/' + encodeURIComponent(id), { method: 'DELETE', token });
      if (page > 1 && feed.data?.transactions.length === 1) setPage(page - 1);
      else feed.retry();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Body refresh={token ? feed.retry : undefined} refreshing={feed.refreshing}>
      {!token && (
        <Card>
          <Copy>Sign in to view transactions.</Copy>
        </Card>
      )}
      <LoadState {...feed} />
      {!!message && (
        <Card>
          <Copy>{message}</Copy>
        </Card>
      )}
      {feed.data?.transactions.length === 0 && (
        <Card>
          <Copy>No transactions to show.</Copy>
        </Card>
      )}
      {feed.data?.transactions.map((item) => (
        <Card key={item._id}>
          <View style={local.rowBetween}>
            <Heading size="md">{item.title || 'Transaction'}</Heading>
            {item.amount != null && (
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>₹{item.amount}</Text>
            )}
          </View>
          <View style={local.rowBetween}>
            <Copy>{item.subtitle || 'Payment receipt'}</Copy>
            {!!item.status && <Badge label={item.status} tone={item.status === 'success' || item.status === 'completed' ? 'success' : 'neutral'} />}
          </View>
          <Button
            size="sm"
            disabled={busy}
            onPress={() =>
              Alert.alert('Remove this transaction?', 'Your booking will still appear under Tickets.', [
                { text: 'Keep', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => void remove(item._id) },
              ])
            }
          >
            Remove from history
          </Button>
        </Card>
      ))}
      {!!feed.data && feed.data.pagination.pages > 1 && (
        <View style={styles.row}>
          <Button size="sm" disabled={page <= 1 || busy} onPress={() => setPage(page - 1)}>
            Previous
          </Button>
          <Copy>
            Page {page} of {feed.data.pagination.pages}
          </Copy>
          <Button size="sm" disabled={page >= feed.data.pagination.pages || busy} onPress={() => setPage(page + 1)}>
            Next
          </Button>
        </View>
      )}
    </Body>
  );
}

const local = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
});
