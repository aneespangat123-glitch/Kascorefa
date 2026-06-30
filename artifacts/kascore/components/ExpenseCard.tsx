import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Expense } from "@/types";

type ExpenseCat = Expense["category"];

const CAT_ICONS: Record<ExpenseCat, keyof typeof MaterialCommunityIcons.glyphMap> = {
  equipment: "soccer",
  maintenance: "tools",
  salary: "account-cash",
  utilities: "lightning-bolt",
  other: "dots-horizontal",
};

const CAT_COLORS: Record<ExpenseCat, string> = {
  equipment: "#3B82F6",
  maintenance: "#F59E0B",
  salary: "#8B5CF6",
  utilities: "#EF4444",
  other: "#6B7280",
};

interface ExpenseCardProps {
  expense: Expense;
  onEdit: () => void;
  onDelete: () => void;
}

export function ExpenseCard({ expense, onEdit, onDelete }: ExpenseCardProps) {
  const colors = useColors();
  const cat = expense.category;
  const iconColor = CAT_COLORS[cat];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: iconColor + "22" }]}>
        <MaterialCommunityIcons name={CAT_ICONS[cat]} size={22} color={iconColor} />
      </View>
      <View style={styles.info}>
        <Text style={[styles.title, { color: colors.foreground }]}>{expense.title}</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {expense.date} • {cat.charAt(0).toUpperCase() + cat.slice(1)}
        </Text>
        {expense.notes ? (
          <Text style={[styles.note, { color: colors.mutedForeground }]}>{expense.notes}</Text>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.destructive }]}>
          PKR {expense.amount.toLocaleString()}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity onPress={onEdit} style={styles.action}>
            <Feather name="edit-2" size={15} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onDelete} style={styles.action}>
            <Feather name="trash-2" size={15} color={colors.destructive} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  sub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  note: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  right: {
    alignItems: "flex-end",
    gap: 8,
  },
  amount: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  action: {
    padding: 2,
  },
});
