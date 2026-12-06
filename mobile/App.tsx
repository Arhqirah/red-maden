import { BlurTargetView, BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import { LogOut, Store, Ticket } from 'lucide-react-native';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadToken, saveToken } from './src/api';
import { LoginScreen } from './src/LoginScreen';
import { useReduceTransparency } from './src/motion';
import { OffersScreen } from './src/OffersScreen';
import { ReservationsScreen } from './src/ReservationsScreen';
import { colors, s } from './src/theme';

type Tab = 'offers' | 'reservations';

export default function App() {
  // SafeAreaProvider måler notch, statusbar og telefonens navigationsbjælke
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('offers');
  const reduceTransparency = useReduceTransparency();
  const contentRef = useRef<ComponentRef<typeof View>>(null); // det indhold fanebjælken slører (Android)

  useEffect(() => {
    loadToken().then((t) => setLoggedIn(!!t));
  }, []);

  async function logout() {
    await saveToken(null);
    setLoggedIn(false);
  }

  if (loggedIn === null) return null;

  return (
    <View style={[s.screen, { paddingTop: insets.top + 6 }]}>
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

          <BlurTargetView ref={contentRef} style={{ flex: 1 }}>
            {tab === 'offers' ? (
              <OffersScreen onReserved={() => setTab('reservations')} />
            ) : (
              <ReservationsScreen />
            )}
          </BlurTargetView>

          {/*
            Flydende tab-bar som Apple-"materiale": listen scroller under den, og den slører
            indholdet bagved. Med "Reducer gennemsigtighed" bliver den massiv i stedet.
          */}
          <View
            // Over telefonens egen navigationsbjælke/home-indikator – ikke bag den
            style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 12 }}
          >
            <View accessibilityRole="tablist" style={{ borderRadius: 22, overflow: 'hidden' }}>
              {/* Lag 1: blur af indholdet bagved */}
              {!reduceTransparency && (
                <BlurView
                  tint="dark"
                  intensity={60}
                  blurMethod="dimezisBlurViewSdk31Plus"
                  blurTarget={contentRef}
                  style={StyleSheet.absoluteFill}
                />
              )}
              {/* Lag 2: mørk tone, så teksten altid har mindst 4,5:1 i kontrast – uanset hvad der scroller forbi */}
              <View
                style={[StyleSheet.absoluteFill, { backgroundColor: reduceTransparency ? colors.ink : 'rgba(22, 23, 29, 0.85)' }]}
              />
              {/* Lag 3: selve fanerne */}
              <View style={{ flexDirection: 'row', padding: 6, gap: 6 }}>
                <TabButton label="Tilbud" icon={Store} active={tab === 'offers'} onPress={() => setTab('offers')} />
                <TabButton label="Reservationer" icon={Ticket} active={tab === 'reservations'} onPress={() => setTab('reservations')} />
              </View>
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
