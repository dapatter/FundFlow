import { Button } from "@/components/ui/button";
import { Share2, Facebook, Twitter, Linkedin } from "lucide-react";
import { SiReddit, SiWhatsapp } from "react-icons/si";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useTranslation } from "react-i18next";

interface SocialShareProps {
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "outline" | "ghost" | "secondary";
  className?: string;
}

export default function SocialShare({ 
  size = "sm", 
  variant = "outline",
  className = ""
}: SocialShareProps) {
  const { t } = useTranslation();
  const [showOptions, setShowOptions] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareTitle = "Ethereal.AI Hall 1 — Institutional AI-infrastructure investment gateway. Private market offering.";
  const shareText = shareTitle;

  const getBrowserType = () => {
    const userAgent = navigator.userAgent;
    if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
    if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Edg")) return "Edge";
    if (userAgent.includes("Opera") || userAgent.includes("OPR")) return "Opera";
    return "Other";
  };

  const trackShare = async (platform: string) => {
    try {
      const browserType = getBrowserType();
      await apiRequest("POST", "/api/share-event", {
        browserType,
        platform,
        product: "ethereal",
      });
    } catch (error) {
      console.error("Failed to track share event:", error);
    }
  };

  const shareOnFacebook = () => {
    trackShare('Facebook');
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'width=600,height=400'
    );
    setShowOptions(false);
  };

  const shareOnTwitter = () => {
    trackShare('Twitter');
    window.open(
      `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
      '_blank',
      'width=600,height=400'
    );
    setShowOptions(false);
  };

  const shareOnLinkedIn = () => {
    trackShare('LinkedIn');
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'width=600,height=400'
    );
    setShowOptions(false);
  };

  const shareOnReddit = () => {
    trackShare('Reddit');
    window.open(
      `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(shareTitle)}`,
      '_blank',
      'width=600,height=400'
    );
    setShowOptions(false);
  };

  const shareOnWhatsApp = () => {
    trackShare('WhatsApp');
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareTitle + " " + shareUrl)}`,
      '_blank',
      'width=600,height=400'
    );
    setShowOptions(false);
  };

  return (
    <div className="relative">
      <Button
        variant={variant}
        size={size}
        onClick={() => setShowOptions(!showOptions)}
        className={`gap-2 font-mono tracking-wider ${className}`}
        data-testid="button-share"
      >
        <Share2 className={size === "lg" ? "w-5 h-5" : "w-4 h-4"} />
        {t("social.share")}
      </Button>

      {showOptions && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowOptions(false)}
          />
          <div className="absolute bottom-full mb-2 left-0 md:left-auto md:right-0 bg-black/90 border border-accent/30 rounded-none p-2 flex gap-2 z-50 animate-in slide-in-from-bottom-2 backdrop-blur-md">
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnFacebook}
              className="hover:bg-accent/10 rounded-none"
              data-testid="button-share-facebook"
            >
              <Facebook className="w-4 h-4 text-white hover:text-accent transition-colors" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnTwitter}
              className="hover:bg-accent/10 rounded-none"
              data-testid="button-share-twitter"
            >
              <Twitter className="w-4 h-4 text-white hover:text-accent transition-colors" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnLinkedIn}
              className="hover:bg-accent/10 rounded-none"
              data-testid="button-share-linkedin"
            >
              <Linkedin className="w-4 h-4 text-white hover:text-accent transition-colors" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnReddit}
              className="hover:bg-accent/10 rounded-none"
              data-testid="button-share-reddit"
            >
              <SiReddit className="w-4 h-4 text-white hover:text-accent transition-colors" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnWhatsApp}
              className="hover:bg-accent/10 rounded-none"
              data-testid="button-share-whatsapp"
            >
              <SiWhatsapp className="w-4 h-4 text-white hover:text-accent transition-colors" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
