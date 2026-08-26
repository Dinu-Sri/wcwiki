import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { updateProfile } from "@/src/api/auth";
import { ApiError } from "@/src/api/client";
import { useAuth } from "@/src/auth/AuthProvider";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function EditProfileScreen() {
  const { user, setUserProfile } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [username, setUsername] = useState(user?.username || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [country, setCountry] = useState(user?.country || "");
  const [specializations, setSpecializations] = useState(
    (user?.specializations || []).join(", ")
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave() {
    setBusy(true);
    setError(null);
    try {
      const next = await updateProfile({
        name: name.trim(),
        username: username.trim() || undefined,
        bio: bio.trim() || null,
        country: country.trim() || null,
        specializations: specializations
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 8),
      });
      await setUserProfile(next);
      router.back();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader />
      <Text style={styles.title}>Edit profile</Text>

      <Text style={styles.label}>Display name</Text>
      <TextInput value={name} onChangeText={setName} style={styles.input} />

      <Text style={styles.label}>Username</Text>
      <TextInput
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />

      <Text style={styles.label}>Bio</Text>
      <TextInput
        value={bio}
        onChangeText={setBio}
        multiline
        style={[styles.input, styles.bio]}
      />

      <Text style={styles.label}>Country</Text>
      <TextInput value={country} onChangeText={setCountry} style={styles.input} />

      <Text style={styles.label}>Specializations</Text>
      <TextInput
        value={specializations}
        onChangeText={setSpecializations}
        placeholder="Landscapes, Urban, Portrait"
        placeholderTextColor={colors.textTertiary}
        style={styles.input}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton label={busy ? "Saving…" : "Save"} onPress={onSave} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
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
  bio: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  error: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.error,
    marginBottom: spacing.lg,
  },
});
