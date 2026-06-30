import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Alert, FlatList, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { PlayerCard } from "@/components/PlayerCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { sharePlayersCSV } from "@/utils/exportData";
import { Player } from "@/types";

const BATCHES = ["All", "Junior", "Senior"];

export default function PlayersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { players } = useApp();
  const [search, setSearch] = useState("");
  const [activeBatch, setActiveBatch] = useState("All");
  const [exporting, setExporting] = useState(false);

  const filtered = useMemo(() => {
    let result = players;
    if (activeBatch !== "All") result = result.filter((p) => p.batch === activeBatch);
    const q = search.toLowerCase();
    if (q) {
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.batch.toLowerCase().includes(q) ||
          p.jerseyNumber.includes(q) ||
          p.parentName.toLowerCase().includes(q)
      );
    }
    return result;
  }, [players, search, activeBatch]);

  const handleExport = async () => {
    if (!players.length) { Alert.alert("No players to export"); return; }
    setExporting(true);
    try { await sharePlayersCSV(players); } catch (e) { Alert.alert("Export failed", String(e)); }
    finally { setExporting(false); }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const renderItem = ({ item }: { item: Player }) => (
    <PlayerCard player={item} onPress={() => router.push(`/player/${item.id}`)} />
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <AcademyLogo size={28} />
          <Text style={[styles.title, { color: colors.foreground }]}>Players</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={handleExport}
            disabled={exporting}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons name="microsoft-excel" size={18} color="#4B9CD3" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/player/add")}
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
          >
            <Feather name="plus" size={20} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.searchWrap, { borderColor: colors.border, backgroundColor: colors.input }]}>
        <Feather name="search" size={16} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          placeholder="Search by name, jersey, parent..."
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Feather name="x" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.filterRow}>
        {BATCHES.map((b) => (
          <TouchableOpacity
            key={b}
            onPress={() => setActiveBatch(b)}
            style={[
              styles.filterChip,
              {
                backgroundColor: activeBatch === b ? colors.primary : colors.card,
                borderColor: activeBatch === b ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[styles.filterChipText, { color: activeBatch === b ? "#000" : colors.mutedForeground }]}>
              {b}{b !== "All" ? ` (${players.filter(p => p.batch === b).length})` : ` (${players.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: (Platform.OS === "web" ? 84 : 70) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={48} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {search || activeBatch !== "All" ? "No players match your filter" : "No players yet. Tap + to add your first player."}
            </Text>
          </View>
        }
      />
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
  headerRight: { flexDirection: "row", gap: 8 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  iconBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  addBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    margin: 16, marginBottom: 8, paddingHorizontal: 14, height: 46, borderRadius: 12, borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginBottom: 4 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  filterChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 16, paddingTop: 8 },
  empty: { alignItems: "center", marginTop: 60, gap: 14 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", maxWidth: 260 },
});
