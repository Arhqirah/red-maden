import * as Haptics from 'expo-haptics';
import { CheckCircle2, Clock, Leaf, PiggyBank, Sprout, XCircle } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Reservation, Stats, api, time } from './api';
import { SpringIn } from './motion';
import { TAB_BAR_SPACE, colors, s } from './theme';

export function ReservationsScreen() {
  const insets = useSafeAreaInsets();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, st] = await Promise.all([api<Reservation[]>('/reservations/me'), api<Stats>('/stats/me')]);
      setReservations(r);
      setStats(st);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /**
   * Annullering kan ikke fortrydes – varen går videre til andre kunder.
   * Derfor beder vi om bekræftelse (Apples "Agency"-princip: bekræft kun ved
   * handlinger, der ikke kan gøres om – ikke ved alt, så folk ikke klikker blindt).
   */
  function confirmCancel(r: Reservation) {
    Alert.alert(
      'Annullér reservation?',
      `${r.quantity} × ${r.offer.title} bliver frigivet til andre kunder. Det kan ikke fortrydes.`,
      [
        { text: 'Behold', style: 'cancel' },
        {
          text: 'Annullér',
          style: 'destructive',
          onPress: async () => {
            await api(`/reservations/${r.id}/cancel`, { method: 'PATCH' });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            load();
          },
        },
      ],
    );
  }

  const fmt = (n: number) => n.toLocaleString('da-DK', { maximumFractionDigits: 1 });

  return (
    <FlatList
      data={reservations}
      keyExtractor={(r) => String(r.id)}
      contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      ListHeaderComponent={
        stats ? (
          // Bento: tre små nøgletal-fliser
          <View
            style={{ flexDirection: 'row', gap: 10, marginBottom: 2 }}
            accessible
            accessibilityLabel={`Du har reddet ${fmt(stats.kgSaved)} kilo mad, sparet ${fmt(stats.co2SavedKg)} kilo CO2 og ${fmt(stats.moneySaved)} kroner.`}
          >
            <StatTile icon={<Sprout size={16} color={colors.primary} />} value={fmt(stats.kgSaved)} unit="kg" label="mad reddet" />
            <StatTile icon={<Leaf size={16} color={colors.primary} />} value={fmt(stats.co2SavedKg)} unit="kg" label="CO₂ sparet" />
            <StatTile icon={<PiggyBank size={16} color={colors.primary} />} value={fmt(stats.moneySaved)} unit="kr." label="sparet" />
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        <View style={s.tile}>
          <Text style={s.body}>Du har ingen reservationer endnu. Find noget under Tilbud.</Text>
        </View>
      }
      renderItem={({ item }) =>
        item.status === 'RESERVED' ? (
          <SpringIn>
            <Ticket reservation={item} onCancel={() => confirmCancel(item)} />
          </SpringIn>
        ) : (
          <View style={[s.tile, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            {item.status === 'PICKED_UP' ? (
              <CheckCircle2 size={22} color={colors.primary} />
            ) : (
              <XCircle size={22} color={colors.muted} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.body}>
                {item.quantity} × {item.offer.title}
              </Text>
              <Text style={s.muted}>
                {item.offer.store?.name} – {item.status === 'PICKED_UP' ? 'Hentet' : 'Annulleret'}
              </Text>
            </View>
          </View>
        )
      }
    />
  );
}

function StatTile(props: { icon: React.ReactNode; value: string; unit: string; label: string }) {
  return (
    <View style={[s.tile, { flex: 1, padding: 14 }]}>
      <View style={[s.iconBubble, { width: 30, height: 30, borderRadius: 9, marginBottom: 10 }]}>{props.icon}</View>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 }}>
        {props.value}
        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted }}> {props.unit}</Text>
      </Text>
      <Text style={[s.muted, { fontSize: 13 }]}>{props.label}</Text>
    </View>
  );
}

/** Den mørke "billet" – samme stil som disken på webben */
function Ticket({ reservation: r, onCancel }: { reservation: Reservation; onCancel: () => void }) {
  return (
    <View style={[s.tile, { backgroundColor: colors.ink }]}>
      <Text style={{ color: colors.mutedOnInk, fontSize: 14 }}>{r.offer.store?.name}</Text>
      <Text style={[s.h2, { color: '#fff' }]}>
        {r.quantity} × {r.offer.title}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
        <Clock size={14} color={colors.mutedOnInk} />
        <Text style={{ color: colors.mutedOnInk, fontSize: 14 }}>
          Hentes {time(r.offer.pickupStart)}–{time(r.offer.pickupEnd)}
        </Text>
      </View>

      <View style={{ backgroundColor: colors.ink2, borderRadius: 16, paddingVertical: 16, marginTop: 16 }}>
        <Text style={{ color: colors.mutedOnInk, fontSize: 13, textAlign: 'center' }}>Vis koden ved disken</Text>
        <Text
          style={{ fontSize: 46, fontWeight: '800', letterSpacing: 12, textAlign: 'center', color: colors.price, marginTop: 2 }}
          accessibilityLabel={`Afhentningskode ${r.pickupCode.split('').join(' ')}`}
          selectable
        >
          {r.pickupCode}
        </Text>
      </View>

      <Pressable
        onPress={onCancel}
        style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', marginTop: 8 }, pressed && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityLabel={`Annullér reservationen af ${r.offer.title}`}
      >
        <Text style={{ color: '#ffb4a8', textAlign: 'center', fontWeight: '600' }}>Annullér reservation</Text>
      </Pressable>
    </View>
  );
}
