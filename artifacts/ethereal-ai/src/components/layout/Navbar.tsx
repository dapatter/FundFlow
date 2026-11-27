import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSelector from "@/components/LanguageSelector";

export function Navbar() {
  const { t } = useTranslation();
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <ShieldAlert className="w-6 h-6 text-accent group-hover:text-white transition-colors" />
          <span className="font-mono font-bold text-lg tracking-wider">ETHEREAL.AI</span>
        </Link>
        
        <div className="flex items-center gap-3 sm:gap-6">
          <LanguageSelector />
          <a href="https://spartancapital.com.au/crm/ethereal-ai" className="text-sm font-mono text-muted-foreground hover:text-white transition-colors hidden sm:block">
            {t("nav.admin")}
          </a>
          <Button 
            onClick={() => {
              const el = document.getElementById('pitch-deck-request');
              if(el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="font-mono text-xs font-bold rounded-none border border-accent bg-accent/10 text-accent hover:bg-accent hover:text-accent-foreground"
          >
            {t("nav.requestAccess")}
          </Button>
        </div>
      </div>
    </nav>
  );
}
