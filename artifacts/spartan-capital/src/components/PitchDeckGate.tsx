import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Lock, Presentation, CheckCircle, Clock, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";

const requestSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  company: z.string().optional(),
  message: z.string().optional(),
});

const unlockSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  token: z.string().min(6, "Please enter your access token"),
});

type RequestValues = z.infer<typeof requestSchema>;
type UnlockValues = z.infer<typeof unlockSchema>;

type StatusResult = { status: "pending" | "approved" | "denied" | "none"; token?: string };

export default function PitchDeckGate() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [submitted, setSubmitted] = useState(false);
  const [mode, setMode] = useState<"request" | "unlock">("request");
  const [unlocked, setUnlocked] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (!token) return;
    fetch(`/api/pitch-deck/verify?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.valid) {
          setUnlocked(true);
          setAccessToken(token);
        } else if (data.expired) {
          setLocation("/?linkExpired=1");
        }
      })
      .catch(() => {});
  }, [setLocation]);

  const requestForm = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { name: "", email: "", company: "", message: "" },
  });

  const unlockForm = useForm<UnlockValues>({
    resolver: zodResolver(unlockSchema),
    defaultValues: { email: "", token: "" },
  });

  const requestMutation = useMutation({
    mutationFn: async (data: RequestValues) => {
      const res = await apiRequest("POST", "/api/pitch-deck/request", data);
      return res.json() as Promise<{ success: boolean }>;
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: (err: any) => {
      const msg = err?.message || "Something went wrong. Please try again.";
      if (msg.includes("already submitted") || msg.includes("already have a pending")) {
        setSubmitted(true);
      } else {
        toast({ title: "Error", description: msg, variant: "destructive" });
      }
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: UnlockValues) => {
      const res = await apiRequest("GET", `/api/pitch-deck/verify?email=${encodeURIComponent(data.email)}&token=${encodeURIComponent(data.token)}`);
      return res.json() as Promise<{ valid: boolean; status: string }>;
    },
    onSuccess: (data) => {
      if (data.valid) {
        setUnlocked(true);
        setAccessToken(unlockForm.getValues("token"));
      } else {
        toast({ title: "Access denied", description: "Invalid email or token. Please check and try again.", variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Could not verify your access token.", variant: "destructive" });
    },
  });

  if (unlocked && accessToken) {
    return (
      <div className="bg-gradient-to-br from-green-900/40 to-emerald-900/30 border border-green-500/30 rounded-xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <div className="p-4 bg-green-500/20 rounded-full">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
        </div>
        <div>
          <h3 className="text-xl font-bold text-white mb-2">Access Granted</h3>
          <p className="text-gray-300 text-sm">You now have full access to the VTNAM Sports investor pitch deck.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto justify-center">
          <Link href={`/pitch-deck?token=${encodeURIComponent(accessToken)}`}>
            <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white gap-2 w-full sm:w-auto">
              <Presentation className="w-5 h-5" />
              View Slide Deck
            </Button>
          </Link>
          <Button
            size="lg"
            variant="outline"
            className="border-green-500/40 text-green-300 hover:bg-green-500/10 gap-2 w-full sm:w-auto"
            onClick={() => {
              const a = document.createElement("a");
              a.href = "/api/download/deck";
              a.download = "Vietnam-Padel-Investment-Deck.pdf";
              a.click();
            }}
          >
            <Download className="w-4 h-4" />
            Download PDF
          </Button>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="bg-gradient-to-br from-blue-900/40 to-indigo-900/30 border border-blue-500/30 rounded-xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <div className="p-4 bg-blue-500/20 rounded-full">
            <Clock className="w-10 h-10 text-blue-400" />
          </div>
        </div>
        <div>
          <h3 className="text-xl font-bold text-white mb-2">Request Received</h3>
          <p className="text-gray-300 text-sm max-w-sm mx-auto">
            We'll review your request and send your access token by email within 24 hours.
          </p>
        </div>
        <p className="text-gray-400 text-xs">Already have a token? <button onClick={() => setMode("unlock")} className="text-blue-400 underline">Enter it here</button></p>
        {mode === "unlock" && (
          <div className="mt-4 text-left">
            <Form {...unlockForm}>
              <form onSubmit={unlockForm.handleSubmit((d) => verifyMutation.mutate(d))} className="space-y-3">
                <FormField control={unlockForm.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-300 text-sm">Email</FormLabel>
                    <FormControl><Input {...field} type="email" placeholder="your@email.com" className="bg-white/10 border-white/20 text-white placeholder:text-gray-500" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={unlockForm.control} name="token" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-300 text-sm">Access Token</FormLabel>
                    <FormControl><Input {...field} placeholder="Paste your token" className="bg-white/10 border-white/20 text-white placeholder:text-gray-500" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" disabled={verifyMutation.isPending} className="w-full bg-blue-600 hover:bg-blue-700">
                  {verifyMutation.isPending ? "Verifying…" : "Unlock Deck"}
                </Button>
              </form>
            </Form>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-slate-900/80 to-slate-800/60 border border-white/10 rounded-xl overflow-hidden">
      <div className="p-6 border-b border-white/10 flex items-center gap-3">
        <div className="p-2 bg-white/10 rounded-lg">
          <Lock className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h3 className="font-bold text-white">Investor Pitch Deck</h3>
          <p className="text-gray-400 text-xs">Full financials, projections & investment terms</p>
        </div>
      </div>

      <div className="p-6 space-y-1 mb-2">
        <div className="flex gap-2 text-xs text-gray-400 mb-4">
          <button
            onClick={() => setMode("request")}
            className={`px-3 py-1 rounded-full border transition-colors ${mode === "request" ? "border-amber-500/50 text-amber-400 bg-amber-500/10" : "border-white/10 hover:border-white/20"}`}
          >
            Request Access
          </button>
          <button
            onClick={() => setMode("unlock")}
            className={`px-3 py-1 rounded-full border transition-colors ${mode === "unlock" ? "border-amber-500/50 text-amber-400 bg-amber-500/10" : "border-white/10 hover:border-white/20"}`}
          >
            I Have a Token
          </button>
        </div>

        {mode === "request" ? (
          <Form {...requestForm}>
            <form onSubmit={requestForm.handleSubmit((d) => requestMutation.mutate(d))} className="space-y-3">
              <FormField control={requestForm.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300 text-sm">Full Name</FormLabel>
                  <FormControl><Input {...field} placeholder="John Smith" className="bg-white/10 border-white/20 text-white placeholder:text-gray-500" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={requestForm.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300 text-sm">Email Address</FormLabel>
                  <FormControl><Input {...field} type="email" placeholder="john@example.com" className="bg-white/10 border-white/20 text-white placeholder:text-gray-500" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={requestForm.control} name="company" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300 text-sm">Company / Fund <span className="text-gray-500">(optional)</span></FormLabel>
                  <FormControl><Input {...field} placeholder="Acme Capital" className="bg-white/10 border-white/20 text-white placeholder:text-gray-500" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <Button type="submit" disabled={requestMutation.isPending} className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                {requestMutation.isPending ? "Sending…" : "Request Access"}
              </Button>
              <p className="text-gray-500 text-xs text-center">We typically respond within 24 hours</p>
            </form>
          </Form>
        ) : (
          <Form {...unlockForm}>
            <form onSubmit={unlockForm.handleSubmit((d) => verifyMutation.mutate(d))} className="space-y-3">
              <FormField control={unlockForm.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300 text-sm">Email Address</FormLabel>
                  <FormControl><Input {...field} type="email" placeholder="your@email.com" className="bg-white/10 border-white/20 text-white placeholder:text-gray-500" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={unlockForm.control} name="token" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-300 text-sm">Access Token</FormLabel>
                  <FormControl><Input {...field} placeholder="Paste your token from the email" className="bg-white/10 border-white/20 text-white placeholder:text-gray-500" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <Button type="submit" disabled={verifyMutation.isPending} className="w-full bg-amber-600 hover:bg-amber-700 text-white">
                {verifyMutation.isPending ? "Verifying…" : "Unlock Pitch Deck"}
              </Button>
            </form>
          </Form>
        )}
      </div>
    </div>
  );
}
