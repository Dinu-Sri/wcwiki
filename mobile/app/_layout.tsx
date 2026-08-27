import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from "@expo-google-fonts/manrope";
import {
  SourceSerif4_400Regular,
  SourceSerif4_400Regular_Italic,
  SourceSerif4_600SemiBold,
  SourceSerif4_700Bold,
} from "@expo-google-fonts/source-serif-4";
import { useFonts } from "expo-font";
import { Redirect, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/src/auth/AuthProvider";
import { colors } from "@/theme/tokens";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SourceSerif4_400Regular,
    SourceSerif4_400Regular_Italic,
    SourceSerif4_600SemiBold,
    SourceSerif4_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => null);
  }, []);

  useEffect(() => {
    if (loaded || error) setReady(true);
  }, [error, loaded]);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => null);
    }
  }, [ready]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <StatusBar style="dark" />
      {ready ? (
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      ) : (
        <View style={{ flex: 1, backgroundColor: colors.canvas }} />
      )}
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { user, ready } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => null);
  }, [ready]);

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: colors.canvas }} />;
  }

  const inAuth = segments[0] === "auth";

  return (
    <>
      {!user && !inAuth ? <Redirect href="/auth/login" /> : null}
      {user && inAuth ? <Redirect href="/(tabs)" /> : null}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="auth/login" options={{ animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="auth/register" options={{ animation: "fade" }} />
        <Stack.Screen name="reference/[slug]" />
        <Stack.Screen name="article/[slug]" />
        <Stack.Screen name="artist/[slug]" />
        <Stack.Screen name="painting/[slug]" />
        <Stack.Screen name="community/publish" />
        <Stack.Screen name="community/[id]" />
        <Stack.Screen name="member/[username]" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="notifications" />
      </Stack>
    </>
  );
}
