import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shield, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { trackInvestorConversion } from "@/lib/analytics";

type InvestorFormValues = {
  fullName: string;
  email: string;
  mobileNumber: string;
  investmentAmount: string;
  customAmount?: string;
  isWholesaleInvestor: boolean;
};

export default function InvestorForm() {
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation();

  const investorFormSchema = z.object({
    fullName: z.string().min(2, t('validation.fullNameMin')),
    email: z.string()
      .email(t('validation.emailInvalid'))
      .refine((email) => {
        // Block exact disposable email domains (avoid false positives)
        const disposableDomains = [
          'tempmail.com', 'throwaway.email', 'guerrillamail.com', 'mailinator.com', 
          '10minutemail.com', 'fakeinbox.com', 'trashmail.com', 'yopmail.com',
          'sharklasers.com', 'spam4.me', 'grr.la', 'maildrop.com'
        ];
        const domain = email.split('@')[1]?.toLowerCase();
        return !disposableDomains.includes(domain);
      }, t('validation.emailDisposable') || 'Please use a valid business or personal email address'),
    mobileNumber: z.string()
      .transform((val) => val.replace(/[\s\-()]/g, '')) // Strip spaces, dashes, parentheses
      .pipe(
        z.string()
          .regex(
            /^\+[1-9]\d{7,14}$/,
            t('validation.phoneInvalid') || 'Phone must include country code (e.g., +61 for Australia, +1 for USA)'
          )
      ),
    investmentAmount: z.string().min(1, t('validation.investmentAmountRequired')),
    customAmount: z.string().optional(),
    isWholesaleInvestor: z.boolean(),
  });

  const form = useForm<InvestorFormValues>({
    resolver: zodResolver(investorFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      mobileNumber: "",
      investmentAmount: "",
      customAmount: "",
      isWholesaleInvestor: false,
    },
  });

  const selectedAmount = form.watch("investmentAmount");

  const getBrowserType = () => {
    const userAgent = navigator.userAgent;
    if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
    if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Edg")) return "Edge";
    if (userAgent.includes("Opera") || userAgent.includes("OPR")) return "Opera";
    return "Other";
  };

  const getTrafficSource = () => {
    // Read UTM data from session (captured on app load)
    const storedData = sessionStorage.getItem('__vtnam_traffic_source');
    if (storedData) {
      try {
        return JSON.parse(storedData);
      } catch {
        // Fallback to default if parsing fails
      }
    }

    // Fallback if no session data exists (shouldn't happen in normal flow)
    return {
      referralSource: 'Direct',
      utmSource: undefined,
      utmMedium: undefined,
      utmCampaign: undefined,
      referrer: undefined,
    };
  };

  const submitEnquiry = useMutation({
    mutationFn: async (data: InvestorFormValues) => {
      const investmentAmount = data.investmentAmount === "custom" 
        ? `$${data.customAmount}` 
        : `$${data.investmentAmount}`;
      
      const message = data.isWholesaleInvestor 
        ? t('form.wholesaleInvestorMessage')
        : undefined;

      const browserType = getBrowserType();
      const trafficSource = getTrafficSource();

      // Store traffic source for use in tracking events
      (window as any).__vtnam_traffic_source = trafficSource;

      return await apiRequest("POST", "/api/investor-enquiry", {
        name: data.fullName,
        email: data.email,
        phone: data.mobileNumber,
        investmentAmount,
        message,
        browserType,
        ...trafficSource,
      });
    },
    onSuccess: (_data, variables) => {
      setSubmitted(true);
      toast({
        title: t('form.successTitle'),
        description: t('form.successDescription'),
      });

      // Calculate numeric investment value for tracking
      const numericAmount = variables.investmentAmount === "custom" 
        ? parseFloat(variables.customAmount || "0") 
        : parseFloat(variables.investmentAmount);

      const formattedAmount = variables.investmentAmount === "custom" 
        ? `$${variables.customAmount}` 
        : `$${variables.investmentAmount}`;
      
      // Track Google Ads conversion with actual investment amount
      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'conversion', {
          'send_to': 'AW-17628563627/Fp5mCOudkKsbEKuR-tVB',
          'value': numericAmount,
          'currency': 'USD'
        });
      }

      // Track Facebook/Instagram Pixel conversions with actual investment amount and UTM parameters
      // This tracks on both pixels automatically when they're both initialized
      if (typeof window !== 'undefined' && (window as any).fbq) {
        const fbTrafficData = (window as any).__vtnam_traffic_source || {};
        (window as any).fbq('track', 'Lead', {
          value: numericAmount,
          currency: 'USD',
          content_name: 'Investor Registration',
          content_category: 'Investment',
          // UTM parameters for campaign attribution
          utm_source: fbTrafficData.utmSource || 'direct',
          utm_medium: fbTrafficData.utmMedium || '',
          utm_campaign: fbTrafficData.utmCampaign || ''
        });
      }

      // Track Google Analytics conversion with UTM parameters
      const trafficData = (window as any).__vtnam_traffic_source || {};
      trackInvestorConversion(numericAmount, {
        utm_source: trafficData.utmSource || 'direct',
        utm_medium: trafficData.utmMedium || '(none)',
        utm_campaign: trafficData.utmCampaign || '(none)',
        referrer: trafficData.referrer,
      });
    },
    onError: (error: any) => {
      toast({
        title: t('form.errorTitle'),
        description: error.message || t('form.errorDescription'),
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InvestorFormValues) => {
    submitEnquiry.mutate(data);
  };

  if (submitted) {
    return (
      <section id="investor-form" className="py-20 bg-card">
        <div className="max-w-4xl mx-auto px-6">
          <div className="bg-background border border-border rounded-md p-12 text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-accent" />
              </div>
            </div>
            <h3 className="text-3xl font-bold text-foreground mb-4">
              {t('form.thankYouTitle')}
            </h3>
            <p className="text-lg text-muted-foreground mb-8">
              {t('form.thankYouMessage')}
            </p>
            <Button 
              onClick={() => setSubmitted(false)}
              variant="outline"
              data-testid="button-submit-another"
            >
              {t('form.submitAnother')}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="investor-form" className="py-20 bg-card">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-4">
            {t('form.title')}
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('form.subtitle')} {t('form.minimumInvestment')} <span className="font-mono font-semibold text-foreground">$25,000 USD</span>
          </p>
        </div>

        <div className="bg-background border border-border rounded-md p-8 shadow-lg">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('form.fullName')}</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder={t('form.fullNamePlaceholder')}
                        {...field} 
                        data-testid="input-full-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('form.email')}</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder={t('form.emailPlaceholder')}
                          {...field} 
                          data-testid="input-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="mobileNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('form.mobile')}</FormLabel>
                      <FormControl>
                        <Input 
                          type="tel" 
                          placeholder="+61 412 345 678"
                          {...field} 
                          data-testid="input-mobile"
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Include country code (e.g., +61 for Australia, +1 for USA)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="investmentAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('form.investmentAmount')}</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-investment-amount">
                          <SelectValue placeholder={t('form.investmentAmountPlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="25000">$25,000</SelectItem>
                        <SelectItem value="50000">$50,000</SelectItem>
                        <SelectItem value="100000">$100,000</SelectItem>
                        <SelectItem value="250000">$250,000</SelectItem>
                        <SelectItem value="500000">$500,000+</SelectItem>
                        <SelectItem value="custom">{t('form.customAmount')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {selectedAmount === "custom" && (
                <FormField
                  control={form.control}
                  name="customAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('form.customAmount')}</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder={t('form.customAmountPlaceholder')}
                          {...field} 
                          data-testid="input-custom-amount"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="isWholesaleInvestor"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border border-border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="checkbox-wholesale-investor"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        {t('form.wholesaleInvestor')}
                      </FormLabel>
                      <FormDescription>
                        {t('form.wholesaleDescription')}
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              <div className="pt-4">
                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full bg-primary text-primary-foreground hover-elevate active-elevate-2"
                  data-testid="button-submit-interest"
                  disabled={submitEnquiry.isPending}
                >
                  {submitEnquiry.isPending ? t('form.submitting') : t('form.submitButton')}
                </Button>
              </div>

              <div className="flex items-start gap-3 pt-4 text-sm text-muted-foreground">
                <Shield className="w-5 h-5 text-primary mt-0.5" />
                <p>
                  {t('form.securityNotice')}
                </p>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </section>
  );
}
