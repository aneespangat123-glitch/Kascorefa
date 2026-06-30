import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { router } from "expo-router";
import React, { useState } from "react";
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
import { AcademyLogo } from "@/components/AcademyLogo";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { exportAllData, restoreAllData, players, feePayments, expenses } = useApp();
  const [busy, setBusy] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleBackup = async () => {
    if (Platform.OS === "web") { Alert.alert("Backup not supported on web"); return; }
    setBusy(true);
    try {
      const data = exportAllData();
      const json = JSON.stringify(data, null, 2);
      const ts = new Date().toISOString().replace(/[:.]/g, "-").substring(0, 19);
      const path = FileSystem.documentDirectory + `kascore_backup_${ts}.json`;
      await FileSystem.writeAsStringAsync(path, json, { encoding: FileSystem.EncodingType.UTF8 });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(path, { mimeType: "application/json", dialogTitle: "Save Backup File" });
      } else {
        Alert.alert("Backup Saved", `File saved to:\n${path}`);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Backup Failed", String(e));
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    if (Platform.OS === "web") { Alert.alert("Restore not supported on web"); return; }
    Alert.alert(
      "Restore Data",
      "This will REPLACE all current data with the backup file. This cannot be undone. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Choose File",
          onPress: async () => {
            setBusy(true);
            try {
              const result = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true });
              if (result.canceled || !result.assets?.[0]) { setBusy(false); return; }
              const content = await FileSystem.readAsStringAsync(result.assets[0].uri);
              const data = JSON.parse(content);
              if (!data.version || !data.players) {
                Alert.alert("Invalid File", "This does not look like a valid KASCORE backup file.");
                setBusy(false);
                return;
              }
              await restoreAllData(data);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert("Restored!", `Successfully restored:\n• ${data.players?.length ?? 0} players\n• ${data.feePayments?.length ?? 0} fee records\n• ${data.expenses?.length ?? 0} expenses`);
            } catch (e) {
              Alert.alert("Restore Failed", String(e));
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const now = new Date();
  const thisMonth = now.getMonth() + 1;
  const thisYear = now.getFullYear();
  const paidIds = new Set(feePayments.filter(f => f.month === thisMonth && f.year === thisYear).map(f => f.playerId));
  const pendingCount = players.filter(p => !paidIds.has(p.id)).length;
  const totalMonthFees = feePayments.filter(f => f.month === thisMonth && f.year === thisYear).reduce((s, f) => s + f.amount, 0);
  const totalExpenses = expenses.filter(e => { const d = new Date(e.date); return d.getMonth() + 1 === thisMonth && d.getFullYear() === thisYear; }).reduce((s, e) => s + e.amount, 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <AcademyLogo size={26} />
          <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>This Month Summary</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNum, { color: colors.primary }]}>{players.length}</Text>
              <Text style={[styles.summaryLbl, { color: colors.mutedForeground }]}>Players</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNum, { color: "#FFB700" }]}>{pendingCount}</Text>
              <Text style={[styles.summaryLbl, { color: colors.mutedForeground }]}>Fee Pending</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNum, { color: colors.primary }]}>₹{(totalMonthFees / 1000).toFixed(0)}K</Text>
              <Text style={[styles.summaryLbl, { color: colors.mutedForeground }]}>Collected</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNum, { color: colors.destructive }]}>₹{(totalExpenses / 1000).toFixed(0)}K</Text>
              <Text style={[styles.summaryLbl, { color: colors.mutedForeground }]}>Expenses</Text>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DATA BACKUP & RESTORE</Text>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TouchableOpacity
            style={styles.row}
            onPress={handleBackup}
            disabled={busy}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: colors.primary + "22" }]}>
              <MaterialCommunityIcons name="cloud-upload-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: colors.foreground }]}>Export Backup</Text>
              <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>Save all data to a JSON file</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <TouchableOpacity
            style={styles.row}
            onPress={handleRestore}
            disabled={busy}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: "#3B82F6" + "22" }]}>
              <MaterialCommunityIcons name="cloud-download-outline" size={22} color="#3B82F6" />
            </View>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowTitle, { color: colors.foreground }]}>Restore Backup</Text>
              <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>Load data from a backup file</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {pendingCount > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>FEE REMINDERS</Text>
            <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.row}>
                <View style={[styles.iconCircle, { backgroundColor: "#FFB700" + "22" }]}>
                  <MaterialCommunityIcons name="bell-alert-outline" size={22} color="#FFB700" />
                </View>
                <View style={styles.rowInfo}>
                  <Text style={[styles.rowTitle, { color: colors.foreground }]}>
                    {pendingCount} player{pendingCount > 1 ? "s" : ""} pending this month
                  </Text>
                  <Text style={[styles.rowSub, { color: "#FFB700" }]}>Go to Fees tab to collect</Text>
                </View>
              </View>
            </View>
          </>
        )}

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ABOUT</Text>
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.aboutRow}>
            <AcademyLogo size={44} />
            <View style={styles.aboutInfo}>
              <Text style={[styles.aboutName, { color: colors.primary }]}>KASCORE</Text>
              <Text style={[styles.aboutSub, { color: colors.mutedForeground }]}>Soccer Academy Manager</Text>
              <Text style={[styles.aboutVersion, { color: colors.mutedForeground }]}>Version 1.0.0</Text>
            </View>
          </View>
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
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  content: { padding: 20, gap: 8 },
  summaryCard: {
    borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 8,
  },
  sectionTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 12 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryItem: { alignItems: "center" },
  summaryNum: { fontSize: 18, fontFamily: "Inter_700Bold" },
  summaryLbl: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2 },
  sectionLabel: {
    fontSize: 11, fontFamily: "Inter_600SemiBold",
    letterSpacing: 1, marginTop: 12, marginBottom: 6,
  },
  section: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  iconCircle: { width: 42, height: 42, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 15, fontFamily: "Inter_500Medium" },
  rowSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  divider: { height: 1, marginHorizontal: 16 },
  aboutRow: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  aboutInfo: { gap: 2 },
  aboutName: { fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: 2 },
  aboutSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  aboutVersion: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
});
