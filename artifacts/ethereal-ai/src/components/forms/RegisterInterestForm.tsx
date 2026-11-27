import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSubmitEnquiry } from "@/hooks/use-api";
import { useState } from "react";
import { ShieldCheck, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

const enquirySchema = z.object({
  fullName: z.string().min(2, "registerForm.errNameRequired"),
  email: z.string().email("registerForm.errEmailInvalid"),
  phone: z.string().min(5, "registerForm.errPhoneRequired"),
  investmentAmount: z.string().min(1, "registerForm.errAmountRequired"),
  message: z.string().optional()
});

export function RegisterInterestForm() {
  const { t } = useTranslation();
  const [success, setSuccess] = useState(false);
  const submitEnquiry = useSubmitEnquiry();
  
  const form = useForm<z.infer<typeof enquirySchema>>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      investmentAmount: "",
      message: ""
    }
  });

  const onSubmit = (values: z.infer<typeof enquirySchema>) => {
    submitEnquiry.mutate({
      name: values.fullName,
      email: values.email,
      phone: values.phone,
      investmentAmount: values.investmentAmount,
      message: values.message,
      country: '',
      city: ''
    }, {
      onSuccess: () => {
        setSuccess(true);
      }
    });
  };

  if (success) {
    return (
      <div className="p-8 border border-accent/30 bg-accent/5 text-center flex flex-col items-center">
        <ShieldCheck className="w-12 h-12 text-accent mb-4" />
        <h3 className="text-xl font-mono font-bold text-white mb-2">{t("registerForm.successTitle")}</h3>
        <p className="text-muted-foreground">{t("registerForm.successBody")}</p>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("registerForm.fullName")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("registerForm.fullNamePlaceholder")} className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("registerForm.email")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("registerForm.emailPlaceholder")} className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("registerForm.phone")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("registerForm.phonePlaceholder")} className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="investmentAmount"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("registerForm.investment")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-black border-white/10 rounded-none focus:ring-accent font-mono">
                      <SelectValue placeholder={t("registerForm.investmentPlaceholder")} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-black border-white/10 rounded-none font-mono">
                    <SelectItem value="A$25,000">A$25,000</SelectItem>
                    <SelectItem value="A$50,000">A$50,000</SelectItem>
                    <SelectItem value="A$100,000">A$100,000</SelectItem>
                    <SelectItem value="A$250,000">A$250,000</SelectItem>
                    <SelectItem value="A$500,000+">A$500,000+</SelectItem>
                    <SelectItem value="Custom">{t("registerForm.investmentCustom")}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-mono text-xs text-muted-foreground uppercase">{t("registerForm.message")}</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder={t("registerForm.messagePlaceholder")} 
                  className="bg-black border-white/10 rounded-none focus-visible:ring-accent font-mono min-h-[100px]" 
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button 
          type="submit" 
          disabled={submitEnquiry.isPending}
          className="w-full font-mono font-bold tracking-widest rounded-none bg-white text-black hover:bg-white/90 h-12"
        >
          {submitEnquiry.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          {t("registerForm.submit")}
        </Button>
      </form>
    </Form>
  );
}
