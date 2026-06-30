import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert, FlatList, Modal, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { FeeCard } from "@/components/FeeCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { shareFeesCSV } from "@/utils/exportData";
import { FeePayment } from "@/types";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PAYMENT_METHODS: FeePayment["paymentMethod"][] = ["cash","bank","upi","other"];

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

export default function FeesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { players, feePayments, addFeePayment, deleteFeePayment } = useApp();

  const now = new Date();
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1);
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  const [modalVisible, setModalVisible] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [form, setForm] = useState({
    playerId: "", amount: "", paymentMethod: "cash" as FeePayment["paymentMethod"], notes: "",
  });

  const monthPayments = useMemo(
    () => feePayments.filter((f) => f.month === filterMonth && f.year === filterYear),
    [feePayments, filterMonth, filterYear]
  );

  const totalCollected = monthPayments.reduce((s, f) => s + f.amount, 0);
  const paidIds = new Set(monthPayments.map((f) => f.playerId));
  const unpaidPlayers = players.filter((p) => !paidIds.has(p.id));

  const openModal = (playerId?: string) => {
    setForm({ playerId: playerId ?? "", amount: "", paymentMethod: "cash", notes: "" });
    setModalVisible(true);
  };

  const handleAdd = async () => {
    if (!form.playerId) { Alert.alert("Select a player"); return; }
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      Alert.alert("Enter a valid amount"); return;
    }
    const player = players.find((p) => p.id === form.playerId);
    if (!player) return;
    await addFeePayment({
      playerId: form.playerId, playerName: player.name,
      amount: Number(form.amount), month: filterMonth, year: filterYear,
      paidDate: today(), paymentMethod: form.paymentMethod,
      notes: form.notes.trim() || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Payment", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteFeePayment(id) },
    ]);
  };

  const prevMonth = () => {
    if (filterMonth === 1) { setFilterMonth(12); setFilterYear((y) => y - 1); }
    else setFilterMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (filterMonth === 12) { setFilterMonth(1); setFilterYear((y) => y + 1); }
    else setFilterMonth((m) => m + 1);
  };

  const handleExport = async () => {
    if (!feePayments.length) { Alert.alert("No fee records to export"); return; }
    setExporting(true);
    try { await shareFeesCSV(feePayments); }
    catch (e) { Alert.alert("Export failed", String(e)); }
    finally { setExporting(false); }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <AcademyLogo size={28} />
          <Text style={[styles.title, { color: colors.foreground }]}>Fees</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={handleExport} disabled={exporting}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons name="microsoft-excel" size={18} color="#4B9CD3" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openModal()} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
            <Feather name="plus" size={20} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.monthBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <TouchableOpacity onPress={prevMonth}>
          <MaterialCommunityIcons name="chevron-left" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.monthText, { color: colors.foreground }]}>
          {MONTHS[filterMonth - 1]} {filterYear}
        </Text>
        <TouchableOpacity onPress={nextMonth}>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryNum, { color: colors.primary }]}>₹{totalCollected.toLocaleString()}</Text>
          <Text style={[styles.summaryLbl, { color: colors.mutedForeground }]}>Collected</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryNum, { color: "#FFB700" }]}>{unpaidPlayers.length}</Text>
          <Text style={[styles.summaryLbl, { color: colors.mutedForeground }]}>Pending</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryNum, { color: colors.mutedForeground }]}>{monthPayments.length}</Text>
          <Text style={[styles.summaryLbl, { color: colors.mutedForeground }]}>Paid</Text>
        </View>
      </View>

      {unpaidPlayers.length > 0 && (
        <View style={styles.unpaidSection}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Pending Payments</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.unpaidRow}>
            {unpaidPlayers.map((p) => (
              <TouchableOpacity
                key={p.id} onPress={() => openModal(p.id)}
                style={[styles.unpaidChip, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Text style={[styles.unpaidName, { color: colors.foreground }]}>{p.name}</Text>
                <MaterialCommunityIcons name="plus-circle" size={16} color={colors.primary} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <Text style={[styles.sectionLabel, { color: colors.mutedForeground, paddingHorizontal: 16 }]}>
        Payment History
      </Text>

      <FlatList
        data={monthPayments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <FeeCard payment={item} onDelete={() => handleDelete(item.id)} />}
        contentContainerStyle={[styles.list, { paddingBottom: (Platform.OS === "web" ? 84 : 70) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!monthPayments.length}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialCommunityIcons name="cash-multiple" size={48} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No payments this month</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>Record Payment</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Player</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playerPicker}>
              {players.map((p) => (
                <TouchableOpacity
                  key={p.id} onPress={() => setForm((f) => ({ ...f, playerId: p.id }))}
                  style={[styles.playerChip, {
                    backgroundColor: form.playerId === p.id ? colors.primary : colors.input,
                    borderColor: form.playerId === p.id ? colors.primary : colors.border,
                  }]}
                >
                  <Text style={[styles.playerChipText, { color: form.playerId === p.id ? "#000" : colors.foreground }]}>
                    {p.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Amount (₹)</Text>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="e.g. 2500" placeholderTextColor={colors.mutedForeground}
              value={form.amount} onChangeText={(v) => setForm((f) => ({ ...f, amount: v }))}
              keyboardType="numeric"
            />

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Payment Method</Text>
            <View style={styles.methodRow}>
              {PAYMENT_METHODS.map((m) => (
                <TouchableOpacity
                  key={m} onPress={() => setForm((f) => ({ ...f, paymentMethod: m }))}
                  style={[styles.methodChip, {
                    backgroundColor: form.paymentMethod === m ? colors.primary : colors.input,
                    borderColor: form.paymentMethod === m ? colors.primary : colors.border,
                  }]}
                >
                  <Text style={[styles.methodText, { color: form.paymentMethod === m ? "#000" : colors.foreground }]}>
                    {m.charAt(0).toUpperCase() + m.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Notes (optional)</Text>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="e.g. Partial payment" placeholderTextColor={colors.mutedForeground}
              value={form.notes} onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
            />

            <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.primary }]} onPress={handleAdd}>
              <Text style={styles.submitText}>Record Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerRight: { flexDirection: "row", gap: 8 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  iconBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  addBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  monthBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: 16, marginTop: 14, borderRadius: 12, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14 },
  monthText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  summaryRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, marginTop: 12 },
  summaryCard: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 12, alignItems: "center" },
  summaryNum: { fontSize: 18, fontFamily: "Inter_700Bold" },
  summaryLbl: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  unpaidSection: { marginTop: 14 },
  sectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8, marginTop: 14 },
  unpaidRow: { paddingHorizontal: 16, gap: 8 },
  unpaidChip: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  unpaidName: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  empty: { alignItems: "center", marginTop: 40, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalBox: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 24, gap: 8 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, marginBottom: 4 },
  playerPicker: { marginBottom: 4 },
  playerChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, marginRight: 8 },
  playerChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  textInput: { height: 48, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 4 },
  methodRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 4 },
  methodChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  methodText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  submitBtn: { height: 52, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 8 },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000" },
});
