import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

export default function StickyNav() {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 500);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 animate-in slide-in-from-top-2 duration-300">
      <div className="bg-black/90 backdrop-blur-md border-b border-accent/20 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <span className="text-white font-mono font-bold text-sm tracking-widest uppercase flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse inline-block" />
            {t("stickyNav.projectEthereal")}
          </span>
          <div className="flex items-center gap-4">
            <Button
              onClick={() => {
                document.getElementById("pitch-deck-request")?.scrollIntoView({ behavior: "smooth" });
              }}
              size="sm"
              variant="outline"
              className="border-accent/50 text-accent hover:bg-accent/10 font-mono font-bold tracking-widest uppercase rounded-none hidden sm:inline-flex"
            >
              {t("stickyNav.requestDeck")}
            </Button>
            <Button
              onClick={() => {
                document.getElementById("register")?.scrollIntoView({ behavior: "smooth" });
              }}
              size="sm"
              className="bg-white hover:bg-white/90 text-black font-mono font-bold tracking-widest uppercase rounded-none"
            >
              {t("stickyNav.registerInterest")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
