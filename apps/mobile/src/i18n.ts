import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import { I18nManager } from "react-native";

const resources = {
  en: {
    translation: {
      title: "DubaiMatcher",
      subtitle: "Verified cross-culture dating with AI translation.",
      switchToArabic: "Arabic",
      switchToEnglish: "English",
    },
  },
  ar: {
    translation: {
      title: "DubaiMatcher",
      subtitle: "تعارف موثّق عبر الثقافات مع ترجمة بالذكاء الاصطناعي.",
      switchToArabic: "العربية",
      switchToEnglish: "English",
    },
  },
} as const;

export const supportedLocales = ["en", "ar"] as const;
export type SupportedLocale = (typeof supportedLocales)[number];

export function normalizeLocale(raw: string): SupportedLocale {
  const base = raw.toLowerCase().split("-")[0];
  return base === "ar" ? "ar" : "en";
}

export async function setLocale(locale: SupportedLocale) {
  if (i18n.language !== locale) {
    await i18n.changeLanguage(locale);
  }

  const shouldBeRTL = locale === "ar";
  if (I18nManager.isRTL !== shouldBeRTL) {
    // This requires an app reload to fully apply across the UI.
    I18nManager.allowRTL(shouldBeRTL);
    I18nManager.forceRTL(shouldBeRTL);
  }
}

i18n.use(initReactI18next).init({
  resources,
  lng: normalizeLocale(Localization.getLocales()[0]?.languageTag ?? "en"),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;

