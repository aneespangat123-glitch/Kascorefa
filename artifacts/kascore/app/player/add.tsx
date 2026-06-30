import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert, Image, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademyLogo } from "@/components/AcademyLogo";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const BATCHES = ["Junior", "Senior"];

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

export default function AddPlayerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addPlayer } = useApp();

  const [form, setForm] = useState({
    name: "", dateOfBirth: "", parentName: "", phone: "",
    address: "", batch: "Junior", jerseyNumber: "", photoUri: "",
  });

  const pickPhoto = async () => {
    if (Platform.OS === "web") { Alert.alert("Photo upload not supported on web"); return; }
    Alert.alert("Add Photo", "Choose photo source", [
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
    if (!form.dateOfBirth) { Alert.alert("Enter date of birth (YYYY-MM-DD)"); return; }
    await addPlayer({
      name: form.name.trim(), dateOfBirth: form.dateOfBirth, parentName: form.parentName.trim(),
      phone: form.phone.trim(), address: form.address.trim(), batch: form.batch,
      jerseyNumber: form.jerseyNumber.trim(), photoUri: form.photoUri || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <AcademyLogo size={24} />
          <Text style={[styles.title, { color: colors.foreground }]}>Add Player</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={styles.photoWrap} onPress={pickPhoto}>
          {form.photoUri ? (
            <Image source={{ uri: form.photoUri }} style={styles.photo} />
          ) : (
            <View style={[styles.photoPlaceholder, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="camera" size={32} color={colors.primary} />
              <Text style={[styles.photoText, { color: colors.mutedForeground }]}>Camera / Gallery</Text>
            </View>
          )}
          {form.photoUri && (
            <View style={[styles.cameraOverlay, { backgroundColor: colors.primary }]}>
              <Feather name="camera" size={12} color="#000" />
            </View>
          )}
        </TouchableOpacity>

        {[
          { label: "Full Name *", key: "name", placeholder: "e.g. Arjun Kumar", kb: "default" },
          { label: "Date of Birth * (YYYY-MM-DD)", key: "dateOfBirth", placeholder: "e.g. 2012-05-14", kb: "default" },
          { label: "Parent / Guardian Name", key: "parentName", placeholder: "e.g. Ramesh Kumar", kb: "default" },
          { label: "Phone Number", key: "phone", placeholder: "e.g. 9876543210", kb: "phone-pad" },
          { label: "Address", key: "address", placeholder: "e.g. 12 Main Street, Chennai", kb: "default" },
          { label: "Jersey Number", key: "jerseyNumber", placeholder: "e.g. 10", kb: "numeric" },
        ].map(({ label, key, placeholder, kb }) => (
          <View key={key}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder={placeholder} placeholderTextColor={colors.mutedForeground}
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

        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave} activeOpacity={0.8}>
          <Feather name="check" size={20} color="#000" />
          <Text style={styles.saveBtnText}>Add Player</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  content: { padding: 20, gap: 10 },
  photoWrap: { alignItems: "center", marginBottom: 8, position: "relative" },
  photo: { width: 100, height: 100, borderRadius: 50 },
  photoPlaceholder: { width: 100, height: 100, borderRadius: 50, borderWidth: 2, alignItems: "center", justifyContent: "center", gap: 6 },
  photoText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  cameraOverlay: { position: "absolute", bottom: 0, right: "33%", width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  textInput: { height: 48, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular" },
  batchRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  batchChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 52, borderRadius: 14, marginTop: 12 },
  saveBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000" },
});
