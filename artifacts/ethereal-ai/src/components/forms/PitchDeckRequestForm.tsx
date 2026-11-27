import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useRequestPitchDeck, usePitchDeckStatus } from "@/hooks/use-api";
import { useState } from "react";
import { Loader2, Lock, Unlock, Mail, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LandingCopy } from "@/components/LandingCopy";
import {
  INVESTOR_CLASSIFICATIONS,
  INVESTOR_OPPORTUNITY_INTERESTS,
  INVESTOR_REGIONS,
  INVESTOR_TICKET_SIZES,
  type InvestorRegion,
  serializeInvestorQualification,
} from "@/lib/investor-gateway";

const createRequestSchema = (t: (key: string) => string) => z.object({
  fullName: z.string().min(2, t("pitchForm.errNameRequired")),
  email: z.string().email(t("pitchForm.errEmailInvalid")),
  phone: z.string()
    .trim()
    .min(1, t("pitchForm.errMobileRequired"))
    .refine(
      (value) => /^\+?\d{7,15}$/.test(value.replace(/[\s()-]/g, "")),
      t("pitchForm.errMobileInvalid"),
    ),
  company: z.string().min(2, t("form.errCompanyRequired")),
  region: z.enum(INVESTOR_REGIONS),
  investorClassification: z.enum(INVESTOR_CLASSIFICATIONS),
  ticketSize: z.enum(INVESTOR_TICKET_SIZES),
  opportunityInterest: z.enum(INVESTOR_OPPORTUNITY_INTERESTS),
  ndaAcknowledged: z.literal(true, {
    errorMap: () => ({ message: t("form.errNdaRequired") }),
  })
});
type PitchFormValues = z.infer<ReturnType<typeof createRequestSchema>>;

type PitchDeckRequestFormProps = {
  initialRegion?: InvestorRegion;
};

function PitchDeckRequestFormContent({ initialRegion = "gulf" }: PitchDeckRequestFormProps) {
  const { t } = useTranslation("landing2026");
  const [emailCheck, setEmailCheck] = useState("");
  const { data: statusData, isLoading: checkingStatus } = usePitchDeckStatus(emailCheck);
  const [submitted, setSubmitted] = useState(false);
  
  const requestDeck = useRequestPitchDeck();
  
  const form = useForm<PitchFormValues>({
    resolver: zodResolver(createRequestSchema(t)),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      company: "",
      region: initialRegion,
      investorClassification: "institutional",
      ticketSize: "250k-1m",
      opportunityInterest: "hall-1",
      ndaAcknowledged: false as unknown as true
    }
  });

  const onSubmit = (values: PitchFormValues) => {
    // Pre-set emailCheck so status is queried regardless of outcome
    setEmailCheck(values.email);
    const message = serializeInvestorQualification(values);

    requestDeck.mutate({ ...values, message }, {
      onSuccess: (data: any) => {
        if (data?.duplicate) {
          // 409 — email already exists; effectiveStatus will show the right message
          // No need to set submitted; status-aware UI takes over
        } else {
          setSubmitted(true);
        }
      }
    });
  };

  // Determine effective status: from API query OR from a 409 duplicate response
  const effectiveStatus = statusData?.status ?? (requestDeck.data as any)?.existingStatus;

  if (effectiveStatus) {
    if (effectiveStatus === "pending") {
      return (
        <div className="p-8 border border-white/10 bg-black/50 text-center">
          <Lock className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-mono text-lg text-white mb-2">{t("pitchForm.pendingTitle")}</h3>
          <p className="text-muted-foreground text-sm font-mono">{t("pitchForm.pendingBody")}</p>
        </div>
      );
    }
    if (effectiveStatus === "denied") {
      return (
        <div className="p-8 border border-destructive/30 bg-destructive/5 text-center">
          <XCircle className="w-10 h-10 text-destructive mx-auto mb-4" />
          <h3 className="font-mono text-lg text-white mb-2">{t("pitchForm.deniedTitle")}</h3>
          <p className="text-muted-foreground text-sm font-mono">
            {t("pitchForm.deniedBody1")}{" "}
            <a href="mailto:contact@spartancapital.com.au" className="text-accent underline">contact@spartancapital.com.au</a>{" "}
            {t("pitchForm.deniedBody2")}
          </p>
        </div>
      );
    }
    if (effectiveStatus === "revoked") {
      return (
        <div className="p-8 border border-white/10 bg-black/50 text-center">
          <XCircle className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-mono text-lg text-white mb-2">{t("pitchForm.revokedTitle")}</h3>
          <p className="text-muted-foreground text-sm font-mono">
            {t("pitchForm.revokedBody1")}{" "}
            <a href="mailto:contact@spartancapital.com.au" className="text-accent underline">contact@spartancapital.com.au</a>{" "}
            {t("pitchForm.revokedBody2")}
          </p>
        </div>
      );
    }
    if (effectiveStatus === "approved") {
      return (
        <div className="p-8 border border-accent/30 bg-accent/5 text-center">
          <Unlock className="w-10 h-10 text-accent mx-auto mb-4" />
          <h3 className="font-mono text-lg text-white mb-2">{t("pitchForm.approvedTitle")}</h3>
          <p className="text-muted-foreground text-sm font-mono">{t("pitchForm.approvedBody")}</p>
        </div>
      );
    }
  }

  if (submitted) {
    return (
      <div className="p-8 border border-white/10 bg-black/50 text-center">
        <Mail className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
        <h3 className="font-mono text-lg text-white mb-2">{t("pitchForm.submittedTitle")}</h3>
        <p className="text-muted-foreground text-sm font-mono">{t("pitchForm.submittedBody")}</p>
      </div>
    );
  }

  return (
    <div className="border border-white/10 bg-card p-6 md:p-8">
      <div className="mb-6 border-b border-white/10 pb-4">
        <h3 className="font-mono text-xl font-bold flex items-center gap-2">
          <Lock className="w-5 h-5 text-accent" />
          {t("form.title")}
        </h3>
        <p className="text-sm text-muted-foreground mt-2">{t("form.subtitle")}</p>
      </div>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("pitchForm.email")}</FormLabel>
                <FormControl>
                  <Input 
                    type="email"
                    dir="ltr"
                    placeholder={t("pitchForm.emailPlaceholder")} 
                    className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono" 
                    {...field} 
                    onBlur={(e) => {
                      field.onBlur();
                      if (e.target.value && !form.formState.errors.email) {
                        setEmailCheck(e.target.value);
                      }
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("pitchForm.mobile")}</FormLabel>
                <FormControl>
                  <Input
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder={t("pitchForm.mobilePlaceholder")}
                    className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("pitchForm.fullName")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("pitchForm.fullNamePlaceholder")} className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="company"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("pitchForm.company")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("pitchForm.companyPlaceholder")} className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={form.control}
              name="region"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("form.region")}</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full border border-white/10 bg-black px-3 py-2 text-sm font-mono text-white outline-none focus:border-accent"
                      {...field}
                    >
                       <option value="gulf">{t("form.regions.gulf")}</option>
                       <option value="sea">{t("form.regions.sea")}</option>
                       <option value="us">{t("form.regions.us")}</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="investorClassification"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("form.classification")}</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full border border-white/10 bg-black px-3 py-2 text-sm font-mono text-white outline-none focus:border-accent"
                      {...field}
                    >
                       <option value="institutional">{t("form.classifications.institutional")}</option>
                       <option value="family-office">{t("form.classifications.familyOffice")}</option>
                       <option value="wholesale-professional">{t("form.classifications.professional")}</option>
                       <option value="accredited">{t("form.classifications.accredited")}</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ticketSize"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("form.ticket")}</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full border border-white/10 bg-black px-3 py-2 text-sm font-mono text-white outline-none focus:border-accent"
                      {...field}
                    >
                       <option value="under-250k">{t("form.tickets.under250")}</option>
                       <option value="250k-1m">{t("form.tickets.250to1")}</option>
                       <option value="1m-5m">{t("form.tickets.1to5")}</option>
                       <option value="5m-plus">{t("form.tickets.over5")}</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="opportunityInterest"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("form.interest")}</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full border border-white/10 bg-black px-3 py-2 text-sm font-mono text-white outline-none focus:border-accent"
                      {...field}
                    >
                       <option value="hall-1">{t("form.interests.hall1")}</option>
                       <option value="holdco">{t("form.interests.holdco")}</option>
                       <option value="both">{t("form.interests.both")}</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="ndaAcknowledged"
            render={({ field }) => (
              <FormItem>
                <label className="flex cursor-pointer items-start gap-3 border border-white/10 bg-black/40 p-4">
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                    className="mt-0.5 h-4 w-4 accent-white"
                  />
                  <span className="text-xs leading-relaxed text-muted-foreground">
                     {t("form.nda")}
                  </span>
                </label>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            disabled={requestDeck.isPending || checkingStatus}
            className="w-full font-mono font-bold tracking-widest rounded-none border border-accent bg-accent/10 text-accent hover:bg-accent hover:text-black h-12 mt-4"
          >
            {requestDeck.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {t("form.submit")}
          </Button>
        </form>
      </Form>
    </div>
  );
}

export function PitchDeckRequestForm(props: PitchDeckRequestFormProps) {
  return <LandingCopy><PitchDeckRequestFormContent {...props} /></LandingCopy>;
}
