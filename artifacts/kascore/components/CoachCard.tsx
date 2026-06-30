import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Avatar } from "@/components/Avatar";
import { useColors } from "@/hooks/useColors";
import { Coach } from "@/types";

interface CoachCardProps {
  coach: Coach;
  onEdit: () => void;
  onDelete: () => void;
}

export function CoachCard({ coach, onEdit, onDelete }: CoachCardProps) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Avatar name={coach.name} photoUri={coach.photoUri} size={50} />
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]}>{coach.name}</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {coach.specialization}
        </Text>
        <Text style={[styles.sub, { color: colors.primary }]}>
          PKR {coach.salary.toLocaleString()}/month
        </Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity onPress={onEdit} style={styles.action}>
          <Feather name="edit-2" size={17} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.action}>
          <Feather name="trash-2" size={17} color={colors.destructive} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  sub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  action: {
    padding: 4,
  },
});
