import { GestureHandlerRootView } from 'react-native-gesture-handler';
import "../global.css";
import React, { useEffect, useState, useCallback } from 'react';
import { Stack, SplashScreen, useRouter, useSegments } from "expo-router";
import { View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from "../contexts/authContext";
import RootApp from "../lib/utils";
import { connectSocket, disconnectSocket } from "../sockets/sockets";
import GlobalReportModal from "../components/reports/GlobalReportsModal";
import * as Font from 'expo-font';
import AnimatedSplashScreen from '../components/common/AnimatedSplashScreen';

if (Platform.OS !== 'web') {
  SplashScreen.preventAutoHideAsync().catch(() => { });
}

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error('Add your Clerk Publishable Key to the .env file');
}

const queryClient = new QueryClient();

function NavigationGuard() {
  const { user, authToken, isInitializing } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [minSplashDone, setMinSplashDone] = useState(false);

  const inAuthGroup = segments[0] === "(auth)";
  const isRedirecting =
    !isInitializing && ((!user && !inAuthGroup) || (Boolean(user) && inAuthGroup));

  const showSplash = isInitializing || isRedirecting || !minSplashDone;

  const handleSplashFinish = useCallback(() => {
    setMinSplashDone(true);
  }, []);

  // Hide static native splash immediately so AnimatedSplashScreen is visible for the full 5s
  useEffect(() => {
    if (Platform.OS !== 'web') {
      SplashScreen.hideAsync().catch(() => { });
    }
  }, []);

  useEffect(() => {
    Font.loadAsync(Ionicons.font).catch((err) => {
      if (Platform.OS === 'web') {
        console.warn('Ionicons font load delayed:', err?.message);
      }
    });
  }, []);

  useEffect(() => {
    if (isInitializing) return;

    if (!user && !inAuthGroup) {
      router.replace("/(auth)");
    } else if (user && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [user, isInitializing, inAuthGroup, router]);

  useEffect(() => {
    if (!isInitializing) {
      if (authToken) {
        console.log('🔌 Global NavigationGuard: Syncing token to socket connection structure...');
        connectSocket(authToken as any);
      } else {
        console.log('🔌 Global NavigationGuard: No active session token found, destroying socket connection.');
        disconnectSocket();
      }
    }
  }, [authToken, isInitializing]);

  return (
    <View style={{ flex: 1 }}>
      {/* Always keep Stack mounted for Expo Router */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
      </Stack>

      {/* Cover the screen with AnimatedSplashScreen until auth resolves + 5s */}
      {showSplash && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999,
          }}
        >
          <AnimatedSplashScreen
            duration={2500}
            onFinish={handleSplashFinish}
          />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <StatusBar hidden={false} style="dark" />
            <RootApp />
            <NavigationGuard />
            <GlobalReportModal />
          </GestureHandlerRootView>
        </AuthProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}
