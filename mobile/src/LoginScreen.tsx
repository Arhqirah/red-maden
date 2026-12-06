import { Croissant, LogIn } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { api, saveToken } from './api';
import { colors, s } from './theme';

type LoginResponse = { accessToken: string; user: { role: string } };

export function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('kunde@test.dk');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function login() {
    setError('');
    setLoading(true);
    try {
      const res = await api<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.user.role !== 'CUSTOMER') {
        throw new Error('Denne konto er en butikskonto. Butikker logger ind på hjemmesiden.');
      }
      await saveToken(res.accessToken);
      onLogin();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[s.screen, { padding: 20, justifyContent: 'center' }]}
    >
      <View style={[s.tile, { padding: 24 }]}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.price, alignItems: 'center', justifyContent: 'center' }}>
          <Croissant size={26} color={colors.ink} />
        </View>
        <Text style={[s.title, { marginTop: 16 }]} accessibilityRole="header">
          Red Maden
        </Text>
        <Text style={[s.muted, { fontSize: 15, marginTop: 4, marginBottom: 22 }]}>
          Hent dagens overskud fra bagere og butikker i nærheden – billigt.
        </Text>

        <Text style={s.label} nativeID="emailLabel">E-mail</Text>
        <TextInput
          style={s.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          accessibilityLabelledBy="emailLabel"
          accessibilityLabel="E-mail"
        />
        <Text style={s.label} nativeID="pwLabel">Adgangskode</Text>
        <TextInput
          style={s.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          accessibilityLabelledBy="pwLabel"
          accessibilityLabel="Adgangskode"
        />
        {!!error && (
          <Text style={s.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}
        <Pressable
          style={({ pressed }) => [s.button, pressed && s.pressed]}
          onPress={login}
          disabled={loading}
          accessibilityRole="button"
          accessibilityState={{ busy: loading }}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <LogIn size={18} color="#fff" />}
          <Text style={s.buttonText}>{loading ? 'Logger ind…' : 'Log ind'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
