import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ApiError } from "@/src/api/client";
import { useAuth } from "@/src/auth/AuthProvider";
import { useGoogleSignIn } from "@/src/auth/useGoogleSignIn";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const google = useGoogleSignIn(setError);

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={["top", "bottom"]}>
      <View style={styles.brand}>
        <Image
          source={require("../../assets/images/logo.webp")}
          style={styles.logo}
          contentFit="contain"
        />
        <Text style={styles.wordmark}>wcWIKI</Text>
        <Text style={styles.tagline}>The Watercolor Art Encyclopedia</Text>
      </View>
      <Text style={styles.title}>Sign in to continue</Text>
      <Text style={styles.lead}>
        Create an account or log in so studio studies, saved references, and your profile stay in sync.
      </Text>

      <Text style={styles.label}>Email</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        autoCorrect={false}
        returnKeyType="next"
        style={styles.input}
      />

      <Text style={styles.label}>Password</Text>
      <View style={styles.passwordRow}>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoComplete="password"
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          style={[styles.input, styles.passwordInput]}
        />
        <Pressable onPress={() => setShowPassword((value) => !value)} style={styles.eye}>
          <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton label={busy ? "Signing in…" : "Sign In"} onPress={onSubmit} />

      {google.enabled ? (
        <View style={styles.google}>
          <PrimaryButton
            variant="secondary"
            label="Continue with Google"
            onPress={() => {
              setError(null);
              google.prompt();
            }}
          />
        </View>
      ) : null}

      <Pressable onPress={() => router.push(route("/auth/register"))} style={styles.linkWrap}>
        <Text style={styles.link}>Create an account</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: {
    alignItems: "center",
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
  },
  logo: {
    width: 72,
    height: 72,
    marginBottom: spacing.md,
  },
  wordmark: {
    fontFamily: fonts.serifSemibold,
    fontSize: 28,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  lead: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing.xxl,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  passwordRow: {
    position: "relative",
  },
  passwordInput: {
    paddingRight: 44,
  },
  eye: {
    position: "absolute",
    right: 12,
    top: 12,
  },
  error: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.error,
    marginBottom: spacing.lg,
  },
  google: {
    marginTop: spacing.md,
  },
  linkWrap: {
    marginTop: spacing.xl,
    alignItems: "center",
    paddingBottom: spacing.xxl,
  },
  link: {
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
    color: colors.teal,
  },
});
