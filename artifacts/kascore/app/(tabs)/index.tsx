import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { StatCard } from "@/components/StatCard";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { players, coaches, feePayments, expenses, attendanceRecords } = useApp();
  const { logout } = useAuth();

  const today = new Date().toISOString().split("T")[0];
  const now = new Date();
  const thisMonth = now.getMonth() + 1;
  const thisYear = now.getFullYear();

  const stats = useMemo(() => {
    const todayAtt = attendanceRecords.find((r) => r.date === today);
    const presentToday = todayAtt?.entries.filter((e) => e.status === "present").length ?? 0;
    const absentToday = todayAtt?.entries.filter((e) => e.status === "absent").length ?? 0;
    const monthlyFees = feePayments
      .filter((f) => f.month === thisMonth && f.year === thisYear)
      .reduce((s, f) => s + f.amount, 0);
    const paidPlayerIds = new Set(
      feePayments.filter((f) => f.month === thisMonth && f.year === thisYear).map((f) => f.playerId)
    );
    const pendingCount = players.length - paidPlayerIds.size;
    const monthlyExpenses = expenses
      .filter((e) => { const d = new Date(e.date); return d.getMonth() + 1 === thisMonth && d.getFullYear() === thisYear; })
      .reduce((s, e) => s + e.amount, 0);
    const netIncome = monthlyFees - monthlyExpenses;
    return { presentToday, absentToday, monthlyFees, pendingCount, monthlyExpenses, netIncome };
  }, [players, feePayments, expenses, attendanceRecords, today, thisMonth, thisYear]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <AcademyLogo size={32} />
          <View style={styles.headerText}>
            <Text style={[styles.academyName, { color: colors.primary }]}>KASCORE</Text>
            <Text style={[styles.subTitle, { color: colors.mutedForeground }]}>Soccer Academy</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => router.push("/reports")}
            style={[styles.headerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons name="chart-bar" size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/settings")}
            style={[styles.headerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons name="cog-outline" size={20} color={colors.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={logout}
            style={[styles.headerBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons name="logout" size={20} color={colors.destructive} />
          </TouchableOpacity>
        </View>
      </View>

      {stats.pendingCount > 0 && (
        <TouchableOpacity
          style={[styles.reminderBanner, { backgroundColor: "#FFB700" + "22", borderColor: "#FFB700" + "55" }]}
          onPress={() => router.push("/(tabs)/fees")}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="bell-alert" size={16} color="#FFB700" />
          <Text style={[styles.reminderText, { color: "#FFB700" }]}>
            {stats.pendingCount} player{stats.pendingCount > 1 ? "s" : ""} have pending fees this month — Tap to collect
          </Text>
        </TouchableOpacity>
      )}

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: (Platform.OS === "web" ? 84 : 70) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Overview</Text>
        <View style={styles.row}>
          <StatCard label="Total Players" value={players.length} icon="account-group" />
          <View style={{ width: 12 }} />
          <StatCard label="Coaches" value={coaches.length} icon="whistle" iconColor="#8B5CF6" />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Today's Attendance</Text>
        <View style={styles.row}>
          <StatCard label="Present Today" value={stats.presentToday} icon="check-circle" iconColor="#00D964" />
          <View style={{ width: 12 }} />
          <StatCard label="Absent Today" value={stats.absentToday} icon="close-circle" iconColor="#FF4545" />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>This Month — Finances</Text>
        <View style={styles.row}>
          <StatCard label="Fee Collected" value={`₹${(stats.monthlyFees / 1000).toFixed(0)}K`} icon="cash-multiple" iconColor="#00D964" />
          <View style={{ width: 12 }} />
          <StatCard label="Pending Fees" value={stats.pendingCount} icon="account-clock" iconColor="#FFB700" />
        </View>
        <View style={styles.row}>
          <StatCard label="Expenses" value={`₹${(stats.monthlyExpenses / 1000).toFixed(0)}K`} icon="receipt" iconColor="#FF4545" />
          <View style={{ width: 12 }} />
          <StatCard label="Net Income" value={`₹${(stats.netIncome / 1000).toFixed(0)}K`} icon="trending-up" iconColor={stats.netIncome >= 0 ? "#00D964" : "#FF4545"} />
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/reports")}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="chart-line" size={18} color="#000" />
            <Text style={styles.actionBtnText}>Reports & Charts</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}
            onPress={() => router.push("/settings")}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="database-export-outline" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Backup & Export</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "flex-end",
    justifyContent: "space-between", paddingHorizontal: 20,
    paddingBottom: 16, borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerText: {},
  academyName: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: 3 },
  subTitle: { fontSize: 11, fontFamily: "Inter_400Regular", letterSpacing: 1 },
  headerRight: { flexDirection: "row", gap: 8 },
  headerBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  reminderBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: 16, marginTop: 12, paddingHorizontal: 14,
    paddingVertical: 10, borderRadius: 10, borderWidth: 1,
  },
  reminderText: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium" },
  content: { padding: 20 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, textTransform: "uppercase", marginBottom: 12, marginTop: 4 },
  row: { flexDirection: "row", marginBottom: 4 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 8 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 14 },
  actionBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000" },
});
