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

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations },
      vi: { translation: viTranslations },
      ru: { translation: ruTranslations },
      "zh-CN": { translation: zhCNTranslations },
      "zh-HK": { translation: zhHKTranslations },
      ja: { translation: jaTranslations },
      ko: { translation: koTranslations },
      es: { translation: esTranslations },
      it: { translation: itTranslations },
      pt: { translation: ptTranslations },
      de: { translation: deTranslations },
    },
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "spartan-investors-language",
    },
  });

export default i18n;
