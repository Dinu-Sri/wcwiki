import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { useAuth } from "@/src/auth/AuthProvider";

WebBrowser.maybeCompleteAuthSession();

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || "";
const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || undefined;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined;

export function useGoogleSignIn(onError?: (message: string) => void) {
  const { signInWithGoogleToken } = useAuth();
  const enabled = Boolean(webClientId);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientId || "missing.apps.googleusercontent.com",
    iosClientId,
    androidClientId,
  });

  useEffect(() => {
    const idToken = response?.type === "success" ? response.params.id_token : null;
    if (!idToken) return;
    signInWithGoogleToken(idToken).catch((caught) => {
      onError?.(caught instanceof Error ? caught.message : "Google sign-in failed.");
    });
  }, [onError, response, signInWithGoogleToken]);

  return {
    enabled,
    ready: enabled && Boolean(request),
    prompt: () => promptAsync(),
  };
}
