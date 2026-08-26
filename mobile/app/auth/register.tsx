import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ApiError } from "@/src/api/client";
import { useAuth } from "@/src/auth/AuthProvider";
import { useGoogleSignIn } from "@/src/auth/useGoogleSignIn";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function RegisterScreen() {
  const { register, user } = useAuth();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        username: username.trim() || undefined,
      });
      router.replace(route("/you"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the account.");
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
      <Text style={styles.title}>Create account</Text>

      <Field label="Display name" value={name} onChangeText={setName} />
      <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton label={busy ? "Creating…" : "Create wcWIKI Account"} onPress={onSubmit} />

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
    </Screen>
  );
}

function Field({
  label,
  ...input
}: {
  label: string;
} & TextInputProps) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...input} style={styles.input} />
    </View>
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
  error: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.error,
    marginBottom: spacing.lg,
  },
  google: {
    marginTop: spacing.md,
  },
});
