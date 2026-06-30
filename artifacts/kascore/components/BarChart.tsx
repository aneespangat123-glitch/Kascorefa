import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface BarData {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarData[];
  maxValue?: number;
  height?: number;
  title?: string;
}

export function BarChart({ data, maxValue, height = 160, title }: BarChartProps) {
  const colors = useColors();
  const max = maxValue ?? Math.max(...data.map((d) => d.value), 1);

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {title ? (
        <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
      ) : null}
      <View style={[styles.chart, { height }]}>
        {data.map((item, i) => {
          const barH = max > 0 ? (item.value / max) * (height - 30) : 0;
          return (
            <View key={i} style={styles.barCol}>
              <Text style={[styles.valLabel, { color: colors.primary }]}>
                {item.value > 0 ? item.value : ""}
              </Text>
              <View style={styles.barWrap}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: barH,
                      backgroundColor: item.color ?? colors.primary,
                      borderRadius: 6,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.xLabel, { color: colors.mutedForeground }]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  title: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 14,
  },
  chart: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    gap: 4,
  },
  barCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  barWrap: {
    flex: 1,
    justifyContent: "flex-end",
    width: "100%",
    alignItems: "center",
  },
  bar: {
    width: "80%",
    minHeight: 2,
  },
  xLabel: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
    textAlign: "center",
  },
  valLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
});
