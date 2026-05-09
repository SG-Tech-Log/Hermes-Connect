import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: '#0A0A0C' }, headerTintColor: '#FFFFFF' }}>
      <Stack.Screen name="index" options={{ title: 'Hermes Connect' }} />
      <Stack.Screen name="chat" options={{ title: 'Terminal' }} />
      <Stack.Screen name="servers" options={{ title: 'Servers' }} />
    </Stack>
  );
}
