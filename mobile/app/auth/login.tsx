import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ApiError } from "@/src/api/client";
import { useAuth } from "@/src/auth/AuthProvider";
import { useGoogleSignIn } from "@/src/auth/useGoogleSignIn";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function LoginScreen() {
  const { signIn, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const google = useGoogleSignIn(setError);

  useEffect(() => {
    if (user) router.replace(route("/you"));
  }, [user]);

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      router.replace(route("/you"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        <Text style={styles.backLabel}>Back</Text>
      </Pressable>
      <Text style={styles.wordmark}>wcWIKI</Text>
      <Text style={styles.title}>Welcome back</Text>

      <Text style={styles.label}>Email</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        style={styles.input}
      />

      <Text style={styles.label}>Password</Text>
      <View style={styles.passwordRow}>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoComplete="password"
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
  back: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  backLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  wordmark: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
    marginBottom: spacing.xxl,
    marginTop: spacing.sm,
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
  },
  link: {
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
    color: colors.teal,
  },
});
