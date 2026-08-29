import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { ApiError } from "@/src/api/client";
import { fetchSavedReferences } from "@/src/api/auth";
import { publishArtwork, uploadCommunityPhoto } from "@/src/api/community";
import { fetchReference } from "@/src/api/encyclopedia";
import { useAsync } from "@/hooks/useAsync";
import type { Reference } from "@/src/api/types";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function PublishPaintingScreen() {
  const params = useLocalSearchParams<{ reference?: string }>();
  const lockedSlug = Array.isArray(params.reference) ? params.reference[0] : params.reference;
  const { data: saves } = useAsync(() => fetchSavedReferences(), []);
  const locked = useAsync(
    () => (lockedSlug ? fetchReference(lockedSlug) : Promise.resolve(null)),
    [lockedSlug]
  );
  const [uri, setUri] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState<Reference | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptTerms, setAcceptTerms] = useState(false);

  useEffect(() => {
    if (locked.data) setReference(locked.data);
  }, [locked.data]);

  async function pick() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Allow photo access to share a painting.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]) return;
    setUri(result.assets[0].uri);
    setError(null);
  }

  async function onPublish() {
    if (!uri) {
      setError("Add the finished painting photo.");
      return;
    }
    if (!title.trim()) {
      setError("Give the painting a title.");
      return;
    }
    if (!acceptTerms) {
      setError("Accept the Community Guidelines to publish.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadCommunityPhoto(uri);
      const created = await publishArtwork({
        title: title.trim(),
        note: note.trim() || undefined,
        imagePath: uploaded.path,
        thumbnailPath: uploaded.thumbnailPath,
        width: uploaded.width,
        height: uploaded.height,
        referenceId: reference?.slug,
        acceptTerms: true,
      });
      router.replace(
        route(
          reference
            ? `/reference/${reference.slug}`
            : `/community/${created.slug}`
        )
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not publish the painting.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader />
      <Text style={styles.title}>
        {reference ? `Share your painting of ${reference.title}` : "Share your painting"}
      </Text>
      <Text style={styles.lead}>
        {reference
          ? "Upload a photo of the finished watercolor. We resize it, keep it with this reference, and the community can vote it to the top."
          : "Publish a finished watercolor. Studies stay private in Studio until you choose to share."}
      </Text>

      <Pressable onPress={pick} style={[styles.photo, !uri && styles.photoEmpty]}>
        {uri ? (
          <>
            <Image source={uri} style={styles.photoImage} contentFit="contain" />
            <Text style={styles.replaceLabel}>Tap to replace photo</Text>
          </>
        ) : (
          <>
            <View style={styles.photoIcon}>
              <Text style={styles.photoIconLabel}>↑</Text>
            </View>
            <Text style={styles.photoLabel}>Upload your finished painting</Text>
            <Text style={styles.photoHint}>Tap to choose a photo. The whole image stays in view.</Text>
          </>
        )}
      </Pressable>

      <Text style={styles.label}>Title</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder={reference ? `Study of ${reference.title}` : "Rainy Street"}
        placeholderTextColor={colors.textTertiary}
        style={styles.input}
      />

      <Text style={styles.label}>Tell us about it</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="A quiet morning walk through the city."
        placeholderTextColor={colors.textTertiary}
        multiline
        style={[styles.input, styles.note]}
      />

      {lockedSlug && reference ? (
        <View style={styles.locked}>
          <Text style={styles.lockedKicker}>Painted from this reference</Text>
          <Text style={styles.lockedTitle}>{reference.title}</Text>
          <Text style={styles.lockedBody}>
            Your photo will appear on this reference page. Community votes decide which painting sits
            at the top.
          </Text>
        </View>
      ) : saves && saves.length > 0 ? (
        <>
          <Text style={styles.label}>Reference (optional)</Text>
          <View style={styles.refs}>
            {saves.slice(0, 8).map((item) => {
              const selected = reference?.id === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setReference(selected ? null : item)}
                  style={[styles.chip, selected && styles.chipOn]}
                >
                  <Text style={[styles.chipLabel, selected && styles.chipLabelOn]} numberOfLines={1}>
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable onPress={() => setAcceptTerms((value) => !value)} style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
        <View
          style={{
            width: 20,
            height: 20,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 4,
            backgroundColor: acceptTerms ? colors.teal : "transparent",
          }}
        />
        <Text style={{ flex: 1, fontFamily: fonts.sansRegular, fontSize: 13, color: colors.textSecondary, lineHeight: 18 }}>
          I painted this and it follows the Community Guidelines and Terms of Use.
        </Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL("https://wcwiki.org/community-guidelines")} style={{ marginBottom: 16 }}>
        <Text style={{ fontFamily: fonts.sansRegular, fontSize: 13, color: colors.teal }}>Read guidelines</Text>
      </Pressable>
      <PrimaryButton label={busy ? "Publishing…" : "Publish"} onPress={onPublish} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  lead: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  photo: {
    minHeight: 240,
    borderRadius: radii.lg,
    backgroundColor: colors.subtle,
    borderWidth: 2,
    borderColor: colors.teal,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: spacing.xxl,
    padding: spacing.lg,
  },
  photoEmpty: {
    backgroundColor: colors.tealSoft,
  },
  photoImage: {
    width: "100%",
    height: 280,
  },
  photoIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  photoIconLabel: {
    color: colors.textOnTeal,
    fontSize: 24,
    fontFamily: fonts.sansSemibold,
  },
  photoLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 18,
    color: colors.textPrimary,
    textAlign: "center",
  },
  photoHint: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
    maxWidth: 260,
  },
  replaceLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 13,
    color: colors.teal,
    marginTop: spacing.md,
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
  note: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  locked: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  lockedKicker: {
    fontFamily: fonts.sansSemibold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.gold,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
  },
  lockedTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  lockedBody: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  refs: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  chip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    maxWidth: "100%",
  },
  chipOn: {
    backgroundColor: colors.tealSoft,
    borderColor: colors.teal,
  },
  chipLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipLabelOn: {
    color: colors.teal,
  },
  error: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.error,
    marginBottom: spacing.lg,
  },
});
