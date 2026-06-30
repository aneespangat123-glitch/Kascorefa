import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { FeePayment } from "@/types";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

interface FeeCardProps {
  payment: FeePayment;
  onDelete: () => void;
}

export function FeeCard({ payment, onDelete }: FeeCardProps) {
  const colors = useColors();

  const methodIcon = {
    cash: "cash",
    bank: "bank",
    upi: "cellphone-nfc",
    other: "dots-horizontal",
  }[payment.paymentMethod] as keyof typeof MaterialCommunityIcons.glyphMap;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.primary + "22" }]}>
        <MaterialCommunityIcons name={methodIcon} size={22} color={colors.primary} />
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]}>{payment.playerName}</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {MONTHS[payment.month - 1]} {payment.year} • {payment.paidDate}
        </Text>
        {payment.notes ? (
          <Text style={[styles.note, { color: colors.mutedForeground }]}>{payment.notes}</Text>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.primary }]}>
          PKR {payment.amount.toLocaleString()}
        </Text>
        <TouchableOpacity onPress={onDelete}>
          <Feather name="trash-2" size={15} color={colors.destructive} />
        </TouchableOpacity>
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
  name: {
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
});
