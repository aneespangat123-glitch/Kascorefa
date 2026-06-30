import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert, FlatList, Modal, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { CoachCard } from "@/components/CoachCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { shareCoachesCSV } from "@/utils/exportData";
import { Coach } from "@/types";

const SPECIALIZATIONS = ["Head Coach","Assistant Coach","Goalkeeper Coach","Fitness Coach","Youth Coach"];

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

type CoachForm = { name: string; phone: string; specialization: string; salary: string; joiningDate: string; };
const emptyForm = (): CoachForm => ({ name: "", phone: "", specialization: "Head Coach", salary: "", joiningDate: today() });

export default function CoachesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { coaches, addCoach, updateCoach, deleteCoach } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [editCoach, setEditCoach] = useState<Coach | null>(null);
  const [form, setForm] = useState<CoachForm>(emptyForm());
  const [exporting, setExporting] = useState(false);

  const openAdd = () => { setEditCoach(null); setForm(emptyForm()); setModalVisible(true); };
  const openEdit = (coach: Coach) => {
    setEditCoach(coach);
    setForm({ name: coach.name, phone: coach.phone, specialization: coach.specialization, salary: String(coach.salary), joiningDate: coach.joiningDate });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { Alert.alert("Enter coach name"); return; }
    if (!form.salary || isNaN(Number(form.salary))) { Alert.alert("Enter a valid salary"); return; }
    if (editCoach) {
      await updateCoach({ ...editCoach, name: form.name.trim(), phone: form.phone.trim(), specialization: form.specialization, salary: Number(form.salary), joiningDate: form.joiningDate });
    } else {
      await addCoach({ name: form.name.trim(), phone: form.phone.trim(), specialization: form.specialization, salary: Number(form.salary), joiningDate: form.joiningDate });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert("Remove Coach", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => deleteCoach(id) },
    ]);
  };

  const handleExport = async () => {
    if (!coaches.length) { Alert.alert("No coaches to export"); return; }
    setExporting(true);
    try { await shareCoachesCSV(coaches); }
    catch (e) { Alert.alert("Export failed", String(e)); }
    finally { setExporting(false); }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <AcademyLogo size={28} />
          <Text style={[styles.title, { color: colors.foreground }]}>Coaches</Text>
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
        data={coaches}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <CoachCard coach={item} onEdit={() => openEdit(item)} onDelete={() => handleDelete(item.id)} />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: (Platform.OS === "web" ? 84 : 70) + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!coaches.length}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={48} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No coaches yet. Add your coaching staff.</Text>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView>
            <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>{editCoach ? "Edit Coach" : "Add Coach"}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Feather name="x" size={22} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>

              {[
                { label: "Full Name", key: "name", placeholder: "e.g. Ravi Kumar", kb: "default" },
                { label: "Phone", key: "phone", placeholder: "e.g. 9876543210", kb: "phone-pad" },
                { label: "Monthly Salary (₹)", key: "salary", placeholder: "e.g. 30000", kb: "numeric" },
                { label: "Joining Date (YYYY-MM-DD)", key: "joiningDate", placeholder: "e.g. 2024-01-01", kb: "default" },
              ].map(({ label, key, placeholder, kb }) => (
                <View key={key}>
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
                  <TextInput
                    style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
                    placeholder={placeholder} placeholderTextColor={colors.mutedForeground}
                    value={form[key as keyof CoachForm]}
                    onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
                    keyboardType={kb as any}
                  />
                </View>
              ))}

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Specialization</Text>
              <View style={styles.specRow}>
                {SPECIALIZATIONS.map((s) => (
                  <TouchableOpacity
                    key={s} onPress={() => setForm((f) => ({ ...f, specialization: s }))}
                    style={[styles.specChip, {
                      backgroundColor: form.specialization === s ? colors.primary : colors.input,
                      borderColor: form.specialization === s ? colors.primary : colors.border,
                    }]}
                  >
                    <Text style={{ color: form.specialization === s ? "#000" : colors.foreground, fontSize: 12, fontFamily: "Inter_500Medium" }}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
                <Text style={styles.submitText}>{editCoach ? "Save Changes" : "Add Coach"}</Text>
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
  iconBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  addBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  list: { padding: 16 },
  empty: { alignItems: "center", marginTop: 60, gap: 14 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", maxWidth: 260 },
  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalBox: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 24, gap: 10 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  textInput: { height: 48, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 4 },
  specRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 4 },
  specChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  submitBtn: { height: 52, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 8 },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000" },
});
