import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert, FlatList, Modal, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { ExpenseCard } from "@/components/ExpenseCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { shareExpensesCSV } from "@/utils/exportData";
import { Expense } from "@/types";

const CATEGORIES: Expense["category"][] = ["equipment","maintenance","salary","utilities","other"];

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

type ExpenseForm = { title: string; amount: string; category: Expense["category"]; date: string; notes: string; };
const emptyForm = (): ExpenseForm => ({ title: "", amount: "", category: "equipment", date: today(), notes: "" });

export default function ExpensesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { expenses, addExpense, updateExpense, deleteExpense } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);
  const [form, setForm] = useState<ExpenseForm>(emptyForm());
  const [exporting, setExporting] = useState(false);

  const now = new Date();
  const totalMonth = useMemo(
    () => expenses.filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, e) => s + e.amount, 0),
    [expenses]
  );

  const openAdd = () => { setEditExpense(null); setForm(emptyForm()); setModalVisible(true); };
  const openEdit = (expense: Expense) => {
    setEditExpense(expense);
    setForm({ title: expense.title, amount: String(expense.amount), category: expense.category, date: expense.date, notes: expense.notes ?? "" });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { Alert.alert("Enter expense title"); return; }
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) { Alert.alert("Enter a valid amount"); return; }
    const data = { title: form.title.trim(), amount: Number(form.amount), category: form.category, date: form.date, notes: form.notes.trim() || undefined };
    if (editExpense) await updateExpense({ ...editExpense, ...data });
    else await addExpense(data);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Expense", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteExpense(id) },
    ]);
  };

  const handleExport = async () => {
    if (!expenses.length) { Alert.alert("No expenses to export"); return; }
    setExporting(true);
    try { await shareExpensesCSV(expenses); }
    catch (e) { Alert.alert("Export failed", String(e)); }
    finally { setExporting(false); }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <AcademyLogo size={28} />
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>Expenses</Text>
            <Text style={[styles.monthTotal, { color: colors.destructive }]}>This month: ₹{totalMonth.toLocaleString()}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={handleExport} disabled={exporting}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons name="microsoft-excel" size={18} color="#4B9CD3" />
          </TouchableOpacity>
          <TouchableOpacity onPress={openAdd} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
            <Feather name="plus" size={20} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={[...expenses].sort((a, b) => b.date.localeCompare(a.date))}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExpenseCard expense={item} onEdit={() => openEdit(item)} onDelete={() => handleDelete(item.id)} />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: (Platform.OS === "web" ? 84 : 70) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!expenses.length}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="trending-down" size={48} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No expenses recorded yet</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>{editExpense ? "Edit Expense" : "Add Expense"}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Feather name="x" size={22} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Title</Text>
              <TextInput
                style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
                placeholder="e.g. Football kits purchase" placeholderTextColor={colors.mutedForeground}
                value={form.title} onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
              />

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Amount (₹)</Text>
              <TextInput
                style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
                placeholder="e.g. 15000" placeholderTextColor={colors.mutedForeground}
                value={form.amount} onChangeText={(v) => setForm((f) => ({ ...f, amount: v }))} keyboardType="numeric"
              />

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Date (YYYY-MM-DD)</Text>
              <TextInput
                style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
                placeholder="e.g. 2024-06-01" placeholderTextColor={colors.mutedForeground}
                value={form.date} onChangeText={(v) => setForm((f) => ({ ...f, date: v }))}
              />

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Category</Text>
              <View style={styles.catRow}>
                {CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c} onPress={() => setForm((f) => ({ ...f, category: c }))}
                    style={[styles.catChip, {
                      backgroundColor: form.category === c ? colors.primary : colors.input,
                      borderColor: form.category === c ? colors.primary : colors.border,
                    }]}
                  >
                    <Text style={{ color: form.category === c ? "#000" : colors.foreground, fontSize: 12, fontFamily: "Inter_500Medium" }}>
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Notes (optional)</Text>
              <TextInput
                style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
                placeholder="Additional details..." placeholderTextColor={colors.mutedForeground}
                value={form.notes} onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
              />

              <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
                <Text style={styles.submitText}>{editExpense ? "Save Changes" : "Add Expense"}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
  monthTotal: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 1 },
  iconBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  addBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  list: { padding: 16 },
  empty: { alignItems: "center", marginTop: 60, gap: 14 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalBox: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 24, gap: 10 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  textInput: { height: 48, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 4 },
  catRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 4 },
  catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  submitBtn: { height: 52, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 8 },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000" },
});
