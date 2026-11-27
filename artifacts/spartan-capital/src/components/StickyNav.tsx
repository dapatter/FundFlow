import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function StickyNav() {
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
      <div className="bg-slate-950/95 backdrop-blur-md border-b border-white/10 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <span className="text-white font-bold text-sm tracking-wide">
            VTNAM Sports · Padel Tennis Vietnam
          </span>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => {
                document.getElementById("investor-form")?.scrollIntoView({ behavior: "smooth" });
              }}
              size="sm"
              variant="outline"
              className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10 font-semibold hidden sm:inline-flex"
            >
              Express Interest
            </Button>
            <Button
              onClick={() => { window.location.href = "/apply"; }}
              size="sm"
              className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold"
            >
              Apply Now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
