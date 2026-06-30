import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BarChart } from "@/components/BarChart";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { players, feePayments, expenses, attendanceRecords } = useApp();

  const now = new Date();
  const thisYear = now.getFullYear();

  const feeByMonth = useMemo(() => {
    const data = Array.from({ length: 12 }, (_, i) => ({
      label: MONTHS_SHORT[i],
      value: 0,
      color: colors.primary,
    }));
    feePayments
      .filter((f) => f.year === thisYear)
      .forEach((f) => { data[f.month - 1].value += f.amount; });
    return data;
  }, [feePayments, thisYear, colors.primary]);

  const expenseByMonth = useMemo(() => {
    const data = Array.from({ length: 12 }, (_, i) => ({
      label: MONTHS_SHORT[i],
      value: 0,
      color: colors.destructive,
    }));
    expenses.forEach((e) => {
      const d = new Date(e.date);
      if (d.getFullYear() === thisYear) {
        data[d.getMonth()].value += e.amount;
      }
    });
    return data;
  }, [expenses, thisYear, colors.destructive]);

  const netByMonth = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const fee = feeByMonth[i].value;
      const exp = expenseByMonth[i].value;
      const net = fee - exp;
      return {
        label: MONTHS_SHORT[i],
        value: Math.abs(net),
        color: net >= 0 ? colors.primary : colors.destructive,
      };
    });
  }, [feeByMonth, expenseByMonth, colors.primary, colors.destructive]);

  const expenseByCategory = useMemo(() => {
    const cats: Record<string, number> = {};
    expenses.forEach((e) => { cats[e.category] = (cats[e.category] ?? 0) + e.amount; });
    const catColors: Record<string, string> = {
      equipment: "#3B82F6",
      maintenance: "#F59E0B",
      salary: "#8B5CF6",
      utilities: "#EF4444",
      other: "#6B7280",
    };
    return Object.entries(cats).map(([cat, value]) => ({
      label: cat.substring(0, 4),
      value,
      color: catColors[cat] ?? colors.primary,
    }));
  }, [expenses, colors.primary]);

  const attendanceByMonth = useMemo(() => {
    const data = Array.from({ length: 12 }, (_, i) => ({
      label: MONTHS_SHORT[i],
      value: 0,
      color: colors.primary,
    }));
    attendanceRecords.forEach((r) => {
      const d = new Date(r.date + "T00:00:00");
      if (d.getFullYear() === thisYear) {
        const presentCount = r.entries.filter((e) => e.status === "present").length;
        const total = r.entries.length || 1;
        const rate = Math.round((presentCount / total) * 100);
        const m = d.getMonth();
        data[m].value = Math.max(data[m].value, rate);
      }
    });
    return data;
  }, [attendanceRecords, thisYear, colors.primary]);

  const totalFees = feePayments.filter((f) => f.year === thisYear).reduce((s, f) => s + f.amount, 0);
  const totalExpenses = expenses
    .filter((e) => new Date(e.date).getFullYear() === thisYear)
    .reduce((s, e) => s + e.amount, 0);
  const netIncome = totalFees - totalExpenses;

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Reports {thisYear}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sumNum, { color: colors.primary }]}>
              PKR {(totalFees / 1000).toFixed(0)}K
            </Text>
            <Text style={[styles.sumLbl, { color: colors.mutedForeground }]}>Total Fees</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sumNum, { color: colors.destructive }]}>
              PKR {(totalExpenses / 1000).toFixed(0)}K
            </Text>
            <Text style={[styles.sumLbl, { color: colors.mutedForeground }]}>Total Expenses</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sumNum, { color: netIncome >= 0 ? colors.primary : colors.destructive }]}>
              PKR {(Math.abs(netIncome) / 1000).toFixed(0)}K
            </Text>
            <Text style={[styles.sumLbl, { color: colors.mutedForeground }]}>Net {netIncome >= 0 ? "Profit" : "Loss"}</Text>
          </View>
        </View>

        <View style={[styles.playerStat, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.playerStatNum, { color: colors.primary }]}>{players.length}</Text>
          <Text style={[styles.playerStatLbl, { color: colors.mutedForeground }]}>Total Registered Players</Text>
        </View>

        <BarChart
          data={feeByMonth}
          title="Monthly Fee Collection (PKR)"
          height={160}
        />

        <BarChart
          data={expenseByMonth}
          title="Monthly Expenses (PKR)"
          height={160}
        />

        <BarChart
          data={netByMonth}
          title="Monthly Net Income (PKR)"
          height={160}
        />

        {expenseByCategory.length > 0 && (
          <BarChart
            data={expenseByCategory}
            title="Expenses by Category (PKR)"
            height={160}
          />
        )}

        {attendanceRecords.length > 0 && (
          <BarChart
            data={attendanceByMonth}
            maxValue={100}
            title="Monthly Attendance Rate (%)"
            height={160}
          />
        )}

        <View style={styles.bottomPad} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  content: { padding: 16 },
  summaryRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  summaryCard: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 12, alignItems: "center" },
  sumNum: { fontSize: 16, fontFamily: "Inter_700Bold" },
  sumLbl: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2, textAlign: "center" },
  playerStat: {
    borderRadius: 14, borderWidth: 1, padding: 16,
    alignItems: "center", marginBottom: 16,
  },
  playerStatNum: { fontSize: 40, fontFamily: "Inter_700Bold" },
  playerStatLbl: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
  bottomPad: { height: 40 },
});
