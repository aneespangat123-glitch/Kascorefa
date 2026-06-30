import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as Print from "expo-print";
import { router } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useMemo, useState } from "react";
import {
  Alert,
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
const MONTHS_FULL = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { players, feePayments, expenses, attendanceRecords, coaches } = useApp();
  const [exporting, setExporting] = useState(false);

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

  const exportPDF = async () => {
    if (Platform.OS === "web") { Alert.alert("PDF export not supported on web"); return; }
    setExporting(true);
    try {
      const rows = (arr: { label: string; value: number }[]) =>
        arr.map((r) => `<tr><td>${r.label}</td><td>₹${r.value.toLocaleString()}</td></tr>`).join("");

      const playerRows = players
        .map((p) => `<tr><td>${p.name}</td><td>${p.batch}</td><td>#${p.jerseyNumber}</td><td>${p.dateOfBirth}</td></tr>`)
        .join("");

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8"/>
          <style>
            body { font-family: Arial, sans-serif; color: #111; margin: 20px; }
            h1 { color: #00C853; font-size: 26px; margin-bottom: 4px; }
            h2 { color: #00C853; font-size: 16px; margin-top: 20px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
            p { margin: 2px 0; font-size: 13px; color: #555; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
            th { background: #00C853; color: #fff; padding: 6px 10px; text-align: left; }
            td { padding: 5px 10px; border-bottom: 1px solid #eee; }
            tr:nth-child(even) td { background: #f9f9f9; }
            .summary-box { display: inline-block; border: 1px solid #ccc; border-radius: 8px; padding: 10px 16px; margin: 6px; min-width: 130px; text-align: center; }
            .summary-num { font-size: 20px; font-weight: bold; color: #00C853; }
            .summary-lbl { font-size: 11px; color: #777; }
          </style>
        </head>
        <body>
          <h1>KASCORE Soccer Academy</h1>
          <p>Annual Report — ${thisYear}</p>
          <p>Generated on: ${now.toDateString()}</p>

          <h2>Financial Summary</h2>
          <div>
            <div class="summary-box">
              <div class="summary-num">₹${totalFees.toLocaleString()}</div>
              <div class="summary-lbl">Total Fees Collected</div>
            </div>
            <div class="summary-box">
              <div class="summary-num" style="color:#e53935">₹${totalExpenses.toLocaleString()}</div>
              <div class="summary-lbl">Total Expenses</div>
            </div>
            <div class="summary-box">
              <div class="summary-num" style="color:${netIncome >= 0 ? "#00C853" : "#e53935"}">₹${Math.abs(netIncome).toLocaleString()}</div>
              <div class="summary-lbl">Net ${netIncome >= 0 ? "Profit" : "Loss"}</div>
            </div>
          </div>

          <h2>Monthly Fee Collection</h2>
          <table>
            <tr><th>Month</th><th>Amount</th></tr>
            ${rows(feeByMonth)}
          </table>

          <h2>Monthly Expenses</h2>
          <table>
            <tr><th>Month</th><th>Amount</th></tr>
            ${rows(expenseByMonth)}
          </table>

          <h2>Players (${players.length} registered)</h2>
          <table>
            <tr><th>Name</th><th>Batch</th><th>Jersey</th><th>Date of Birth</th></tr>
            ${playerRows}
          </table>

          <h2>Coaches (${coaches.length})</h2>
          <table>
            <tr><th>Name</th><th>Specialization</th><th>Salary</th></tr>
            ${coaches.map((c) => `<tr><td>${c.name}</td><td>${c.specialization}</td><td>₹${c.salary.toLocaleString()}/mo</td></tr>`).join("")}
          </table>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html, base64: false });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Save Report PDF" });
    } catch (e) {
      Alert.alert("Export failed", String(e));
    } finally {
      setExporting(false);
    }
  };

  const exportCSV = async () => {
    if (Platform.OS === "web") { Alert.alert("CSV export not supported on web"); return; }
    setExporting(true);
    try {
      const lines: string[] = [];

      lines.push("KASCORE Soccer Academy — Export " + thisYear);
      lines.push("");

      lines.push("=== PLAYERS ===");
      lines.push("Name,Batch,Jersey,DOB,Parent,Phone");
      players.forEach((p) => {
        lines.push(`"${p.name}","${p.batch}","${p.jerseyNumber}","${p.dateOfBirth}","${p.parentName}","${p.phone}"`);
      });
      lines.push("");

      lines.push("=== FEE PAYMENTS ===");
      lines.push("Player,Month,Year,Amount,Method,Date,Notes");
      feePayments.forEach((f) => {
        lines.push(`"${f.playerName}","${MONTHS_FULL[f.month - 1]}","${f.year}","${f.amount}","${f.paymentMethod}","${f.paidDate}","${f.notes ?? ""}"`);
      });
      lines.push("");

      lines.push("=== EXPENSES ===");
      lines.push("Title,Category,Amount,Date,Notes");
      expenses.forEach((e) => {
        lines.push(`"${e.title}","${e.category}","${e.amount}","${e.date}","${e.notes ?? ""}"`);
      });
      lines.push("");

      lines.push("=== COACHES ===");
      lines.push("Name,Specialization,Salary,Phone,Joining Date");
      coaches.forEach((c) => {
        lines.push(`"${c.name}","${c.specialization}","${c.salary}","${c.phone}","${c.joiningDate}"`);
      });

      const csv = lines.join("\n");
      const path = FileSystem.documentDirectory + `kascore_report_${thisYear}.csv`;
      await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });
      await Sharing.shareAsync(path, { mimeType: "text/csv", dialogTitle: "Save Report CSV" });
    } catch (e) {
      Alert.alert("Export failed", String(e));
    } finally {
      setExporting(false);
    }
  };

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
              ₹{(totalFees / 1000).toFixed(0)}K
            </Text>
            <Text style={[styles.sumLbl, { color: colors.mutedForeground }]}>Total Fees</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sumNum, { color: colors.destructive }]}>
              ₹{(totalExpenses / 1000).toFixed(0)}K
            </Text>
            <Text style={[styles.sumLbl, { color: colors.mutedForeground }]}>Total Expenses</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sumNum, { color: netIncome >= 0 ? colors.primary : colors.destructive }]}>
              ₹{(Math.abs(netIncome) / 1000).toFixed(0)}K
            </Text>
            <Text style={[styles.sumLbl, { color: colors.mutedForeground }]}>Net {netIncome >= 0 ? "Profit" : "Loss"}</Text>
          </View>
        </View>

        <View style={[styles.playerStat, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.playerStatNum, { color: colors.primary }]}>{players.length}</Text>
          <Text style={[styles.playerStatLbl, { color: colors.mutedForeground }]}>Total Registered Players</Text>
        </View>

        <View style={styles.exportRow}>
          <TouchableOpacity
            style={[styles.exportBtn, { backgroundColor: "#1a472a", borderColor: colors.primary }]}
            onPress={exportPDF}
            disabled={exporting}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="file-pdf-box" size={20} color={colors.primary} />
            <Text style={[styles.exportBtnText, { color: colors.primary }]}>
              {exporting ? "Exporting..." : "Export PDF"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.exportBtn, { backgroundColor: "#1a2a47", borderColor: "#4B9CD3" }]}
            onPress={exportCSV}
            disabled={exporting}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="microsoft-excel" size={20} color="#4B9CD3" />
            <Text style={[styles.exportBtnText, { color: "#4B9CD3" }]}>
              {exporting ? "Exporting..." : "Export Excel"}
            </Text>
          </TouchableOpacity>
        </View>

        <BarChart
          data={feeByMonth}
          title="Monthly Fee Collection (₹)"
          height={160}
        />

        <BarChart
          data={expenseByMonth}
          title="Monthly Expenses (₹)"
          height={160}
        />

        <BarChart
          data={netByMonth}
          title="Monthly Net Income (₹)"
          height={160}
        />

        {expenseByCategory.length > 0 && (
          <BarChart
            data={expenseByCategory}
            title="Expenses by Category (₹)"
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
  exportRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  exportBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, height: 48, borderRadius: 12, borderWidth: 1,
  },
  exportBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  bottomPad: { height: 40 },
});
