import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Salles' }} />
        <Stack.Screen name="room/[id]" options={{ title: 'Indicateurs' }} />
        <Stack.Screen name="plan/[id]" options={{ title: 'Plan 3D' }} />
      </Stack>
    </>
  );
}
