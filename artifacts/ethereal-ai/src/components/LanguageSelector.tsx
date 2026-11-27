import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const languages = [
  { code: "en", name: "English" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "ru", name: "Русский" },
  { code: "zh-CN", name: "简体中文" },
  { code: "zh-HK", name: "繁體中文" },
  { code: "ja", name: "日本語" },
  { code: "ko", name: "한국어" },
  { code: "es", name: "Español" },
  { code: "it", name: "Italiano" },
  { code: "pt", name: "Português" },
  { code: "de", name: "Deutsch" },
  { code: "ar", name: "العربية" },
];

export default function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { i18n } = useTranslation();

  const handleLanguageChange = (value: string) => {
    i18n.changeLanguage(value);
  };

  const currentLanguage =
    languages.find((lang) => lang.code === (i18n.resolvedLanguage || i18n.language)) || languages[0];

  return (
    <div className="flex items-center gap-1.5" dir="ltr">
      {!compact && <Globe className="w-4 h-4 text-muted-foreground shrink-0" data-testid="icon-language" />}
      <Select onValueChange={handleLanguageChange} value={currentLanguage.code}>
        <SelectTrigger
          aria-label="Language"
          className={`h-8 rounded-none border-white/10 bg-transparent font-mono text-xs text-muted-foreground hover:text-white focus:ring-accent ${
            compact ? "w-[46px] px-2" : "w-[130px]"
          }`}
          data-testid="select-language"
        >
          <SelectValue>{compact ? currentLanguage.code.split("-")[0].toUpperCase() : currentLanguage.name}</SelectValue>
        </SelectTrigger>
        <SelectContent className="rounded-none border-white/10 bg-black font-mono text-xs">
          {languages.map((language) => (
            <SelectItem
              key={language.code}
              value={language.code}
              className="font-mono text-xs"
            >
              {language.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
