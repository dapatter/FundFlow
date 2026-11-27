import { useState } from "react";
import { useGetCrmCampaigns, useGetCrmDeals } from "@workspace/api-client-react";
import { useAudiencePreview, useContactSources, useSendCampaign } from "@/lib/admin-api";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { MailPlus, Send, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const NONE = "__none__";

const formSchema = z.object({
  name: z.string().min(1, "Required"),
  subject: z.string().min(1, "Required"),
  dealSlug: z.string().optional(),
  source: z.string().optional(),
  engagedOnly: z.boolean().optional(),
  maxRecipients: z.coerce.number().int().min(1).max(2000),
  fromName: z.string().optional(),
  fromEmail: z.string().email().optional().or(z.literal('')),
  htmlContent: z.string().min(10, "Email body too short"),
}).refine(v => v.dealSlug || v.source || v.engagedOnly, {
  message: "Pick a deal, a source, or engaged-only",
  path: ["dealSlug"],
});

export default function CampaignsPage() {
  const { data: campaigns, isLoading: loadingCampaigns } = useGetCrmCampaigns();
  const { data: deals } = useGetCrmDeals();
  const { data: sources } = useContactSources();
  const sendCampaign = useSendCampaign();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isComposing, setIsComposing] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      subject: "",
      dealSlug: "",
      source: "",
      engagedOnly: false,
      maxRecipients: 500,
      fromName: "Spartan Capital Management",
      fromEmail: "dp@spartancapital.com.au",
      htmlContent: "",
    },
  });

  const watchDeal = form.watch("dealSlug");
  const watchSource = form.watch("source");
  const watchEngaged = form.watch("engagedOnly");
  const watchMax = form.watch("maxRecipients");
  const preview = useAudiencePreview({
    dealSlug: watchDeal || undefined,
    source: watchSource || undefined,
    engagedOnly: !!watchEngaged,
  });

  const willSend = preview.data ? Math.min(preview.data.eligible, watchMax || 500) : null;

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    sendCampaign.mutate({
      name: values.name,
      subject: values.subject,
      htmlContent: values.htmlContent,
      dealSlug: values.dealSlug || undefined,
      source: values.source || undefined,
      engagedOnly: values.engagedOnly || undefined,
      fromName: values.fromName || undefined,
      fromEmail: values.fromEmail || undefined,
      maxRecipients: values.maxRecipients,
    }, {
      onSuccess: (res) => {
        toast({ title: "Campaign Sending", description: `Queued to ${res.queued} contacts. Sending in background — refresh history for progress.` });
        setIsComposing(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: ["/api/crm/campaigns"] });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Error sending campaign", description: err instanceof Error ? err.message : "Unknown error" });
      }
    });
  };

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">SEGMENTED BROADCASTS — UNSUBSCRIBED &amp; BOUNCED CONTACTS AUTO-EXCLUDED</p>
        </div>
        {!isComposing ? (
          <Button onClick={() => setIsComposing(true)} className="font-mono text-xs rounded-none">
            <MailPlus className="w-4 h-4 mr-2" /> NEW CAMPAIGN
          </Button>
        ) : (
          <Button variant="outline" onClick={() => setIsComposing(false)} className="font-mono text-xs rounded-none">
            CANCEL
          </Button>
        )}
      </div>

      {isComposing && (
        <Card className="border-primary bg-card shadow-2xl rounded-none">
          <CardHeader className="bg-primary/5 border-b border-primary/20 pb-4">
            <CardTitle className="text-lg">COMPOSE BROADCAST</CardTitle>
            <CardDescription className="font-mono">Pick a segment, check the audience preview, then dispatch. Sends run in the background in safe batches.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">INTERNAL NAME</FormLabel>
                      <FormControl><Input placeholder="e.g. Q3 Update - VTNAM" className="rounded-none border-border focus-visible:ring-primary font-mono text-sm" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="dealSlug" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">DEAL AUDIENCE</FormLabel>
                      <Select onValueChange={(v) => field.onChange(v === NONE ? "" : v)} value={field.value || NONE}>
                        <FormControl>
                          <SelectTrigger className="rounded-none border-border font-mono text-sm uppercase">
                            <SelectValue placeholder="ANY DEAL" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={NONE}>ANY DEAL</SelectItem>
                          {deals?.map(d => (
                            <SelectItem key={d.slug} value={d.slug}>{d.name} ({d.slug})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="source" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">CONTACT SOURCE</FormLabel>
                      <Select onValueChange={(v) => field.onChange(v === NONE ? "" : v)} value={field.value || NONE}>
                        <FormControl>
                          <SelectTrigger className="rounded-none border-border font-mono text-sm">
                            <SelectValue placeholder="ANY SOURCE" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={NONE}>ANY SOURCE</SelectItem>
                          {sources?.map(s => (
                            <SelectItem key={s.source} value={s.source}>{s.source} ({s.count.toLocaleString()})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                  <FormField control={form.control} name="engagedOnly" render={({ field }) => (
                    <FormItem className="flex items-center gap-3 space-y-0 border border-border p-3">
                      <FormControl>
                        <input type="checkbox" checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} className="h-4 w-4 accent-primary" />
                      </FormControl>
                      <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider cursor-pointer">ENGAGED CONTACTS ONLY (OPENED/CLICKED BEFORE)</FormLabel>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="maxRecipients" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">MAX RECIPIENTS (BATCH CAP, MAX 2000)</FormLabel>
                      <FormControl><Input type="number" min={1} max={2000} className="rounded-none border-border focus-visible:ring-primary font-mono text-sm" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="border border-primary/30 bg-primary/5 p-3 font-mono text-xs space-y-1">
                    <div className="flex items-center gap-2 text-muted-foreground"><Users className="w-3.5 h-3.5" /> AUDIENCE PREVIEW</div>
                    {!(watchDeal || watchSource || watchEngaged) ? (
                      <div className="text-muted-foreground">Select a segment to preview</div>
                    ) : preview.isLoading ? (
                      <div className="text-muted-foreground">Counting…</div>
                    ) : preview.data ? (
                      <>
                        <div>ELIGIBLE: <span className="text-primary font-bold">{preview.data.eligible.toLocaleString()}</span> · WILL SEND: <span className="font-bold">{willSend?.toLocaleString()}</span></div>
                        <div className="flex items-center gap-1 text-muted-foreground"><ShieldCheck className="w-3.5 h-3.5" /> {preview.data.excluded.toLocaleString()} excluded (unsubscribed/bounced)</div>
                      </>
                    ) : (
                      <div className="text-destructive">Preview failed</div>
                    )}
                  </div>
                </div>

                <FormField control={form.control} name="subject" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">EMAIL SUBJECT</FormLabel>
                    <FormControl><Input placeholder="Important updates regarding your investment..." className="rounded-none border-border focus-visible:ring-primary text-sm" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField control={form.control} name="fromName" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">FROM NAME</FormLabel>
                      <FormControl><Input className="rounded-none border-border focus-visible:ring-primary text-sm" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="fromEmail" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">FROM EMAIL</FormLabel>
                      <FormControl><Input type="email" className="rounded-none border-border focus-visible:ring-primary text-sm font-mono" {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>

                <FormField control={form.control} name="htmlContent" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs text-muted-foreground tracking-wider">HTML CONTENT</FormLabel>
                    <FormControl>
                      <Textarea placeholder="<h1>Update</h1><p>Content goes here...</p>" className="min-h-[250px] font-mono text-xs rounded-none border-border focus-visible:ring-primary bg-secondary/30" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={sendCampaign.isPending || !willSend} className="font-mono uppercase tracking-wider rounded-none min-w-[150px]">
                    {sendCampaign.isPending ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                    {willSend ? `DISPATCH TO ${willSend.toLocaleString()}` : "DISPATCH"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      <Card className="border-border rounded-none shadow-none flex-1 flex flex-col min-h-0">
        <CardHeader className="py-4 border-b border-border bg-card">
          <CardTitle className="text-sm font-mono tracking-widest text-muted-foreground">CAMPAIGN HISTORY</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-auto flex-1">
          <Table>
            <TableHeader className="bg-secondary/50 sticky top-0">
              <TableRow>
                <TableHead className="font-mono text-xs">NAME</TableHead>
                <TableHead className="font-mono text-xs">SUBJECT</TableHead>
                <TableHead className="font-mono text-xs">STATUS</TableHead>
                <TableHead className="font-mono text-xs text-right">RECIPIENTS</TableHead>
                <TableHead className="font-mono text-xs text-right">DELIVERED</TableHead>
                <TableHead className="font-mono text-xs text-right">SENT DATE</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingCampaigns ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-mono">LOADING HISTORY...</TableCell>
                </TableRow>
              ) : campaigns?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-mono">NO CAMPAIGNS SENT YET.</TableCell>
                </TableRow>
              ) : (
                campaigns?.map((c) => (
                  <TableRow key={c.id} className="hover:bg-secondary/50 transition-colors">
                    <TableCell className="font-medium text-sm">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm truncate max-w-[200px]">{c.subject}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`font-mono text-[10px] uppercase rounded-none border-border ${c.status === 'sent' ? 'bg-primary/10 text-primary border-primary/20' : ''}`}>
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">{c.totalRecipients ?? '--'}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{c.delivered ?? '--'}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-muted-foreground">
                      {format(new Date(c.createdAt), 'yyyy-MM-dd HH:mm')}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
