import { useEffect, useState, useRef } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { SiWhatsapp } from "react-icons/si";
import imgOpportunity from "@assets/Screenshot_2026-05-13_at_6.00.43_pm_1778670189485.png";

const SCENE_DURATION = 12000;

const SCENES = [
  { id: "hook",        bgVideo: "/api/video/bg/scene0" },
  { id: "financials",  bgVideo: "/api/video/bg/scene1" },
  { id: "market",      bgVideo: "/api/video/bg/scene2" },
  { id: "opportunity", bgVideo: null                   },
  { id: "highlights",  bgVideo: "/api/video/bg/scene4" },
  { id: "cta",         bgVideo: "/api/video/bg/scene5" },
];

export default function AdVideo() {
  const [scene, setScene]     = useState(0);
  const [visible, setVisible] = useState(true);
  const musicRef              = useRef<HTMLAudioElement | null>(null);

  /* Start ambient music on first interaction */
  useEffect(() => {
    const start = () => {
      if (musicRef.current) return;
      const a = new Audio("/api/video/music");
      a.loop = true;
      a.volume = 0.55;
      a.play().catch(() => {});
      musicRef.current = a;
    };
    window.addEventListener("pointerdown", start, { once: true });
    return () => window.removeEventListener("pointerdown", start);
  }, []);

  /* Auto-advance scenes */
  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(() => {
        setScene((s) => (s + 1) % SCENES.length);
        setVisible(true);
      }, 500);
    }, SCENE_DURATION);
    return () => clearTimeout(t);
  }, [scene]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">

      {/* ── Layer 1: Ken Burns padel court video backgrounds ── */}
      {SCENES.map((s, i) => (
        s.bgVideo && (
          <video
            key={s.id}
            src={s.bgVideo}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
            style={{ opacity: scene === i && visible ? 1 : 0 }}
            autoPlay muted playsInline loop
            preload={i === 0 ? "auto" : "none"}
          />
        )
      ))}

      {/* ── Layer 2: Vietnam court image (scene 3 only) ── */}
      <div
        className="absolute inset-0 transition-opacity duration-700 pointer-events-none"
        style={{ opacity: scene === 3 && visible ? 1 : 0 }}
      >
        <img
          src={imgOpportunity}
          className="w-full h-full object-cover"
          style={{ objectPosition: "center 75%" }}
          alt=""
        />
      </div>

      {/* ── Layer 3: Dark wash ── */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{ backgroundColor: scene === 3 ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.50)" }}
      />

      {/* ── Layer 4: Scene content ── */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center px-5 sm:px-10 transition-opacity duration-500 pointer-events-none"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {scene === 0 && <SceneHook />}
        {scene === 1 && <SceneFinancials />}
        {scene === 2 && <SceneMarket />}
        {scene === 3 && <SceneOpportunity />}
        {scene === 4 && <SceneHighlights />}
        {scene === 5 && <SceneCTA />}
      </div>

      {/* ── Tap-to-play hint ── */}
      <div
        className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-sm border border-white/20 pointer-events-none transition-opacity duration-700"
        data-testid="hint-tap-music"
      >
        <span className="text-[10px] text-white/70 tracking-wide">Tap anywhere for music</span>
      </div>

      {/* ── Progress dots ── */}
      <div
        className="absolute left-0 right-0 flex justify-center gap-2 pointer-events-none"
        style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom) + 0.25rem)" }}
      >
        {SCENES.map((_, i) => (
          <div
            key={i}
            className="h-1 rounded-full transition-all duration-300"
            style={{
              width: i === scene ? "2rem" : "0.5rem",
              backgroundColor: i === scene ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.3)"
            }}
          />
        ))}
      </div>

      {/* ── CTA buttons ── */}
      <div
        className="absolute left-0 right-0 flex flex-col sm:flex-row items-center justify-center sm:justify-end gap-2 sm:gap-3 px-5 sm:pr-8"
        style={{ bottom: "max(3.5rem, env(safe-area-inset-bottom) + 3rem)" }}
      >
        <a
          href="https://wa.me/61427534959"
          target="_blank" rel="noopener noreferrer"
          data-testid="button-whatsapp"
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#25D366] text-white text-sm font-semibold px-6 py-3 rounded-sm"
        >
          <SiWhatsapp className="w-4 h-4" /> WHATSAPP
        </a>
        <a
          href="/api/download/deck"
          download
          data-testid="button-download-deck"
          className="w-full sm:w-auto flex items-center justify-center gap-2 border border-white/70 text-white text-sm font-semibold px-6 py-3 rounded-sm tracking-wide backdrop-blur-sm bg-black/20"
        >
          <Download className="w-4 h-4 shrink-0" /> DOWNLOAD DECK
        </a>
        <a
          href="/"
          target="_blank" rel="noopener noreferrer"
          data-testid="button-view-opportunity"
          className="w-full sm:w-auto flex items-center justify-center gap-2 border border-white/70 text-white text-sm font-semibold px-6 py-3 rounded-sm tracking-wide backdrop-blur-sm bg-black/20"
        >
          VIEW THE OPPORTUNITY <ArrowUpRight className="w-4 h-4 shrink-0" />
        </a>
      </div>
    </div>
  );
}

/* ── Scene 0: Hook ── */
function SceneHook() {
  return (
    <div className="text-center max-w-3xl pb-32 sm:pb-24">
      <p className="text-[11px] sm:text-xs font-semibold tracking-[0.35em] text-white/60 uppercase mb-5">
        Exclusive · Wholesale Investment Opportunity
      </p>
      <h1
        className="text-3xl sm:text-5xl md:text-6xl font-bold text-white leading-tight"
        style={{ textShadow: "0 2px 30px rgba(0,0,0,0.9)" }}
      >
        Investment opportunity in the world's fastest-growing sport.
      </h1>
      <p className="mt-5 text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl mx-auto">
        Premier padel facilities. Six courts per clubhouse. Built for national and regional professional tournaments.
      </p>
    </div>
  );
}

/* ── Scene 1: Financials ── */
function SceneFinancials() {
  return (
    <div className="text-center w-full max-w-xl pb-32 sm:pb-24">
      <p className="text-[11px] sm:text-xs font-semibold tracking-[0.35em] text-white/60 uppercase mb-7">
        The Investment
      </p>
      <div className="grid grid-cols-2 gap-4">
        <div
          className="rounded-lg p-5 sm:p-8 text-left"
          style={{ background: "rgba(180,180,200,0.28)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,0.15)" }}
        >
          <p className="text-3xl sm:text-5xl font-extrabold text-white leading-tight">$2.5M USD</p>
          <p className="text-[10px] sm:text-xs tracking-widest uppercase text-white/60 mt-2">Capital Raise</p>
        </div>
        <div
          className="rounded-lg p-5 sm:p-8 text-left"
          style={{ background: "rgba(34,120,60,0.60)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,0.15)" }}
        >
          <p className="text-3xl sm:text-5xl font-extrabold text-white leading-tight">20.41%</p>
          <p className="text-[10px] sm:text-xs tracking-widest uppercase text-white/60 mt-2">Minimum IRR</p>
        </div>
      </div>
    </div>
  );
}

/* ── Scene 2: Market ── */
function SceneMarket() {
  const stats = [
    { value: "25M+",   sub: "Active Players",    badge: "+116%"   },
    { value: "26%",    sub: "Market Growth",      badge: "CAGR"    },
    { value: "40,000", sub: "Global Courts",      badge: "+250 UK" },
    { value: "$327M",  sub: "Market Size (2022)", badge: "+9.6%"   },
  ];
  return (
    <div className="w-full max-w-2xl pb-32 sm:pb-24">
      <div
        className="rounded-xl px-5 py-6 sm:p-8"
        style={{ background: "rgba(20,20,30,0.72)", backdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,0.1)" }}
      >
        <p className="text-center text-sm sm:text-base font-semibold text-white mb-5">Worldwide Padel Market</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {stats.map(({ value, sub, badge }) => (
            <div key={sub} className="text-center">
              <p className="text-[10px] text-white/50 mb-1">{badge}</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">{value}</p>
              <p className="text-[9px] sm:text-[10px] tracking-widest uppercase text-white/55 mt-1">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Scene 3: Vietnam Opportunity ── */
function SceneOpportunity() {
  return (
    <div className="w-full max-w-2xl pb-32 sm:pb-24">
      <div
        className="rounded-xl px-6 py-7 sm:p-10"
        style={{ background: "rgba(20,20,30,0.72)", backdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,0.1)" }}
      >
        <h2 className="text-xl sm:text-3xl font-bold text-white text-center mb-4">
          The Vietnam Padel Tennis Opportunity
        </h2>
        <p className="text-sm sm:text-base text-white/80 leading-relaxed text-center mb-3">
          Exclusive distribution rights for premium Laykold padel courts and turf — world leading surfaces used at the US and Australian Tennis Opens. TAM of <span className="text-white font-semibold">127 million</span> people across the region.
        </p>
        <p className="text-sm sm:text-base text-white/80 leading-relaxed text-center">
          Padel is now active in 110 countries. Vietnam is an untapped market with perfect conditions for rapid growth.
        </p>
      </div>
    </div>
  );
}

/* ── Scene 4: Investment Highlights ── */
function SceneHighlights() {
  const items = [
    { color: "#4A7FCB", title: "First-Mover Advantage",   body: "First beach-based padel club in the region with zero competition" },
    { color: "#E05A2B", title: "Strategic Location",       body: "International tourism hub with year-round outdoor play potential" },
    { color: "#3DAA6A", title: "Scalable Model",           body: "A scalable model across South East Asia" },
    { color: "#4A7FCB", title: "Multiple Revenue Streams", body: "Memberships, court fees, coaching, and professional tournaments" },
  ];
  return (
    <div className="w-full max-w-xl pb-32 sm:pb-24">
      <h2 className="text-xl sm:text-2xl font-bold text-white text-center mb-5">Investment Highlights</h2>
      <div
        className="rounded-xl p-5 sm:p-6 flex flex-col gap-4"
        style={{ background: "rgba(20,20,30,0.72)", backdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,0.1)" }}
      >
        {items.map(({ color, title, body }) => (
          <div key={title} className="flex gap-3 items-start">
            <div className="w-1 rounded-full shrink-0 mt-1" style={{ backgroundColor: color, minHeight: "2.5rem" }} />
            <div>
              <p className="text-sm sm:text-base font-bold text-white">{title}</p>
              <p className="text-xs sm:text-sm text-white/65 leading-snug">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Scene 5: CTA ── */
function SceneCTA() {
  return (
    <div className="text-center max-w-xl pb-32 sm:pb-24">
      <p className="text-[11px] sm:text-xs font-semibold tracking-[0.35em] text-white/60 uppercase mb-5">
        Exclusive · Wholesale Investment Opportunity
      </p>
      <h1
        className="text-4xl sm:text-6xl font-light text-white leading-tight"
        style={{ fontFamily: "Georgia, serif", textShadow: "0 2px 24px rgba(0,0,0,0.8)" }}
      >
        Vietnam Padel
      </h1>
      <p
        className="text-lg sm:text-2xl font-light italic mt-2"
        style={{ fontFamily: "Georgia, serif", color: "#C9A84C", textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
      >
        VTNAM Sports Management LLC
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3">
        {[
          { val: "20.41%",   label: "Min IRR"          },
          { val: "USD 2.5M", label: "Capital Raise"    },
          { val: "127M",     label: "Global Padel TAM" },
        ].map(({ val, label }) => (
          <div key={label} className="text-center">
            <p className="text-2xl sm:text-3xl font-semibold text-white">{val}</p>
            <p className="text-[10px] tracking-widest uppercase text-white/55 mt-0.5">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
