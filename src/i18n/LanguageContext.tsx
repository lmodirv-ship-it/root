import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import ar from "./ar";
import fr from "./fr";

export type Language = "ar" | "fr";
type Translations = Omit<typeof ar, 'dir'> & { dir: "rtl" | "ltr" };

const translations: Record<Language, Translations> = { ar, fr };

interface LanguageContextType {
  lang: Language;
  t: Translations;
  setLang: (lang: Language) => void;
  dir: "rtl" | "ltr";
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem("souk-lang");
    return (saved === "fr" ? "fr" : "ar") as Language;
  });

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem("souk-lang", newLang);
  };

  const t = translations[lang];
  const dir = t.dir;

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [dir, lang]);

  return (
    <LanguageContext.Provider value={{ lang, t, setLang, dir }}>
      {children}
    </LanguageContext.Provider>
  );
};
