import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createProject, listProjects } from "@/src/studio/storage";
import type { PaintingProject, SavedStudy } from "@/src/studio/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  visible: boolean;
  study: SavedStudy | null;
  onClose: () => void;
  onAdded: (project: PaintingProject) => void;
  onAddToProject: (projectId: string) => Promise<PaintingProject | null>;
};

export function ProjectPicker({ visible, study, onClose, onAdded, onAddToProject }: Props) {
  const insets = useSafeAreaInsets();
  const [projects, setProjects] = useState<PaintingProject[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    listProjects().then(setProjects).catch(() => setProjects([]));
    setName("");
  }, [visible]);

  async function create() {
    if (busy) return;
    setBusy(true);
    try {
      const project = await createProject(name, study ?? undefined);
      onAdded(project);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function choose(project: PaintingProject) {
    if (busy) return;
    setBusy(true);
    try {
      const next = await onAddToProject(project.id);
      if (next) onAdded(next);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.modal} behavior={Platform.OS === "ios" ? "padding" : "padding"}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.xxl) }]}>
        <Text style={styles.title}>Add to project</Text>
        <Text style={styles.body}>Projects stay on this device and group studies for one painting.</Text>
        {projects.map((project) => (
          <Pressable key={project.id} onPress={() => choose(project)} style={styles.row}>
            <Text style={styles.rowTitle}>{project.title}</Text>
            <Text style={styles.rowMeta}>
              {project.studyIds.length} {project.studyIds.length === 1 ? "study" : "studies"}
            </Text>
          </Pressable>
        ))}
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="New project name"
          placeholderTextColor={colors.textTertiary}
          style={styles.input}
        />
        <Pressable onPress={create} style={styles.primary}>
          <Text style={styles.primaryLabel}>{busy ? "Saving…" : "Create project"}</Text>
        </Pressable>
        <Pressable onPress={onClose} style={styles.close}>
          <Text style={styles.closeLabel}>Cancel</Text>
        </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    flex: 1,
    justifyContent: "flex-end",
  },
  scrim: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    backgroundColor: "#2A2E32",
    padding: spacing.xxl,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    gap: spacing.md,
  },
  title: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: "#F8F7F2",
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: "#C5C1B8",
    marginBottom: spacing.sm,
  },
  row: {
    backgroundColor: "#1f2327",
    borderRadius: radii.md,
    padding: spacing.lg,
  },
  rowTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 16,
    color: "#F8F7F2",
  },
  rowMeta: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: "#C5C1B8",
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: "#4a5056",
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: "#F8F7F2",
    fontFamily: fonts.sansRegular,
    fontSize: 16,
  },
  primary: {
    backgroundColor: colors.teal,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryLabel: {
    color: "#fff",
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
  },
  close: {
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  closeLabel: {
    color: colors.teal,
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
  },
});
