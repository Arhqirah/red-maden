import { StatusBar } from 'expo-status-bar';
import { LogOut, Store, Ticket } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StatusBar as RNStatusBar, Text, View } from 'react-native';
import { loadToken, saveToken } from './src/api';
import { LoginScreen } from './src/LoginScreen';
import { OffersScreen } from './src/OffersScreen';
import { colors, s } from './src/theme';

type Tab = 'offers' | 'reservations';

export default function App() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('offers');

  useEffect(() => {
    loadToken().then((t) => setLoggedIn(!!t));
  }, []);

  async function logout() {
    await saveToken(null);
    setLoggedIn(false);
  }

  if (loggedIn === null) return null;

  return (
    <View style={[s.screen, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 54 }]}>
      <StatusBar style="dark" />
      {!loggedIn ? (
        <LoginScreen onLogin={() => setLoggedIn(true)} />
      ) : (
        <>
          <View style={[s.row, { paddingHorizontal: 16, paddingBottom: 8 }]}>
            <Text style={s.title} accessibilityRole="header">
              {tab === 'offers' ? 'Tilbud' : 'Mine reservationer'}
            </Text>
            <Pressable
              onPress={logout}
              style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: colors.hairline }]}
              accessibilityRole="button"
              accessibilityLabel="Log ud"
            >
              <LogOut size={22} color={colors.ink} />
            </Pressable>
          </View>

          <View style={{ flex: 1 }}>
            {tab === 'offers' ? (
              <OffersScreen onReserved={() => setTab('reservations')} />
            ) : (
              // Mine reservationer bygges i næste commit
              <Text style={[s.muted, { padding: 16 }]}>Kommer snart.</Text>
            )}
          </View>

          {/* Flydende tab-bar i bento-stil */}
          <View style={{ paddingHorizontal: 16, paddingBottom: Platform.OS === 'ios' ? 28 : 12, paddingTop: 4 }}>
            <View
              accessibilityRole="tablist"
              style={{ flexDirection: 'row', backgroundColor: colors.ink, borderRadius: 22, padding: 6, gap: 6 }}
            >
              <TabButton label="Tilbud" icon={Store} active={tab === 'offers'} onPress={() => setTab('offers')} />
              <TabButton label="Reservationer" icon={Ticket} active={tab === 'reservations'} onPress={() => setTab('reservations')} />
            </View>
          </View>
        </>
      )}
    </View>
  );
}

/** Aktiv fane: gul baggrund + fed tekst – ikke kun farve (WCAG 1.4.1) */
function TabButton(props: {
  label: string;
  icon: typeof Store;
  active: boolean;
  onPress: () => void;
}) {
  const Icon = props.icon;
  const fg = props.active ? colors.ink : colors.mutedOnInk;
  return (
    <Pressable
      style={({ pressed }) => [
        {
          flex: 1,
          minHeight: 50,
          borderRadius: 16,
          flexDirection: 'row',
          gap: 8,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: props.active ? colors.price : 'transparent',
        },
        pressed && !props.active && { backgroundColor: colors.ink2 },
      ]}
      onPress={props.onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: props.active }}
      accessibilityLabel={props.label}
    >
      <Icon size={18} color={fg} />
      <Text style={{ fontWeight: props.active ? '800' : '600', color: fg }}>{props.label}</Text>
    </Pressable>
  );
}
