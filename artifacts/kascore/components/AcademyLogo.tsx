import React from "react";
import { Image, StyleSheet, View } from "react-native";

interface Props {
  size?: number;
}

export function AcademyLogo({ size = 30 }: Props) {
  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: size * 0.22 }]}>
      <Image
        source={require("@/assets/images/icon.png")}
        style={{ width: size, height: size, borderRadius: size * 0.22 }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
  },
});
