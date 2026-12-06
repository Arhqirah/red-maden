import * as Haptics from 'expo-haptics';
import { Clock, MapPin, ShoppingBag } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { io } from 'socket.io-client';
import { API_URL, Offer, api, time } from './api';
import { TAB_BAR_SPACE, colors, s } from './theme';

export function OffersScreen({ onReserved }: { onReserved: () => void }) {
  const insets = useSafeAreaInsets();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setOffers(await api<Offer[]>('/offers'));
    } catch {
      setError('Kunne ikke hente tilbud. Tjek at du er på samme wifi som serveren, og træk ned for at prøve igen.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    // Realtid: nye tilbud fra butikkernes hjemmeside dukker op her med det samme
    const socket = io(API_URL);
    socket.on('offer.created', (o: Offer) => {
      setOffers((prev) => [o, ...prev]);
      AccessibilityInfo.announceForAccessibility(`Nyt tilbud: ${o.title} fra ${o.store?.name ?? 'en butik'}`);
    });
    socket.on('offer.updated', (o: Offer) =>
      setOffers((prev) =>
        prev
          .map((x) => (x.id === o.id ? { ...x, ...o } : x))
          .filter((x) => x.status === 'ACTIVE' && x.quantityLeft > 0),
      ),
    );
    return () => {
      socket.disconnect();
    };
  }, [load]);

  async function reserve(offer: Offer) {
    try {
      const r = await api<{ pickupCode: string }>(`/offers/${offer.id}/reservations`, {
        method: 'POST',
        body: JSON.stringify({ quantity: 1 }),
      });
      // Haptik kun ved meningsfulde øjeblikke – og i samme øjeblik som beskeden (Apple: "harmony")
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Reserveret',
        `Vis koden ${r.pickupCode} i ${offer.store?.name ?? 'butikken'} mellem ${time(offer.pickupStart)} og ${time(offer.pickupEnd)}.`,
      );
      onReserved();
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Kunne ikke reservere', (err as Error).message);
    }
  }

  return (
    <FlatList
      data={offers}
      keyExtractor={(o) => String(o.id)}
      contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      ListEmptyComponent={
        <View style={s.tile}>
          {error ? (
            <Text style={s.error}>{error}</Text>
          ) : (
            <Text style={s.body}>
              Ingen tilbud lige nu. De fleste butikker lægger overskud op sidst på eftermiddagen – nye tilbud dukker op her af sig selv.
            </Text>
          )}
        </View>
      }
      renderItem={({ item }) => {
        const saved = item.originalPrice - item.price;
        const soldShare = (item.quantity - item.quantityLeft) / item.quantity;
        return (
          <View style={s.tile}>
            <View style={[s.row, { marginBottom: 10 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
                <MapPin size={14} color={colors.muted} />
                <Text style={s.muted} numberOfLines={1}>{item.store?.name}</Text>
              </View>
              <Text style={[s.muted, { fontWeight: '700', color: colors.ink }]}>{item.quantityLeft} tilbage</Text>
            </View>

            <Text style={[s.h2, { marginBottom: 10 }]} accessibilityRole="header">
              {item.title}
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={s.price}>{item.price} kr.</Text>
              <Text
                style={s.muted}
                accessibilityLabel={`Normalpris ${item.originalPrice} kroner. Du sparer ${saved} kroner.`}
              >
                <Text style={{ textDecorationLine: 'line-through' }}>{item.originalPrice} kr.</Text>  Spar {saved} kr.
              </Text>
            </View>

            {!!item.description && <Text style={[s.body, { marginTop: 10 }]}>{item.description}</Text>}

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
              <Clock size={14} color={colors.muted} />
              <Text style={s.muted}>Hentes {time(item.pickupStart)}–{time(item.pickupEnd)}</Text>
            </View>

            {/* Hvor meget der er solgt – vist både som bar og tekst ovenfor */}
            <View style={{ height: 6, borderRadius: 99, backgroundColor: colors.hairline, marginVertical: 14, overflow: 'hidden' }}
              accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={{ width: `${soldShare * 100}%`, height: '100%', backgroundColor: colors.primary }} />
            </View>

            <Pressable
              style={({ pressed }) => [s.button, pressed && s.pressed]}
              onPress={() => reserve(item)}
              accessibilityRole="button"
              accessibilityLabel={`Reservér ${item.title} for ${item.price} kroner`}
            >
              <ShoppingBag size={18} color="#fff" />
              <Text style={s.buttonText}>Reservér</Text>
            </Pressable>
          </View>
        );
      }}
    />
  );
}
