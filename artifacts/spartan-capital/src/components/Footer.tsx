import { Building2, Mail, Phone, FileText, MessageSquare, Linkedin } from "lucide-react";
import { SiWhatsapp, SiZalo, SiInstagram } from "react-icons/si";
import applicationFormPdf from "@assets/Spartan Capital Share Application Form VTNAM Sports_1759387565794.pdf";
import { useTranslation } from "react-i18next";
import SocialShare from "@/components/SocialShare";

export default function Footer() {
  const { t } = useTranslation();

  const handleDownloadApplicationForm = () => {
    window.open(applicationFormPdf, "_blank");
  };

  return (
    <footer className="bg-card border-t border-border py-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid md:grid-cols-3 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-6 h-6 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">{t('hero.companyName')}</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              {t('footer.companyDescription')}
            </p>
            
            {/* Social Media Links */}
            <div className="mb-4">
              <h4 className="font-semibold text-foreground text-sm mb-3">Connect With Us</h4>
              <div className="flex gap-3">
                <a 
                  href="https://www.linkedin.com/company/105930535/" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-linkedin"
                >
                  <Linkedin className="w-5 h-5" />
                </a>
                <a 
                  href="https://www.instagram.com/spartancapitalmgmt/" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-instagram"
                >
                  <SiInstagram className="w-5 h-5" />
                </a>
              </div>
            </div>
            
            {/* Share This Opportunity */}
            <div>
              <h4 className="font-semibold text-foreground text-sm mb-3">Share This Opportunity</h4>
              <SocialShare />
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-4">{t('footer.quickLinks')}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a
                  href="/apply"
                  className="hover:text-foreground transition-colors flex items-center gap-2"
                  data-testid="link-application-form"
                >
                  <FileText className="w-4 h-4" />
                  {t('footer.applicationForm')}
                </a>
              </li>
              <li>
                <a 
                  href="#investor-form" 
                  className="hover:text-foreground transition-colors flex items-center gap-2"
                  data-testid="link-express-interest"
                >
                  <MessageSquare className="w-4 h-4" />
                  {t('footer.expressInterest')}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-4">{t('footer.contactInfo')}</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Building2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-medium text-foreground mb-1">{t('footer.vietnamOffice')}</div>
                  <div>{t('hero.companyName')}</div>
                  <div>2nd Floor, 192 Xô Viết Nghệ Tĩnh</div>
                  <div>Phường Hòa Cường, Tp. Đà Nẵng</div>
                  <div>Da Nang 55000, Vietnam</div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Building2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-medium text-foreground mb-1">{t('footer.australiaOffice')}</div>
                  <div>Spartan Capital Management</div>
                  <div>Level 26, 1 Bligh Street</div>
                  <div>Sydney NSW 2000, Australia</div>
                  <div className="mt-1">
                    <a href="tel:+61282268592" className="hover:text-foreground transition-colors" data-testid="link-phone-sydney">+61 (02) 8226 8592</a>
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 mt-0.5" />
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <SiZalo className="w-3.5 h-3.5" />
                    <a 
                      href="https://zalo.me/840776901763" 
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-foreground transition-colors"
                      data-testid="link-zalo-vietnam"
                    >
                      +84 077 690 1763
                    </a>
                    <span className="text-xs text-muted-foreground">(Zalo)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5" />
                    <a 
                      href="tel:+84325984688" 
                      className="hover:text-foreground transition-colors"
                      data-testid="link-phone-vietnam"
                    >
                      +84 325 984 688
                    </a>
                    <span className="text-xs text-muted-foreground">(Phone)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <SiWhatsapp className="w-3.5 h-3.5" />
                    <a 
                      href="tel:+61427534959" 
                      className="hover:text-foreground transition-colors"
                      data-testid="link-phone-australia"
                    >
                      +61 427 534 959
                    </a>
                    <span className="text-xs text-muted-foreground">(WhatsApp)</span>
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 mt-0.5" />
                <a 
                  href="mailto:contact@spartancapital.com.au" 
                  className="hover:text-foreground transition-colors"
                  data-testid="link-email"
                >
                  contact@spartancapital.com.au
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-border">
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4 pb-2 text-sm">
              <div>
                <div className="font-semibold text-foreground mb-1">{t('footer.registrationDetails')}</div>
                <div className="text-muted-foreground">{t('footer.enterpriseCode')}</div>
                <div className="text-muted-foreground">{t('footer.investmentCertificate')}</div>
                <div className="text-muted-foreground">{t('footer.projectCode')}</div>
              </div>
              <div>
                <div className="font-semibold text-foreground mb-1">{t('footer.entityType')}</div>
                <div className="text-muted-foreground">{t('footer.llc')}</div>
                <div className="text-muted-foreground">{t('footer.managedBy')}</div>
                <div className="text-muted-foreground">{t('footer.afsl')}</div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              <strong className="text-foreground">{t('footer.disclaimer')}</strong> {t('footer.disclaimerText')}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t('footer.riskWarning')}
            </p>
            <p className="text-sm text-muted-foreground pt-1">
              {t('footer.copyright', { year: new Date().getFullYear() })}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
