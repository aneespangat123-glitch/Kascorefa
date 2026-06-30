import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Avatar } from "@/components/Avatar";
import { useColors } from "@/hooks/useColors";
import { Player } from "@/types";

interface PlayerCardProps {
  player: Player;
  onPress: () => void;
}

function getAge(dob: string): number {
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export function PlayerCard({ player, onPress }: PlayerCardProps) {
  const colors = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      activeOpacity={0.7}
    >
      <Avatar name={player.name} photoUri={player.photoUri} size={50} />
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]}>{player.name}</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {player.batch} • #{player.jerseyNumber} • Age {getAge(player.dateOfBirth)}
        </Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {player.parentName}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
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
});
