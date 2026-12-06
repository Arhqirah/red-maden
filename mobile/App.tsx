import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StatusBar as RNStatusBar, Text, View } from 'react-native';
import { loadToken, saveToken } from './src/api';
import { LoginScreen } from './src/LoginScreen';
import { colors, s } from './src/theme';

export default function App() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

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
        // Midlertidig skærm – tilbud og reservationer kommer i de næste commits
        <View style={{ padding: 16 }}>
          <Text style={s.title}>Du er logget ind</Text>
          <Pressable onPress={logout} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Log ud</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
