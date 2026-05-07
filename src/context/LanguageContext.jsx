import { createContext, useContext, useState } from "react";
import translations from "../i18n/translations";
import adminTranslations from "../i18n/adminTranslations";

const LanguageContext = createContext(null);

function detectLang() {
  const lang = navigator.language?.slice(0, 2);
  return lang === "vi" ? "vi" : "en";
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(detectLang);

  function toggleLang() {
    setLang((prev) => (prev === "en" ? "vi" : "en"));
  }

  function t(path) {
    const fromBase = path.split(".").reduce((obj, key) => obj?.[key], translations[lang]);
    if (fromBase != null) return fromBase;

    const fromAdmin = path.split(".").reduce((obj, key) => obj?.[key], adminTranslations[lang]);
    if (fromAdmin != null) return fromAdmin;

    return path;
  }

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
