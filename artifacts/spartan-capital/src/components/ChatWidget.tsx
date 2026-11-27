import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Send, X } from "lucide-react";
import { apiUrl } from "@/lib/api-base";

type Msg = { role: "user" | "assistant"; content: string };


const SITE = "vtnam";
const GREETING =
  "Hi! I'm the VTNAM Sports assistant. Ask me anything about the padel investment opportunity in Da Nang and Hoi An.";
const LEAD_KEY = `chat-lead-token:${SITE}`;

function loadLeadToken(): string | null {
  try {
    return sessionStorage.getItem(LEAD_KEY);
  } catch {
    return null;
  }
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leadToken, setLeadToken] = useState<string | null>(loadLeadToken);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open, showLeadForm]);

  async function askAssistant(history: Msg[], activeToken: string | null): Promise<void> {
    setLoading(true);
    try {
      const res = await fetch(apiUrl("/api/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site: SITE, messages: history, leadToken: activeToken ?? undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || (!data.reply && !data.needsLead)) {
        throw new Error(data.error || "Something went wrong. Please try again.");
      }
      if (data.needsLead && !activeToken) {
        // Assistant needs contact details before answering further.
        setPendingQuestion(history[history.length - 1]?.content ?? null);
        setMessages([...history, { role: "assistant", content: data.reply }]);
        setShowLeadForm(true);
        return;
      }
      setMessages([...history, { role: "assistant", content: data.reply }]);
    } finally {
      setLoading(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || loading || leadSubmitting) return;
    setError(null);
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    try {
      await askAssistant(next, leadToken);
    } catch (e: any) {
      setError(e?.message || "Something went wrong. Please try again.");
      // Drop the failed turn and restore the input so the user can retry
      setMessages(messages);
      setInput(text);
    }
  }

  async function submitLead(e: React.FormEvent) {
    e.preventDefault();
    const name = leadName.trim();
    const email = leadEmail.trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || leadSubmitting) return;
    setError(null);
    setLeadSubmitting(true);
    try {
      const res = await fetch(apiUrl("/api/chat/lead"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site: SITE, name, email, question: pendingQuestion ?? undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.leadToken) throw new Error(data.error || "Failed to save your details. Please try again.");
      const token: string = data.leadToken;
      setLeadToken(token);
      try {
        sessionStorage.setItem(LEAD_KEY, token);
      } catch {
        /* ignore */
      }
      setShowLeadForm(false);
      setPendingQuestion(null);
      // Re-ask the question that triggered the gate, now with the lead attached.
      const lastUserIdx = messages.map((m) => m.role).lastIndexOf("user");
      if (lastUserIdx >= 0) {
        await askAssistant(messages.slice(0, lastUserIdx + 1), token);
      }
    } catch (e: any) {
      setError(e?.message || "Failed to save your details. Please try again.");
    } finally {
      setLeadSubmitting(false);
    }
  }

  return (
    <>
      {open && (
        <div
          className="fixed bottom-24 right-4 z-50 flex h-[28rem] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
          data-testid="chat-widget-panel"
        >
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
            <div className="text-sm font-semibold">Ask about the investment</div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded p-1 hover:opacity-80"
              data-testid="chat-close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-muted px-3 py-2 text-foreground">
              {GREETING}
            </div>
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-primary px-3 py-2 text-primary-foreground"
                    : "max-w-[85%] rounded-xl rounded-tl-sm bg-muted px-3 py-2 text-foreground"
                }
              >
                {m.content}
              </div>
            ))}
            {showLeadForm && (
              <form
                onSubmit={submitLead}
                className="space-y-2 rounded-xl border border-border bg-muted/50 p-3"
                data-testid="chat-lead-form"
              >
                <input
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Your name"
                  maxLength={200}
                  required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  data-testid="chat-lead-name"
                />
                <input
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  type="email"
                  placeholder="Your email"
                  maxLength={254}
                  required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                  data-testid="chat-lead-email"
                />
                <button
                  type="submit"
                  disabled={leadSubmitting || !leadName.trim() || !leadEmail.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                  data-testid="chat-lead-submit"
                >
                  {leadSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Continue the conversation"}
                </button>
              </form>
            )}
            {loading && (
              <div className="max-w-[85%] rounded-xl bg-muted px-3 py-2 text-muted-foreground">
                Thinking…
              </div>
            )}
            {error && <div className="text-xs text-destructive">{error}</div>}
            <div ref={bottomRef} />
          </div>
          <form
            className="flex items-center gap-2 border-t border-border p-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your question…"
              maxLength={2000}
              disabled={showLeadForm}
              className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              data-testid="chat-input"
            />
            <button
              type="submit"
              disabled={loading || showLeadForm || !input.trim()}
              aria-label="Send"
              className="rounded-lg bg-primary p-2 text-primary-foreground disabled:opacity-50"
              data-testid="chat-send"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          <div className="px-3 pb-2 text-center text-[10px] text-muted-foreground">
            General information only — not financial advice.
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat"}
        className="fixed bottom-6 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform hover:scale-105"
        data-testid="chat-toggle"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </>
  );
}
