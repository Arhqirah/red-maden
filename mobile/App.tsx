import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';

export default function App() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 24, fontWeight: '800' }}>Red Maden</Text>
      <Text>Appen til kunder – kommer snart.</Text>
      <StatusBar style="dark" />
    </View>
  );
}
