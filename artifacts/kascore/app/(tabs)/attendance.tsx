import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { AttendanceEntry } from "@/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function formatDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function AttendanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { players, saveAttendance, getAttendanceForDate } = useApp();

  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return formatDate(d);
  });
  const [entries, setEntries] = useState<Record<string, "present" | "absent">>({});
  const [saved, setSaved] = useState(false);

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
    setEntries((prev) => ({
      ...prev,
      [playerId]: prev[playerId] === "present" ? "absent" : "present",
    }));
    setSaved(false);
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

  const presentCount = Object.values(entries).filter((v) => v === "present").length;
  const absentCount = Object.values(entries).filter((v) => v === "absent").length;

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Attendance</Text>
      </View>

      <View style={[styles.dateBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.navBtn}>
          <MaterialCommunityIcons name="chevron-left" size={26} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.dateCenter}>
          <Text style={[styles.dateText, { color: colors.foreground }]}>
            {DAYS[dateObj.getDay()]}, {dateObj.getDate()} {MONTHS[dateObj.getMonth()]}
          </Text>
          <Text style={[styles.yearText, { color: colors.mutedForeground }]}>
            {dateObj.getFullYear()}
          </Text>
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

      {players.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="run" size={48} color={colors.border} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Add players first to mark attendance
          </Text>
        </View>
      ) : (
        <FlatList
          data={players}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: (Platform.OS === "web" ? 84 : 70) + insets.bottom + 20 },
          ]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const status = entries[item.id] ?? "present";
            const isPresent = status === "present";
            return (
              <TouchableOpacity
                onPress={() => toggle(item.id)}
                style={[
                  styles.row,
                  {
                    backgroundColor: colors.card,
                    borderColor: isPresent ? colors.primary + "55" : colors.destructive + "55",
                  },
                ]}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.statusIndicator,
                    { backgroundColor: isPresent ? colors.primary : colors.destructive },
                  ]}
                />
                <Text style={[styles.playerName, { color: colors.foreground }]}>
                  {item.name}
                </Text>
                <Text style={[styles.batch, { color: colors.mutedForeground }]}>
                  #{item.jerseyNumber}
                </Text>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: isPresent ? colors.primary + "22" : colors.destructive + "22" },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: isPresent ? colors.primary : colors.destructive },
                    ]}
                  >
                    {isPresent ? "Present" : "Absent"}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {players.length > 0 ? (
        <View style={[styles.footer, { borderTopColor: colors.border, paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: saved ? colors.muted : colors.primary }]}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name={saved ? "check-all" : "content-save"}
              size={20}
              color={saved ? colors.primary : "#000"}
            />
            <Text style={[styles.saveBtnText, { color: saved ? colors.primary : "#000" }]}>
              {saved ? "Saved" : "Save Attendance"}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
  },
  dateBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
  },
  navBtn: {
    paddingHorizontal: 14,
  },
  dateCenter: {
    flex: 1,
    alignItems: "center",
  },
  dateText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  yearText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  statsRow: {
    flexDirection: "row",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    marginHorizontal: 16,
    marginTop: 10,
  },
  stat: {
    flex: 1,
    alignItems: "center",
  },
  statNum: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  statLbl: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  divider: {
    width: 1,
    height: "100%",
  },
  list: {
    padding: 16,
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  playerName: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  batch: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    maxWidth: 260,
  },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 14,
  },
  saveBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
