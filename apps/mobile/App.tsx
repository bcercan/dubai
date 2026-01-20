import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, Text, View } from "react-native";
import "./src/i18n";
import { useTranslation } from "react-i18next";
import { setLocale } from "./src/i18n";

export default function App() {
  const { t, i18n } = useTranslation();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t("title")}</Text>
      <Text style={styles.subtitle}>{t("subtitle")}</Text>

      <View style={styles.row}>
        <Pressable
          style={styles.button}
          onPress={() => setLocale("ar")}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{t("switchToArabic")}</Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() => setLocale("en")}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{t("switchToEnglish")}</Text>
        </Pressable>
      </View>

      <Text style={styles.meta}>lang: {i18n.language}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#1f2937",
    textAlign: "center",
  },
  row: {
    marginTop: 16,
    flexDirection: "row",
    gap: 12,
  },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#111827",
  },
  buttonText: {
    color: "#111827",
    fontWeight: "600",
  },
  meta: {
    marginTop: 12,
    fontSize: 12,
    color: "#111827",
  },
});
