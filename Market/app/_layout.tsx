import { GestureHandlerRootView } from 'react-native-gesture-handler';
import "../global.css";
import React, { useEffect } from 'react';
import { Stack, SplashScreen, useRouter, useSegments } from "expo-router";
import { View, Text, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from "../contexts/authContext";
import RootApp from "../lib/utils";
import { connectSocket, disconnectSocket } from "../sockets/sockets";
import GlobalReportModal from "../components/reports/GlobalReportsModal";
import { Image } from 'react-native';
import * as Font from 'expo-font';
import AnimatedSplashScreen from '../components/common/AnimatedSplashScreen';

// Keep native splash screen visible while auth state initializes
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

  const inAuthGroup = segments[0] === "(auth)";
  const isRedirecting =
    !isInitializing && ((!user && !inAuthGroup) || (Boolean(user) && inAuthGroup));


    useEffect(() => {
  Font.loadAsync(Ionicons.font).catch((err) => {
    // Prevents uncaught ERR_DOWNLOAD timeout crash if Metro serves the font slowly on web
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

    // Hide native splash once auth is resolved and we aren't mid-redirect
    if (!isRedirecting && Platform.OS !== 'web') {
      SplashScreen.hideAsync().catch(() => { });
    }
  }, [user, isInitializing, inAuthGroup, isRedirecting]);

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

  
if (isInitializing || isRedirecting) {
  return <AnimatedSplashScreen />;
}

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
    </Stack>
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
