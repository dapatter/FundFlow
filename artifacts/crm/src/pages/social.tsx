import { useEffect, useState } from "react";
import { useGetCrmDeals } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Sparkles, Copy, Send, Twitter, Linkedin, RefreshCw, CheckCheck, CalendarClock, Trash2, ListChecks } from "lucide-react";

type Platform = "x" | "linkedin" | "both";
type Tab = "compose" | "plan" | "queue";

interface GenerateResult {
  x: string | null;
  linkedin: string | null;
  xCharCount: number | null;
  model: string;
}

interface PlanItem {
  platform: "twitter" | "linkedin";
  content: string;
  scheduledFor: string; // ISO
}

interface QueuePost {
  id: string;
  content: string;
  platforms: string[];
  status: string;
  scheduledFor: string | null;
  postedAt: string | null;
  errorMessage: string | null;
}

function CharCounter({ text, max }: { text: string; max: number }) {
  const len = text.length;
  const over = len > max;
  return (
    <span className={`font-mono text-xs ${over ? "text-red-500" : len > max * 0.9 ? "text-yellow-500" : "text-muted-foreground"}`}>
      {len}/{max}
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button variant="outline" size="sm" onClick={handleCopy} className="font-mono text-xs rounded-none gap-1.5">
      {copied ? <CheckCheck className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
      {copied ? "COPIED" : "COPY"}
    </Button>
  );
}

function PlatformIcon({ platform }: { platform: string }) {
  return platform === "twitter" || platform === "x"
    ? <Twitter className="w-4 h-4 text-[#1DA1F2]" />
    : <Linkedin className="w-4 h-4 text-[#0A66C2]" />;
}

// Convert ISO ↔ datetime-local (browser local time)
function isoToLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function localToIso(local: string): string {
  return new Date(local).toISOString();
}
function fmtWhen(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-AU", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function SocialPage() {
  const { data: deals } = useGetCrmDeals();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("plan");

  // ── Compose (single post) state ──
  const [dealId, setDealId] = useState("");
  const [platform, setPlatform] = useState<Platform>("both");
  const [customPrompt, setCustomPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [editedX, setEditedX] = useState("");
  const [editedLinkedIn, setEditedLinkedIn] = useState("");
  const [posting, setPosting] = useState<"x" | "linkedin" | null>(null);

  // ── Plan state ──
  const [planDealId, setPlanDealId] = useState("");
  const [planPrompt, setPlanPrompt] = useState("");
  const [planDays, setPlanDays] = useState(7);
  const [planX, setPlanX] = useState(3);
  const [planLi, setPlanLi] = useState(2);
  const [planGenerating, setPlanGenerating] = useState(false);
  const [plan, setPlan] = useState<PlanItem[] | null>(null);
  const [scheduling, setScheduling] = useState(false);

  // ── Autopilot state ──
  const [autopilot, setAutopilot] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/crm/social/autopilot", { credentials: "include" })
      .then(r => r.json()).then(d => setAutopilot(!!d.enabled)).catch(() => {});
  }, []);
  const toggleAutopilot = async () => {
    const next = !autopilot;
    setAutopilot(next);
    try {
      await fetch("/api/crm/social/autopilot", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ enabled: next }),
      });
      toast({ title: next ? "Autopilot ON — the queue refills itself" : "Autopilot OFF" });
    } catch { setAutopilot(!next); }
  };

  // ── Queue state ──
  const [queue, setQueue] = useState<{ upcoming: QueuePost[]; recent: QueuePost[] } | null>(null);
  const [queueLoading, setQueueLoading] = useState(false);

  const loadQueue = async () => {
    setQueueLoading(true);
    try {
      const resp = await fetch("/api/crm/social/queue", { credentials: "include" });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Failed to load queue");
      setQueue(data);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Failed to load queue", description: err.message });
    } finally {
      setQueueLoading(false);
    }
  };
  useEffect(() => { if (tab === "queue") loadQueue(); }, [tab]);

  const generate = async () => {
    if (!dealId && !customPrompt.trim()) {
      toast({ variant: "destructive", title: "Provide a deal or custom context to generate copy." });
      return;
    }
    setGenerating(true);
    setResult(null);
    try {
      const resp = await fetch("/api/crm/social/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ deal_id: dealId || undefined, platform, custom_prompt: customPrompt || undefined }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Generation failed");
      setResult(data);
      setEditedX(data.x || "");
      setEditedLinkedIn(data.linkedin || "");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Generation failed", description: err.message });
    } finally {
      setGenerating(false);
    }
  };

  const postTo = async (p: "x" | "linkedin") => {
    const content = p === "x" ? editedX : editedLinkedIn;
    if (!content.trim()) return;
    if (p === "x" && content.length > 280) {
      toast({ variant: "destructive", title: "X post exceeds 280 characters", description: "Please shorten before posting." });
      return;
    }
    setPosting(p);
    try {
      const resp = await fetch("/api/crm/social/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ platform: p, content }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || "Post failed");
      toast({ title: `Posted to ${p === "x" ? "X (Twitter)" : "LinkedIn"}`, description: data.postId ? `Post ID: ${data.postId}` : "Published successfully." });
    } catch (err: any) {
      toast({ variant: "destructive", title: `Failed to post to ${p === "x" ? "X" : "LinkedIn"}`, description: err.message });
    } finally {
      setPosting(null);
    }
  };

  const generatePlan = async () => {
    if (!planDealId && !planPrompt.trim()) {
      toast({ variant: "destructive", title: "Provide a deal or context for the plan." });
      return;
    }
    setPlanGenerating(true);
    setPlan(null);
    try {
      const resp = await fetch("/api/crm/social/plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          deal_id: planDealId || undefined,
          custom_prompt: planPrompt || undefined,
          days: planDays,
          x_posts: planX,
          linkedin_posts: planLi,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Plan generation failed");
      setPlan(data.plan);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Plan generation failed", description: err.message });
    } finally {
      setPlanGenerating(false);
    }
  };

  const updatePlanItem = (idx: number, patch: Partial<PlanItem>) => {
    setPlan(prev => prev ? prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)) : prev);
  };
  const removePlanItem = (idx: number) => {
    setPlan(prev => prev ? prev.filter((_, i) => i !== idx) : prev);
  };

  const scheduleAll = async () => {
    if (!plan || plan.length === 0) return;
    const overLimit = plan.filter(p => p.platform === "twitter" && p.content.length > 280);
    if (overLimit.length) {
      toast({ variant: "destructive", title: `${overLimit.length} X post(s) exceed 280 characters`, description: "Shorten them before scheduling." });
      return;
    }
    setScheduling(true);
    try {
      const resp = await fetch("/api/crm/social/plan/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ posts: plan }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || "Scheduling failed");
      toast({ title: `${data.scheduled} posts scheduled`, description: "They will publish automatically at their set times." });
      setPlan(null);
      setTab("queue");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Scheduling failed", description: err.message });
    } finally {
      setScheduling(false);
    }
  };

  const deleteQueued = async (id: string) => {
    try {
      const resp = await fetch(`/api/crm/social/queue/${id}`, { method: "DELETE", credentials: "include" });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.error || "Delete failed");
      toast({ title: "Post removed from queue" });
      loadQueue();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Failed to remove post", description: err.message });
    }
  };

  const PLATFORM_OPTS: { value: Platform; label: string }[] = [
    { value: "both", label: "Both" },
    { value: "x", label: "X (Twitter)" },
    { value: "linkedin", label: "LinkedIn" },
  ];

  const TABS: { value: Tab; label: string; icon: React.ReactNode }[] = [
    { value: "plan", label: "WEEKLY PLAN", icon: <CalendarClock className="w-3.5 h-3.5" /> },
    { value: "compose", label: "SINGLE POST", icon: <Sparkles className="w-3.5 h-3.5" /> },
    { value: "queue", label: "QUEUE", icon: <ListChecks className="w-3.5 h-3.5" /> },
  ];

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      scheduled: "border-blue-500 text-blue-400",
      posted: "border-green-500 text-green-400",
      failed: "border-red-500 text-red-400",
      draft: "border-muted text-muted-foreground",
    };
    return <Badge variant="outline" className={`font-mono text-[10px] rounded-none uppercase ${map[s] || "border-muted text-muted-foreground"}`}>{s}</Badge>;
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Social Publisher</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">AI-GENERATED, AUTO-SCHEDULED POSTS FOR X & LINKEDIN</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        {TABS.map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`flex items-center gap-1.5 font-mono text-xs px-4 py-2.5 border-b-2 -mb-px transition-colors ${
              tab === t.value ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
            data-testid={`tab-${t.value}`}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* ── WEEKLY PLAN ── */}
      {tab === "plan" && (
        <div className="space-y-6">
          {autopilot !== null && (
            <div className="border border-border bg-card px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className={`inline-block w-2 h-2 rounded-full ${autopilot ? "bg-green-400" : "bg-muted-foreground"}`} />
                <span className="font-mono text-xs uppercase">Autopilot {autopilot ? "ON" : "OFF"}</span>
                <span className="font-mono text-xs text-muted-foreground hidden sm:inline">— when the queue runs low, the AI writes and schedules the next week automatically</span>
              </div>
              <Button variant="outline" size="sm" onClick={toggleAutopilot} className="font-mono text-xs rounded-none">
                {autopilot ? "TURN OFF" : "TURN ON"}
              </Button>
            </div>
          )}
          <div className="border border-border bg-card p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-mono text-xs text-muted-foreground uppercase">Deal</label>
                <select
                  value={planDealId}
                  onChange={e => setPlanDealId(e.target.value)}
                  className="w-full bg-background border border-border text-foreground font-mono text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
                  data-testid="select-plan-deal"
                >
                  <option value="">— Select deal (optional) —</option>
                  {deals?.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="font-mono text-xs text-muted-foreground uppercase">Days</label>
                  <input type="number" min={1} max={31} value={planDays} onChange={e => setPlanDays(Number(e.target.value))}
                    className="w-full bg-background border border-border text-foreground font-mono text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-mono text-xs text-muted-foreground uppercase">X Posts</label>
                  <input type="number" min={0} max={14} value={planX} onChange={e => setPlanX(Number(e.target.value))}
                    className="w-full bg-background border border-border text-foreground font-mono text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-mono text-xs text-muted-foreground uppercase">LinkedIn</label>
                  <input type="number" min={0} max={14} value={planLi} onChange={e => setPlanLi(Number(e.target.value))}
                    className="w-full bg-background border border-border text-foreground font-mono text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-xs text-muted-foreground uppercase">Additional Context / Angle</label>
              <Textarea
                value={planPrompt}
                onChange={e => setPlanPrompt(e.target.value)}
                placeholder="e.g. Push the infrastructure-layer narrative: not another AI application — the critical infrastructure layer. A$12m bridge, 29.9% base case IRR, limited allocations."
                className="font-mono text-sm bg-background border-border rounded-none resize-none min-h-[80px]"
              />
            </div>

            <Button onClick={generatePlan} disabled={planGenerating} className="font-mono text-xs uppercase gap-2 rounded-none" data-testid="button-generate-plan">
              {planGenerating ? (
                <><RefreshCw className="w-3.5 h-3.5 animate-spin" />GENERATING PLAN...</>
              ) : (
                <><Sparkles className="w-3.5 h-3.5" />GENERATE {planX + planLi} POSTS OVER {planDays} DAYS</>
              )}
            </Button>
          </div>

          {plan && plan.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs text-muted-foreground uppercase">{plan.length} posts — edit copy & times, then schedule</p>
                <Button onClick={scheduleAll} disabled={scheduling} className="font-mono text-xs uppercase gap-2 rounded-none" data-testid="button-schedule-all">
                  {scheduling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CalendarClock className="w-3.5 h-3.5" />}
                  SCHEDULE ALL {plan.length}
                </Button>
              </div>

              {plan.map((item, idx) => (
                <div key={idx} className="border border-border bg-card p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={item.platform} />
                      <span className="font-mono text-xs font-bold uppercase">{item.platform === "twitter" ? "X (Twitter)" : "LinkedIn"}</span>
                      {item.platform === "twitter" && <CharCounter text={item.content} max={280} />}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="datetime-local"
                        value={isoToLocal(item.scheduledFor)}
                        onChange={e => e.target.value && updatePlanItem(idx, { scheduledFor: localToIso(e.target.value) })}
                        className="bg-background border border-border text-foreground font-mono text-xs px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <Button variant="outline" size="sm" onClick={() => removePlanItem(idx)} className="rounded-none px-2">
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    value={item.content}
                    onChange={e => updatePlanItem(idx, { content: e.target.value })}
                    className={`font-mono text-sm bg-background rounded-none resize-none ${item.platform === "twitter" ? "min-h-[80px]" : "min-h-[160px]"} ${item.platform === "twitter" && item.content.length > 280 ? "border-red-500" : "border-border"}`}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── SINGLE POST (existing compose flow) ── */}
      {tab === "compose" && (
        <div className="space-y-6">
          <div className="border border-border bg-card p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-mono text-xs text-muted-foreground uppercase">Deal</label>
                <select
                  value={dealId}
                  onChange={e => setDealId(e.target.value)}
                  className="w-full bg-background border border-border text-foreground font-mono text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">— Select deal (optional) —</option>
                  {deals?.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-xs text-muted-foreground uppercase">Platform</label>
                <div className="flex gap-2">
                  {PLATFORM_OPTS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setPlatform(opt.value)}
                      className={`flex-1 border font-mono text-xs py-2 px-2 transition-colors ${
                        platform === opt.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono text-xs text-muted-foreground uppercase">Additional Context / Custom Prompt</label>
              <Textarea
                value={customPrompt}
                onChange={e => setCustomPrompt(e.target.value)}
                placeholder="e.g. World's fastest-growing sport + Vietnam. $2.5M raise for padel facilities (Da Nang first). Strong IRR targets. Exclusive Laykold rights. Min $50k (wholesale). 8 spots left after 42 expressions of interest."
                className="font-mono text-sm bg-background border-border rounded-none resize-none min-h-[100px]"
              />
            </div>

            <Button onClick={generate} disabled={generating} className="font-mono text-xs uppercase gap-2 rounded-none">
              {generating ? (
                <><RefreshCw className="w-3.5 h-3.5 animate-spin" />GENERATING...</>
              ) : (
                <><Sparkles className="w-3.5 h-3.5" />GENERATE POSTS</>
              )}
            </Button>
          </div>

          {result && (
            <div className="space-y-4">
              {result.x !== null && (platform === "x" || platform === "both") && (
                <div className="border border-border bg-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Twitter className="w-4 h-4 text-[#1DA1F2]" />
                      <span className="font-mono text-xs font-bold uppercase text-foreground">X (Twitter)</span>
                      <Badge variant="outline" className="font-mono text-[10px] rounded-none border-muted text-muted-foreground">280 CHAR LIMIT</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <CharCounter text={editedX} max={280} />
                      <CopyButton text={editedX} />
                      <Button
                        size="sm"
                        onClick={() => postTo("x")}
                        disabled={posting === "x" || !editedX || editedX.length > 280}
                        className="font-mono text-xs rounded-none gap-1.5"
                      >
                        {posting === "x" ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                        POST NOW
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    value={editedX}
                    onChange={e => setEditedX(e.target.value)}
                    className={`font-mono text-sm bg-background rounded-none resize-none min-h-[100px] ${editedX.length > 280 ? "border-red-500" : "border-border"}`}
                  />
                </div>
              )}

              {result.linkedin !== null && (platform === "linkedin" || platform === "both") && (
                <div className="border border-border bg-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Linkedin className="w-4 h-4 text-[#0A66C2]" />
                      <span className="font-mono text-xs font-bold uppercase text-foreground">LinkedIn</span>
                      <Badge variant="outline" className="font-mono text-[10px] rounded-none border-muted text-muted-foreground">PROFESSIONAL NARRATIVE</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <CopyButton text={editedLinkedIn} />
                      <Button
                        size="sm"
                        onClick={() => postTo("linkedin")}
                        disabled={posting === "linkedin" || !editedLinkedIn}
                        className="font-mono text-xs rounded-none gap-1.5"
                      >
                        {posting === "linkedin" ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                        POST NOW
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    value={editedLinkedIn}
                    onChange={e => setEditedLinkedIn(e.target.value)}
                    className="font-mono text-sm bg-background border-border rounded-none resize-none min-h-[220px]"
                  />
                </div>
              )}

              <p className="text-[10px] font-mono text-muted-foreground">Generated by {result.model}. Review and edit before posting.</p>
            </div>
          )}
        </div>
      )}

      {/* ── QUEUE ── */}
      {tab === "queue" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs text-muted-foreground uppercase">Scheduled posts publish automatically at their set time</p>
            <Button variant="outline" size="sm" onClick={loadQueue} disabled={queueLoading} className="font-mono text-xs rounded-none gap-1.5">
              <RefreshCw className={`w-3 h-3 ${queueLoading ? "animate-spin" : ""}`} />REFRESH
            </Button>
          </div>

          <div className="space-y-2">
            <h2 className="font-mono text-xs font-bold uppercase text-foreground">Upcoming ({queue?.upcoming.length ?? 0})</h2>
            {queue?.upcoming.length === 0 && <p className="font-mono text-xs text-muted-foreground border border-dashed border-border p-6 text-center">Nothing queued. Generate a weekly plan to fill the pipeline.</p>}
            {queue?.upcoming.map(p => (
              <div key={p.id} className="border border-border bg-card p-4 flex items-start gap-3">
                <div className="pt-0.5"><PlatformIcon platform={(p.platforms as string[])[0] || ""} /></div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {statusBadge(p.status)}
                    <span className="font-mono text-xs text-muted-foreground">{fmtWhen(p.scheduledFor)}</span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap break-words">{p.content}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => deleteQueued(p.id)} className="rounded-none px-2 shrink-0">
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h2 className="font-mono text-xs font-bold uppercase text-foreground">History</h2>
            {queue?.recent.length === 0 && <p className="font-mono text-xs text-muted-foreground border border-dashed border-border p-6 text-center">No posts yet.</p>}
            {queue?.recent.map(p => (
              <div key={p.id} className="border border-border bg-card p-4 flex items-start gap-3">
                <div className="pt-0.5"><PlatformIcon platform={(p.platforms as string[])[0] || ""} /></div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {statusBadge(p.status)}
                    <span className="font-mono text-xs text-muted-foreground">{fmtWhen(p.postedAt || p.scheduledFor)}</span>
                    {p.errorMessage && <span className="font-mono text-[10px] text-red-400">{p.errorMessage}</span>}
                  </div>
                  <p className="text-sm whitespace-pre-wrap break-words">{p.content}</p>
                </div>
                {(p.status === "failed" || p.status === "draft") && (
                  <Button variant="outline" size="sm" onClick={() => deleteQueued(p.id)} className="rounded-none px-2 shrink-0">
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
