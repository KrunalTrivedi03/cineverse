import { Text } from '@/now/AppText';
import { Pressable, StyleSheet, View } from 'react-native';
import { Appearance, usePreferences } from '@/now/preferences';
import { Badge, Body, Card, Copy, Heading, useColors } from '@/now/ui';

const options: { key: Appearance; label: string; desc: string; previewBg: string; previewFg: string }[] = [
  { key: 'light', label: 'Light', desc: 'Crisp daytime surface', previewBg: '#F6F5FA', previewFg: '#14131A' },
  { key: 'dark', label: 'Dark', desc: 'Deep black with violet accents', previewBg: '#0B0B10', previewFg: '#F5F5F8' },
  { key: 'system', label: 'System', desc: 'Matches OS setting', previewBg: '#EEE9FF', previewFg: '#6A3DE8' },
];

export default function AppearanceScreen() {
  const { appearance, chooseAppearance } = usePreferences();
  const colors = useColors();

  return (
    <Body>
      <Heading size="lg">Choose appearance</Heading>
      <Copy>Switch instantly between Light, Dark, or your device’s system appearance.</Copy>

      <View style={local.row}>
        {options.map((opt) => {
          const active = appearance === opt.key;
          return (
            <Pressable
              key={opt.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => chooseAppearance(opt.key)}
              style={[
                local.card,
                {
                  backgroundColor: active ? colors.secondary : colors.panel,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={[local.swatch, { backgroundColor: opt.previewBg, borderColor: colors.border }]}>
                <Text style={{ color: opt.previewFg, fontWeight: '800', fontSize: 12 }}>Aa</Text>
              </View>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }}>{opt.label}</Text>
              <Text style={{ color: colors.muted, fontSize: 11, textAlign: 'center' }}>{opt.desc}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.primary, fontWeight: '900', fontSize: 16 }}>NOW</Text>
          <Badge label="Live preview" />
        </View>
        <Heading size="md">Theatres, events & courts</Heading>
        <Copy>Cards, badges and navigation adapt automatically to your selected theme.</Copy>
      </Card>
    </Body>
  );
}

const local = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  card: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 44,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
