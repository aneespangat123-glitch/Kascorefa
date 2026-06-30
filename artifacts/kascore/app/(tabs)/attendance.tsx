import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { shareAttendanceCSV } from "@/utils/exportData";
import { AttendanceEntry } from "@/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function formatDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function AttendanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { players, attendanceRecords, saveAttendance, getAttendanceForDate } = useApp();
  const [selectedDate, setSelectedDate] = useState(() => formatDate(new Date()));
  const [entries, setEntries] = useState<Record<string, "present" | "absent">>({});
  const [saved, setSaved] = useState(false);
  const [exporting, setExporting] = useState(false);

  const dateObj = new Date(selectedDate + "T00:00:00");

  useEffect(() => {
    const record = getAttendanceForDate(selectedDate);
    if (record) {
      const map: Record<string, "present" | "absent"> = {};
      record.entries.forEach((e) => { map[e.playerId] = e.status; });
      setEntries(map);
    } else {
      const all: Record<string, "present" | "absent"> = {};
      players.forEach((p) => { all[p.id] = "present"; });
      setEntries(all);
    }
    setSaved(false);
  }, [selectedDate, players, getAttendanceForDate]);

  const changeDate = (delta: number) => {
    const d = new Date(selectedDate + "T00:00:00");
    d.setDate(d.getDate() + delta);
    setSelectedDate(formatDate(d));
  };

  const toggle = (playerId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEntries((prev) => ({ ...prev, [playerId]: prev[playerId] === "present" ? "absent" : "present" }));
    setSaved(false);
  };

  const markAll = (status: "present" | "absent") => {
    const all: Record<string, "present" | "absent"> = {};
    players.forEach((p) => { all[p.id] = status; });
    setEntries(all);
    setSaved(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSave = async () => {
    const entryList: AttendanceEntry[] = players.map((p) => ({
      playerId: p.id,
      status: entries[p.id] ?? "present",
    }));
    await saveAttendance(selectedDate, entryList);
    setSaved(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleExport = async () => {
    if (!attendanceRecords.length) { Alert.alert("No attendance records to export"); return; }
    setExporting(true);
    try { await shareAttendanceCSV(attendanceRecords, players); }
    catch (e) { Alert.alert("Export failed", String(e)); }
    finally { setExporting(false); }
  };

  const presentCount = Object.values(entries).filter((v) => v === "present").length;
  const absentCount = Object.values(entries).filter((v) => v === "absent").length;
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <AcademyLogo size={28} />
          <Text style={[styles.title, { color: colors.foreground }]}>Attendance</Text>
        </View>
        <TouchableOpacity
          onPress={handleExport}
          disabled={exporting}
          style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <MaterialCommunityIcons name="microsoft-excel" size={18} color="#4B9CD3" />
        </TouchableOpacity>
      </View>

      <View style={[styles.dateBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.navBtn}>
          <MaterialCommunityIcons name="chevron-left" size={26} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.dateCenter}>
          <Text style={[styles.dateText, { color: colors.foreground }]}>
            {DAYS[dateObj.getDay()]}, {dateObj.getDate()} {MONTHS[dateObj.getMonth()]}
          </Text>
          <Text style={[styles.yearText, { color: colors.mutedForeground }]}>{dateObj.getFullYear()}</Text>
        </View>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.navBtn}>
          <MaterialCommunityIcons name="chevron-right" size={26} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.statsRow, { borderBottomColor: colors.border }]}>
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: colors.primary }]}>{presentCount}</Text>
          <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Present</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: colors.destructive }]}>{absentCount}</Text>
          <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Absent</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: colors.mutedForeground }]}>{players.length}</Text>
          <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Total</Text>
        </View>
      </View>

      {players.length > 0 && (
        <View style={[styles.quickRow, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => markAll("present")} style={[styles.quickBtn, { borderColor: colors.primary + "55" }]}>
            <MaterialCommunityIcons name="check-all" size={14} color={colors.primary} />
            <Text style={[styles.quickBtnText, { color: colors.primary }]}>Mark All Present</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => markAll("absent")} style={[styles.quickBtn, { borderColor: colors.destructive + "55" }]}>
            <MaterialCommunityIcons name="close-circle-outline" size={14} color={colors.destructive} />
            <Text style={[styles.quickBtnText, { color: colors.destructive }]}>Mark All Absent</Text>
          </TouchableOpacity>
        </View>
      )}

      {players.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="run" size={48} color={colors.border} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Add players first to mark attendance</Text>
        </View>
      ) : (
        <FlatList
          data={players}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: (Platform.OS === "web" ? 84 : 70) + insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const status = entries[item.id] ?? "present";
            const isPresent = status === "present";
            return (
              <TouchableOpacity
                onPress={() => toggle(item.id)}
                style={[styles.playerRow, { backgroundColor: colors.card, borderColor: isPresent ? colors.primary + "55" : colors.destructive + "55" }]}
                activeOpacity={0.75}
              >
                <View style={[styles.statusDot, { backgroundColor: isPresent ? colors.primary : colors.destructive }]} />
                <Text style={[styles.playerName, { color: colors.foreground }]}>{item.name}</Text>
                <Text style={[styles.batch, { color: colors.mutedForeground }]}>{item.batch} • #{item.jerseyNumber}</Text>
                <View style={[styles.badge, { backgroundColor: isPresent ? colors.primary + "22" : colors.destructive + "22" }]}>
                  <Text style={[styles.badgeText, { color: isPresent ? colors.primary : colors.destructive }]}>
                    {isPresent ? "Present" : "Absent"}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {players.length > 0 && (
        <View style={[styles.footer, { borderTopColor: colors.border, paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: saved ? colors.muted : colors.primary }]}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name={saved ? "check-all" : "content-save"} size={20} color={saved ? colors.primary : "#000"} />
            <Text style={[styles.saveBtnText, { color: saved ? colors.primary : "#000" }]}>
              {saved ? "Saved" : "Save Attendance"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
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
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  iconBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  dateBar: {
    flexDirection: "row", alignItems: "center", marginHorizontal: 16,
    marginTop: 14, borderRadius: 14, borderWidth: 1, paddingVertical: 10,
  },
  navBtn: { paddingHorizontal: 14 },
  dateCenter: { flex: 1, alignItems: "center" },
  dateText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  yearText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statsRow: {
    flexDirection: "row", paddingVertical: 14, paddingHorizontal: 16,
    borderBottomWidth: 1, marginHorizontal: 16, marginTop: 10,
  },
  stat: { flex: 1, alignItems: "center" },
  statNum: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLbl: { fontSize: 12, fontFamily: "Inter_400Regular" },
  divider: { width: 1, height: "100%" },
  quickRow: {
    flexDirection: "row", gap: 10, paddingHorizontal: 16,
    paddingVertical: 10, borderBottomWidth: 1,
  },
  quickBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
  },
  quickBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  list: { padding: 16, gap: 8 },
  playerRow: {
    flexDirection: "row", alignItems: "center", borderRadius: 12,
    borderWidth: 1, padding: 14, gap: 12,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  playerName: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  batch: { fontSize: 12, fontFamily: "Inter_400Regular" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", maxWidth: 260 },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 1 },
  saveBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, height: 52, borderRadius: 14,
  },
  saveBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
