import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ApiError } from "@/src/api/client";
import { useAuth } from "@/src/auth/AuthProvider";
import { useGoogleSignIn } from "@/src/auth/useGoogleSignIn";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function RegisterScreen() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const google = useGoogleSignIn(setError);

  async function onSubmit() {
    if (!acceptedTerms) {
      setError("Accept the Terms of Use and Community Guidelines to create an account.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        username: username.trim() || undefined,
      });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the account.");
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
      </View>
      <Text style={styles.title}>Create account</Text>
      <Text style={styles.lead}>Join wcWIKI to save references and keep studio work with your profile.</Text>

      <Field label="Display name" value={name} onChangeText={setName} autoComplete="name" />
      <Field
        label="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
      />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        autoCorrect={false}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable onPress={() => setAcceptedTerms((value) => !value)} style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
        <View
          style={{
            width: 20,
            height: 20,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 4,
            backgroundColor: acceptedTerms ? colors.teal : "transparent",
          }}
        />
        <Text style={{ flex: 1, fontFamily: fonts.sansRegular, fontSize: 13, color: colors.textSecondary, lineHeight: 18 }}>
          I am 13 or older and I agree to the Terms of Use, Community Guidelines, and Privacy Policy.
        </Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL("https://wcwiki.org/community-guidelines")}>
        <Text style={styles.link}>Read Community Guidelines</Text>
      </Pressable>

      <PrimaryButton label={busy ? "Creating…" : "Create wcWIKI Account"} onPress={onSubmit} />

      {google.enabled ? (
        <View style={styles.google}>
          <PrimaryButton
            variant="secondary"
            label="Continue with Google"
            onPress={() => {
              if (!acceptedTerms) {
                setError("Accept the Terms of Use and Community Guidelines first.");
                return;
              }
              setError(null);
              google.prompt();
            }}
          />
        </View>
      ) : null}

      <Pressable onPress={() => router.replace(route("/auth/login"))} style={styles.linkWrap}>
        <Text style={styles.link}>Already have an account? Sign in</Text>
      </Pressable>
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
  brand: {
    alignItems: "center",
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  logo: {
    width: 64,
    height: 64,
    marginBottom: spacing.sm,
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
