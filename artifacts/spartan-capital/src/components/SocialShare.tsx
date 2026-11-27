import { Button } from "@/components/ui/button";
import { Share2, Facebook, Twitter, Linkedin } from "lucide-react";
import { SiInstagram, SiReddit } from "react-icons/si";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";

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
  const [showOptions, setShowOptions] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareTitle = "VTNAM Sports Management LLC - Padel Tennis Investment Opportunity";
  const shareText = "Exciting investment opportunity: $2.5M raise for padel tennis facilities in Vietnam with 20.41% minimum IRR. Join the world's fastest-growing sport!";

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
        product: "vtnam",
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

  const shareOnInstagram = () => {
    trackShare('Instagram');
    window.open(
      'https://www.instagram.com/',
      '_blank'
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

  return (
    <div className="relative">
      <Button
        variant={variant}
        size={size}
        onClick={() => setShowOptions(!showOptions)}
        className={`gap-2 ${className}`}
        data-testid="button-share"
      >
        <Share2 className={size === "lg" ? "w-5 h-5" : "w-4 h-4"} />
        Share Opportunity
      </Button>

      {showOptions && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowOptions(false)}
          />
          <div className="absolute bottom-full mb-2 right-0 bg-card border border-border rounded-md shadow-lg p-2 flex gap-2 z-50 animate-in slide-in-from-bottom-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnFacebook}
              className="hover-elevate"
              data-testid="button-share-facebook"
            >
              <Facebook className="w-5 h-5 text-blue-600" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnTwitter}
              className="hover-elevate"
              data-testid="button-share-twitter"
            >
              <Twitter className="w-5 h-5 text-sky-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnInstagram}
              className="hover-elevate"
              data-testid="button-share-instagram"
            >
              <SiInstagram className="w-5 h-5 text-pink-600" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnLinkedIn}
              className="hover-elevate"
              data-testid="button-share-linkedin"
            >
              <Linkedin className="w-5 h-5 text-blue-700" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={shareOnReddit}
              className="hover-elevate"
              data-testid="button-share-reddit"
            >
              <SiReddit className="w-5 h-5 text-orange-600" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
