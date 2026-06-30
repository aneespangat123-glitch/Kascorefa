import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert, Image, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const BATCHES = ["Junior", "Senior"];

function getAge(dob: string): number {
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export default function PlayerDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { players, updatePlayer, deletePlayer } = useApp();

  const player = players.find((p) => p.id === id);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: "", dateOfBirth: "", parentName: "", phone: "",
    address: "", batch: "", jerseyNumber: "", photoUri: "",
  });

  useEffect(() => {
    if (player) {
      setForm({
        name: player.name, dateOfBirth: player.dateOfBirth, parentName: player.parentName,
        phone: player.phone, address: player.address, batch: player.batch,
        jerseyNumber: player.jerseyNumber, photoUri: player.photoUri ?? "",
      });
    }
  }, [player]);

  if (!player) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.foreground, margin: 20 }]}>Player not found</Text>
      </View>
    );
  }

  const pickPhoto = async () => {
    if (Platform.OS === "web") { Alert.alert("Photo upload not supported on web"); return; }
    Alert.alert("Change Photo", "Choose photo source", [
      {
        text: "Camera",
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== "granted") { Alert.alert("Camera permission needed"); return; }
          const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true, aspect: [1, 1], quality: 0.7,
          });
          if (!result.canceled && result.assets[0]) {
            setForm((f) => ({ ...f, photoUri: result.assets[0].uri }));
          }
        },
      },
      {
        text: "Gallery",
        onPress: async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== "granted") { Alert.alert("Gallery permission needed"); return; }
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true, aspect: [1, 1], quality: 0.7,
          });
          if (!result.canceled && result.assets[0]) {
            setForm((f) => ({ ...f, photoUri: result.assets[0].uri }));
          }
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { Alert.alert("Enter player name"); return; }
    await updatePlayer({
      ...player, name: form.name.trim(), dateOfBirth: form.dateOfBirth,
      parentName: form.parentName.trim(), phone: form.phone.trim(),
      address: form.address.trim(), batch: form.batch,
      jerseyNumber: form.jerseyNumber.trim(), photoUri: form.photoUri || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setEditing(false);
  };

  const handleDelete = () => {
    Alert.alert("Remove Player", `Remove ${player.name}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => { await deletePlayer(player.id); router.back(); } },
    ]);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <AcademyLogo size={22} />
          <Text style={[styles.title, { color: colors.foreground }]}>Player Profile</Text>
        </View>
        <View style={styles.headerActions}>
          {editing ? (
            <TouchableOpacity onPress={handleSave} style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
              <Feather name="check" size={18} color="#000" />
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity onPress={() => setEditing(true)} style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
                <Feather name="edit-2" size={18} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
                <Feather name="trash-2" size={18} color={colors.destructive} />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileTop}>
          <TouchableOpacity onPress={editing ? pickPhoto : undefined} style={styles.photoContainer}>
            {form.photoUri ? (
              <Image source={{ uri: form.photoUri }} style={styles.photo} />
            ) : (
              <View style={[styles.photoPlaceholder, { backgroundColor: colors.card, borderColor: colors.primary + "55" }]}>
                <Text style={[styles.initials, { color: colors.primary }]}>
                  {form.name.split(" ").slice(0,2).map(n => n[0]).join("").toUpperCase()}
                </Text>
              </View>
            )}
            {editing && (
              <View style={[styles.cameraOverlay, { backgroundColor: colors.primary }]}>
                <Feather name="camera" size={14} color="#000" />
              </View>
            )}
          </TouchableOpacity>

          {!editing && (
            <View style={styles.jerseyBadge}>
              <View style={[styles.jersey, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "55" }]}>
                <Text style={[styles.jerseyNum, { color: colors.primary }]}>#{player.jerseyNumber}</Text>
              </View>
              <View style={[styles.batchBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.batchText, { color: colors.foreground }]}>{player.batch}</Text>
              </View>
              <View style={[styles.ageBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.ageText, { color: colors.mutedForeground }]}>Age {getAge(player.dateOfBirth)}</Text>
              </View>
            </View>
          )}
        </View>

        {editing ? (
          <View style={styles.formSection}>
            {[
              { label: "Full Name *", key: "name", kb: "default" },
              { label: "Date of Birth (YYYY-MM-DD)", key: "dateOfBirth", kb: "default" },
              { label: "Parent / Guardian Name", key: "parentName", kb: "default" },
              { label: "Phone Number", key: "phone", kb: "phone-pad" },
              { label: "Address", key: "address", kb: "default" },
              { label: "Jersey Number", key: "jerseyNumber", kb: "numeric" },
            ].map(({ label, key, kb }) => (
              <View key={key}>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
                <TextInput
                  style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
                  value={form[key as keyof typeof form]}
                  onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
                  keyboardType={kb as any}
                />
              </View>
            ))}

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Batch</Text>
            <View style={styles.batchRow}>
              {BATCHES.map((b) => (
                <TouchableOpacity
                  key={b} onPress={() => setForm((f) => ({ ...f, batch: b }))}
                  style={[styles.batchChip, {
                    backgroundColor: form.batch === b ? colors.primary : colors.input,
                    borderColor: form.batch === b ? colors.primary : colors.border,
                  }]}
                >
                  <Text style={{ color: form.batch === b ? "#000" : colors.foreground, fontSize: 13, fontFamily: "Inter_500Medium" }}>
                    {b}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {[
              { label: "Full Name", value: player.name },
              { label: "Date of Birth", value: player.dateOfBirth },
              { label: "Age", value: `${getAge(player.dateOfBirth)} years` },
              { label: "Parent / Guardian", value: player.parentName || "—" },
              { label: "Phone", value: player.phone || "—" },
              { label: "Address", value: player.address || "—" },
              { label: "Batch", value: player.batch },
              { label: "Jersey Number", value: `#${player.jerseyNumber}` },
            ].map(({ label, value }, i, arr) => (
              <View key={label}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>{value}</Text>
                </View>
                {i < arr.length - 1 && <View style={[styles.separator, { backgroundColor: colors.border }]} />}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  headerActions: { flexDirection: "row", gap: 8 },
  actionBtn: { width: 36, height: 36, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  content: { padding: 20, gap: 16 },
  profileTop: { alignItems: "center", gap: 12 },
  photoContainer: { position: "relative" },
  photo: { width: 100, height: 100, borderRadius: 50 },
  photoPlaceholder: { width: 100, height: 100, borderRadius: 50, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  initials: { fontSize: 36, fontFamily: "Inter_700Bold" },
  cameraOverlay: { position: "absolute", bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  jerseyBadge: { flexDirection: "row", gap: 8, alignItems: "center" },
  jersey: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  jerseyNum: { fontSize: 16, fontFamily: "Inter_700Bold" },
  batchBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  batchText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  ageBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  ageText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  infoCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  infoRow: { flexDirection: "row", justifyContent: "space-between", padding: 14, gap: 16 },
  infoLabel: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  infoValue: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 2, textAlign: "right" },
  separator: { height: 1 },
  formSection: { gap: 10 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  textInput: { height: 48, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular" },
  batchRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  batchChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
});
