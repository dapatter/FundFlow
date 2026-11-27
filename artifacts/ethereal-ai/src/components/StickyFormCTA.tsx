import { useState, useEffect } from "react";
import { ArrowRight, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function StickyFormCTA() {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const formSection = document.getElementById("register");
      if (!formSection || isDismissed) return;

      const formPosition = formSection.getBoundingClientRect();
      const scrollPosition = window.scrollY;

      // Show after 600px scroll if form is not currently visible in viewport
      setIsVisible(scrollPosition > 600 && formPosition.top > window.innerHeight);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isDismissed]);

  const handleClick = () => {
    const formSection = document.getElementById("register");
    formSection?.scrollIntoView({ behavior: "smooth" });
  };

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDismissed(true);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 right-6 z-40 animate-in slide-in-from-bottom-5 duration-300">
      <div 
        className="bg-black border border-accent/50 text-white rounded-none shadow-2xl p-4 pr-12 max-w-sm cursor-pointer relative group hover:bg-accent/5 transition-colors"
        onClick={handleClick}
        data-testid="sticky-cta"
      >
        <button
          onClick={handleDismiss}
          className="absolute top-2 right-2 text-white/50 hover:text-white"
          data-testid="button-dismiss-sticky-cta"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-4">
          <div>
            <p className="font-mono font-bold text-sm tracking-widest uppercase mb-1 text-accent flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse inline-block" />
              {t("stickyCta.secureAllocation")}
            </p>
            <p className="text-xs text-white/70 font-mono tracking-wide">{t("stickyCta.subtitle")}</p>
          </div>
          <ArrowRight className="w-5 h-5 text-accent flex-shrink-0 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </div>
  );
}
