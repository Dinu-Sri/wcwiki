import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { deleteProject, listProjects } from "@/src/studio/storage";
import type { PaintingProject } from "@/src/studio/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function StudioProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<PaintingProject[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      listProjects()
        .then(setProjects)
        .catch(() => setProjects([]))
        .finally(() => setLoading(false));
    }, [user?.id])
  );

  return (
    <Screen>
      <DetailHeader />
      <Text style={styles.title}>Projects</Text>
      <Text style={styles.body}>
        Group studies for one painting. These stay in your account on this device — not other people’s.
      </Text>
      {loading ? (
        <StatusBlock loading />
      ) : projects.length === 0 ? (
        <StatusBlock
          emptyTitle="No projects yet"
          emptyBody="Save a study in Studio, then add it to a new project."
        />
      ) : (
        projects.map((project) => (
          <Pressable
            key={project.id}
            onPress={() => router.push(route(`/studio/project/${project.id}`))}
            onLongPress={() =>
              Alert.alert("Delete this project?", "Studies inside it stay in your Studio until you delete those too.", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete",
                  style: "destructive",
                  onPress: () =>
                    deleteProject(project.id).then(() =>
                      listProjects().then(setProjects).catch(() => setProjects([]))
                    ),
                },
              ])
            }
            style={styles.row}
          >
            <View>
              <Text style={styles.rowTitle}>{project.title}</Text>
              <Text style={styles.rowMeta}>
                {project.studyIds.length} {project.studyIds.length === 1 ? "study" : "studies"}
              </Text>
            </View>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  row: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  rowTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  rowMeta: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
