import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import {
  useFonts,
  WorkSans_400Regular,
  WorkSans_500Medium,
  WorkSans_600SemiBold,
  WorkSans_700Bold,
  WorkSans_800ExtraBold,
  WorkSans_900Black,
} from '@expo-google-fonts/work-sans';
import '../global.css';

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    WorkSans_400Regular,
    WorkSans_500Medium,
    WorkSans_600SemiBold,
    WorkSans_700Bold,
    WorkSans_800ExtraBold,
    WorkSans_900Black,
  });

  useEffect(() => {
    if (loading || !fontsLoaded) return;

    const isLoginScreen = !segments[0] || segments[0] === 'index';

    if (!user && !isLoginScreen) {
      // Redirect to login screen if not authenticated
      router.replace('/');
    } else if (user && isLoginScreen) {
      // Redirect to dashboard if authenticated and on login screen
      router.replace('/(tabs)');
    }
  }, [user, loading, fontsLoaded, segments]);

  if (loading || !fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="member-detail"
        options={{
          headerShown: true,
          title: 'Member Profile',
          headerStyle: { backgroundColor: '#0f172a' },
          headerTintColor: '#f8fafc',
        }}
      />
      <Stack.Screen
        name="member-form"
        options={{
          headerShown: true,
          title: 'Manage Member',
          headerStyle: { backgroundColor: '#0f172a' },
          headerTintColor: '#f8fafc',
        }}
      />
      <Stack.Screen
        name="transactions"
        options={{
          headerShown: true,
          title: 'Transactions Log',
          headerStyle: { backgroundColor: '#020617' },
          headerTintColor: '#f8fafc',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
