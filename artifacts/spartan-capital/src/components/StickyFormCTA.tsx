import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function StickyFormCTA() {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const handleScroll = () => {
      const formSection = document.getElementById("investor-form");
      if (!formSection || isDismissed) return;

      const formPosition = formSection.getBoundingClientRect();
      const scrollPosition = window.scrollY;

      setIsVisible(scrollPosition > 600 && formPosition.top > 100);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isDismissed]);

  const handleClick = () => {
    const formSection = document.getElementById("investor-form");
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
      <div className="bg-accent text-white rounded-lg shadow-2xl p-4 pr-12 max-w-sm hover-elevate active-elevate-2 cursor-pointer relative"
           onClick={handleClick}
           data-testid="sticky-cta">
        <button
          onClick={handleDismiss}
          className="absolute top-2 right-2 text-white/70 hover:text-white"
          data-testid="button-dismiss-sticky-cta"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-3">
          <div>
            <p className="font-bold text-lg mb-1">Secure Your Spot</p>
            <p className="text-sm text-white/90">Express interest now - Limited availability</p>
          </div>
          <ArrowRight className="w-6 h-6 flex-shrink-0" />
        </div>
      </div>
    </div>
  );
}
