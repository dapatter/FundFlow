import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import enTranslations from "./locales/en.json";
import viTranslations from "./locales/vi.json";
import ruTranslations from "./locales/ru.json";
import zhCNTranslations from "./locales/zh-CN.json";
import zhHKTranslations from "./locales/zh-HK.json";
import jaTranslations from "./locales/ja.json";
import koTranslations from "./locales/ko.json";
import esTranslations from "./locales/es.json";
import itTranslations from "./locales/it.json";
import ptTranslations from "./locales/pt.json";
import deTranslations from "./locales/de.json";
import arTranslations from "./locales/ar.json";
import landingEn from "./locales/landing2026/en.json";
import landingAr from "./locales/landing2026/ar.json";
import landingVi from "./locales/landing2026/vi.json";
import landingRu from "./locales/landing2026/ru.json";
import landingZhCN from "./locales/landing2026/zh-CN.json";
import landingZhHK from "./locales/landing2026/zh-HK.json";
import landingJa from "./locales/landing2026/ja.json";
import landingKo from "./locales/landing2026/ko.json";
import landingEs from "./locales/landing2026/es.json";
import landingIt from "./locales/landing2026/it.json";
import landingPt from "./locales/landing2026/pt.json";
import landingDe from "./locales/landing2026/de.json";

export const supportedLanguages = ["en", "vi", "ru", "zh-CN", "zh-HK", "ja", "ko", "es", "it", "pt", "de", "ar"] as const;

function normaliseLanguage(code?: string): (typeof supportedLanguages)[number] {
  const value = (code || "en").replace("_", "-").toLowerCase();
  if (value === "zh-hk" || value === "zh-tw" || value === "zh-mo" || value.startsWith("zh-hant")) return "zh-HK";
  if (value === "zh-cn" || value === "zh-sg" || value.startsWith("zh-hans") || value === "zh") return "zh-CN";
  const base = value.split("-")[0];
  return supportedLanguages.find((language) => language.toLowerCase() === value || language === base) || "en";
}

const detectedLanguage = typeof window === "undefined"
  ? "en"
  : normaliseLanguage(
      new URLSearchParams(window.location.search).get("lang")
      || localStorage.getItem("ethereal-ai-lang")
      || navigator.language,
    );

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations, landing2026: landingEn },
      vi: { translation: viTranslations, landing2026: landingVi },
      ru: { translation: ruTranslations, landing2026: landingRu },
      "zh-CN": { translation: zhCNTranslations, landing2026: landingZhCN },
      "zh-HK": { translation: zhHKTranslations, landing2026: landingZhHK },
      ja: { translation: jaTranslations, landing2026: landingJa },
      ko: { translation: koTranslations, landing2026: landingKo },
      es: { translation: esTranslations, landing2026: landingEs },
      it: { translation: itTranslations, landing2026: landingIt },
      pt: { translation: ptTranslations, landing2026: landingPt },
      de: { translation: deTranslations, landing2026: landingDe },
      ar: { translation: arTranslations, landing2026: landingAr },
    },
    fallbackLng: "en",
    supportedLngs: [...supportedLanguages],
    nonExplicitSupportedLngs: false,
    lng: detectedLanguage,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["querystring", "localStorage", "navigator"],
      caches: ["localStorage"],
      lookupQuerystring: "lang",
      lookupLocalStorage: "ethereal-ai-lang",
    },
  });

function updateDocumentLanguage(language?: string) {
  if (typeof document === "undefined") return;
  const normalised = normaliseLanguage(language);
  document.documentElement.lang = normalised;
  document.documentElement.dir = normalised === "ar" ? "rtl" : "ltr";
}

updateDocumentLanguage(i18n.resolvedLanguage || i18n.language);
i18n.on("languageChanged", (language) => updateDocumentLanguage(language));

export default i18n;
