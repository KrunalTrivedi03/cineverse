import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { useColors } from './ui';

export function ConfirmDialog({ visible, title, message, confirmLabel, onConfirm, onCancel, destructive = true }: {
  visible: boolean; title: string; message: string; confirmLabel: string;
  onConfirm: () => void; onCancel: () => void; destructive?: boolean;
}) {
  const colors = useColors();
  const tone = destructive ? colors.error : colors.primary;
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <Pressable accessibilityLabel="Dismiss" onPress={onCancel} style={[s.backdrop, { backgroundColor: colors.scrim }]}>
        <Pressable accessible={false} style={[s.card, { backgroundColor: colors.elevated, borderColor: colors.border }]}>
          <View style={[s.icon, { backgroundColor: destructive ? colors.failureTint : colors.secondary }]}>
            <Ionicons name="log-out-outline" size={24} color={tone} />
          </View>
          <Text accessibilityRole="header" style={[s.title, { color: colors.text }]}>{title}</Text>
          <Text style={[s.msg, { color: colors.muted }]}>{message}</Text>
          <View style={s.row}>
            <Pressable accessibilityRole="button" onPress={onCancel} style={[s.btn, { backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1 }]}>
              <Text style={{ color: colors.text, fontWeight: '800' }}>Cancel</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onConfirm} style={[s.btn, { backgroundColor: tone }]}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { width: '100%', maxWidth: 340, borderRadius: 26, borderWidth: StyleSheet.hairlineWidth * 2, padding: 22, alignItems: 'center', gap: 10 },
  icon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontWeight: '800' },
  msg: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10, marginTop: 10, alignSelf: 'stretch' },
  btn: { flex: 1, minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
