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
];

export function LanguageSelector({ className = "" }: { className?: string }) {
  const { i18n } = useTranslation();

  const handleLanguageChange = (value: string) => {
    i18n.changeLanguage(value);
  };

  const currentLanguage =
    languages.find((lang) => lang.code === i18n.language) || languages[0];

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <Globe className="w-3.5 h-3.5 text-muted-foreground shrink-0" data-testid="icon-language" />
      <Select onValueChange={handleLanguageChange} value={i18n.language}>
        <SelectTrigger
          className="h-8 w-auto min-w-[7rem] gap-1.5 border-foreground/15 bg-transparent px-2.5 text-xs font-medium tracking-wide text-muted-foreground hover:text-foreground hover:border-primary/40 focus:ring-0 focus:ring-offset-0 transition-colors"
          data-testid="select-language"
        >
          <SelectValue>{currentLanguage.name}</SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {languages.map((language) => (
            <SelectItem key={language.code} value={language.code} className="text-xs">
              {language.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default LanguageSelector;
