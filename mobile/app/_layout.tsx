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
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/src/auth/AuthProvider";
import { colors } from "@/theme/tokens";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

SplashScreen.preventAutoHideAsync();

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
    if (loaded || error) setReady(true);
  }, [error, loaded]);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { user, ready } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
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
      </Stack>
    </>
  );
}
