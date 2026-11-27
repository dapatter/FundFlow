import SocialShare from "@/components/SocialShare";
import { useTranslation } from "react-i18next";
import { Globe, Linkedin } from "lucide-react";
import { SiX } from "react-icons/si";
import { EtherealLogo, SpartanLogo } from "@/components/BrandLockup";
import { LandingCopy } from "@/components/LandingCopy";
import { SPARTAN_DISCLAIMER } from "@/lib/legal";

export function Footer() {
  const { t } = useTranslation("landing2026");
  const year = new Date().getFullYear();
  return (
    <LandingCopy>
    <footer className="border-t border-white/10 bg-black text-muted-foreground">
      {/* Main footer body */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand */}
          <div className="md:col-span-2">
            <EtherealLogo className="mb-3" />
            <p className="text-sm leading-relaxed mb-6 max-w-sm">
              Institutional AI-infrastructure gateway for Hall 1: ADC Fyshwick, Canberra. Professional investors only.
            </p>
            <SocialShare size="sm" variant="outline" className="border-white/10 text-muted-foreground hover:bg-white/5 hover:text-white rounded-none w-fit" />
          </div>

          {/* Contact */}
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-white/50 mb-3">{t("footer.contact")}</div>
            <p className="text-sm font-semibold text-white mb-1">{t("footer.entityName")}</p>
            <p className="text-sm">{t("footer.address")}</p>
            <p className="text-sm mt-2">
              <a href="mailto:kjs@ethereal.capital" className="hover:text-white transition-colors">
                kjs@ethereal.capital
              </a>
            </p>
            <p className="text-sm">
              <a href="tel:+61282268592" className="hover:text-white transition-colors">
                +61 (02) 8226 8592
              </a>
            </p>
          </div>

          {/* Capital raise promoted by */}
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-white/50 mb-3">{t("footer.capitalRaise")}</div>
            <a
              href="https://spartancapital.com.au"
              target="_blank"
              rel="noopener noreferrer"
              className="mb-4 inline-block transition-opacity hover:opacity-90"
            >
              <SpartanLogo />
            </a>
            <p className="text-sm font-semibold text-white mb-1">{t("footer.promoterName")}</p>
            <p className="text-sm">{t("footer.promoterRole")}</p>
            <p className="text-sm">AFSL 514394&nbsp;·&nbsp;ACN 626 331 217</p>
            <p className="text-sm mt-2">
              <a href="mailto:contact@spartancapital.com.au" className="hover:text-white transition-colors">
                contact@spartancapital.com.au
              </a>
            </p>
            <a href="https://spartancapital.com.au" target="_blank" rel="noopener noreferrer" className="text-sm hover:text-white transition-colors">
              spartancapital.com.au
            </a>
            <div className="flex gap-3 mt-3">
              <a
                href="https://x.com/dapatter75"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Spartan Capital on X"
                className="text-muted-foreground hover:text-white transition-colors"
              >
                <SiX className="w-4 h-4" />
              </a>
              <a
                href="https://www.linkedin.com/company/26606059/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Spartan Capital on LinkedIn"
                className="text-muted-foreground hover:text-white transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://www.spartancapital.com.au"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Spartan Capital website"
                className="text-muted-foreground hover:text-white transition-colors"
              >
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>

        </div>
      </div>

      {/* Disclaimer bar */}
      <div className="border-t border-white/5 bg-white/[0.02]">
        <div className="container mx-auto px-4 py-6 space-y-3 text-xs leading-relaxed text-white/40">
          <p>
            {SPARTAN_DISCLAIMER}
          </p>
          <p className="pt-1 border-t border-white/5">
            {t("footer.copyright", { year })}
          </p>
        </div>
      </div>
    </footer>
    </LandingCopy>
  );
}
