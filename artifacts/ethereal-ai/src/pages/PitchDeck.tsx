import { useEffect, useRef, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Loader2, Maximize } from "lucide-react";
import { apiUrl } from "@/lib/api-base";
import { useTrackSlideView, useVerifyToken } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Background } from "@/components/pitch-deck/PitchDeckUI";
import { SlideRenderer } from "@/components/pitch-deck/SlideRenderer";
import { EtherealMark } from "@/components/pitch-deck/EtherealMark";

const SLIDES = [
  { id: 1, title: "COVER" },
  { id: 2, title: "THE OPPORTUNITY" },
  { id: 3, title: "HALL 1" },
  { id: 4, title: "SOVEREIGN AI" },
  { id: 5, title: "OFFTAKE" },
  { id: 6, title: "CAPITAL STACK" },
  { id: 7, title: "CASH WATERFALL" },
  { id: 8, title: "SPV PREFERRED TERMS" },
  { id: 9, title: "HOLDCO TERMS" },
  { id: 10, title: "SUPPORTING TERMS" },
  { id: 11, title: "REPORTING" },
  { id: 12, title: "KEY RISKS" },
  { id: 13, title: "NDA DATA ROOM" },
  { id: 14, title: "INVESTOR PROCESS" },
  { id: 15, title: "CLOSING" },
] as const;

export default function PitchDeck() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const token = searchParams.get("token");
  const isDevPreview = import.meta.env.DEV && searchParams.get("preview") === "1";
  const previewSlide = isDevPreview
    ? Math.min(Math.max(Number(searchParams.get("slide") ?? 1) - 1, 0), SLIDES.length - 1)
    : 0;

  const [[currentSlideIndex, direction], setPage] = useState([previewSlide, 0]);
  const [revoked, setRevoked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { data: auth, isLoading, isError } = useVerifyToken(token || "");
  const trackView = useTrackSlideView();

  const slideEnterTimeRef = useRef(Date.now());
  const prevSlideRef = useRef(0);
  const tokenRef = useRef<string | null>(token);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    if (!token && !isDevPreview) setLocation("/");
  }, [token, isDevPreview, setLocation]);

  useEffect(() => {
    if (!token || isDevPreview) return;
    const source = new EventSource(apiUrl(`/api/ethereal/pitch-deck/events?token=${token}`));
    source.addEventListener("revoked", () => {
      setRevoked(true);
      source.close();
    });
    source.addEventListener("connected", () => {});
    source.onerror = () => {
      fetch(apiUrl(`/api/ethereal/pitch-deck/verify?token=${token}`))
        .then((response) => response.json())
        .then((result) => {
          if (result?.valid === false) {
            setRevoked(true);
            source.close();
          }
        })
        .catch(() => {});
    };
    return () => source.close();
  }, [token, isDevPreview]);

  useEffect(() => {
    if (token && !isDevPreview && !revoked && auth?.valid) {
      const timeSpent = Math.floor((Date.now() - slideEnterTimeRef.current) / 1000);
      if (timeSpent > 0 && prevSlideRef.current !== currentSlideIndex) {
        trackView.mutate({ token, slideIndex: prevSlideRef.current, timeSpentSeconds: timeSpent });
      }
    }
    prevSlideRef.current = currentSlideIndex;
    slideEnterTimeRef.current = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlideIndex, token, isDevPreview, revoked, auth?.valid]);

  useEffect(() => {
    return () => {
      const timeSpent = Math.floor((Date.now() - slideEnterTimeRef.current) / 1000);
      if (tokenRef.current && timeSpent > 0 && !isDevPreview && !revoked && auth?.valid) {
        trackView.mutate({
          token: tokenRef.current,
          slideIndex: prevSlideRef.current,
          timeSpentSeconds: timeSpent,
        });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDevPreview, revoked, auth?.valid]);

  const paginate = (newDirection: number) => {
    const nextIndex = currentSlideIndex + newDirection;
    if (nextIndex >= 0 && nextIndex < SLIDES.length) {
      setPage([nextIndex, newDirection]);
    }
  };

  const nextSlide = () => paginate(1);
  const prevSlide = () => paginate(-1);
  const goToSlide = (index: number) => {
    setPage([index, index > currentSlideIndex ? 1 : -1]);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (revoked) return;
      if (event.key === "ArrowRight" || event.key === "Space") {
        event.preventDefault();
        nextSlide();
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        prevSlide();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  if (!token && !isDevPreview) return null;
  if (!isDevPreview && isLoading) {
    return <div className="min-h-screen bg-[#03060c] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>;
  }
  if (!isDevPreview && (isError || !auth?.valid)) {
    return (
      <div className="min-h-screen bg-[#03060c] flex items-center justify-center p-4 text-center flex-col relative overflow-hidden">
        <Background />
        <div className="relative z-10 border border-white/10 bg-black/60 backdrop-blur-md p-10 max-w-md w-full">
          <AlertTriangle className="w-12 h-12 text-destructive mb-6 mx-auto" />
          <h1 className="text-3xl font-bold text-white mb-3">Access Denied</h1>
          <p className="text-muted-foreground mb-8 text-lg">{auth?.expired ? "Your access link has expired." : "Invalid or missing access link."}</p>
          <Button variant="outline" onClick={() => setLocation("/")} className="w-full rounded-none font-mono h-12 border-white/20 hover:bg-white hover:text-black transition-colors" data-testid="button-return-home">Return Home</Button>
        </div>
      </div>
    );
  }

  const downloadHref = token
    ? apiUrl(`/api/ethereal/data-room/investment-overview?token=${token}`)
    : isDevPreview
      ? apiUrl("/api/ethereal/data-room/investment-overview-preview")
      : null;

  return (
    <div ref={containerRef} className="ethereal-deck min-h-screen h-[100dvh] bg-[#050505] flex flex-col overflow-hidden select-none font-sans relative">
      <Background />

      {/* Progress Bar Top */}
      <div className="absolute top-0 left-0 w-full h-1 bg-white/5 z-50">
        <div className="h-full bg-accent transition-all duration-500 ease-out" style={{ width: `${((currentSlideIndex + 1) / SLIDES.length) * 100}%` }} />
      </div>

      <header className="h-16 md:h-20 border-b border-white/5 px-4 md:px-8 flex items-center justify-between z-40 shrink-0 bg-black/20 backdrop-blur-md relative">
        <div className="font-bold flex items-center gap-3 md:gap-4">
          <EtherealMark className="w-7 h-7" />
          <span className="text-white text-lg md:text-xl tracking-tight">Ethereal.AI</span>
          <div className="h-4 w-[1px] bg-white/20 hidden md:block" />
          <span className="text-accent text-xs font-normal hidden md:inline tracking-[0.2em] uppercase">Confidential Deck</span>
        </div>
        <div className="flex items-center gap-4 md:gap-6 text-sm font-mono text-muted-foreground">
          {auth?.name && <span className="hidden lg:inline text-white/60 mr-2">Welcome, {auth.name}</span>}
          {downloadHref && (
            <a
              href={downloadHref}
              download="Ethereal-AI-Investment-Overview.pdf"
              title="Download Ethereal.AI Investment Overview"
              className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-orange-500 text-black text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors shadow-[0_0_20px_rgba(249,115,22,0.35)]"
              data-testid="link-download-overview"
            >
              <Download className="w-4 h-4" />
              <span className="hidden md:inline">Download Overview</span>
            </a>
          )}
          <button
            onClick={toggleFullscreen}
            className="hidden md:flex items-center justify-center w-10 h-10 border border-white/10 hover:bg-white/10 transition-colors text-white"
            aria-label="Toggle Fullscreen"
            data-testid="button-fullscreen"
          >
            <Maximize className="w-4 h-4" />
          </button>
          <div className="px-4 py-2 bg-white/5 border border-white/10 text-white font-mono text-sm tabular-nums">
            {String(currentSlideIndex + 1).padStart(2, "0")} / {SLIDES.length}
          </div>
        </div>
      </header>

      {revoked && (
        <div className="bg-destructive border-b border-destructive/50 text-white px-4 py-3 flex items-center justify-center gap-3 font-mono text-sm z-50 shadow-lg relative">
          <AlertTriangle className="w-5 h-5" /> Your access has been revoked by the administrator.
        </div>
      )}

      <main className="flex-1 flex flex-col relative overflow-hidden">
        {revoked && <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm" />}
        <SlideRenderer index={currentSlideIndex} direction={direction} downloadHref={downloadHref} />
      </main>

      <footer className="h-20 border-t border-white/5 px-4 md:px-8 flex items-center justify-between z-40 shrink-0 bg-black/20 backdrop-blur-md relative">
        <Button
          variant="outline"
          onClick={prevSlide}
          disabled={currentSlideIndex === 0 || revoked}
          className="h-12 px-6 font-bold rounded-xl border-white/10 bg-transparent text-white hover:bg-white/10 hover:text-white disabled:opacity-20"
          data-testid="button-prev-slide"
        >
          <ChevronLeft className="w-5 h-5 md:mr-2" /> <span className="hidden md:inline uppercase tracking-widest">Previous</span>
        </Button>

        <div className="items-center gap-2 hidden lg:flex">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.id}
              aria-label={`Go to slide ${slide.id}: ${slide.title}`}
              disabled={revoked}
              onClick={() => goToSlide(index)}
              className={`h-1.5 transition-all duration-300 ${currentSlideIndex === index ? "bg-accent w-10" : "bg-white/20 hover:bg-white/50 w-3"}`}
              data-testid={`dot-nav-${index}`}
            />
          ))}
        </div>

        <Button
          onClick={nextSlide}
          disabled={currentSlideIndex === SLIDES.length - 1 || revoked}
          className="h-12 px-6 font-bold rounded-xl bg-orange-500 text-black hover:bg-orange-400 disabled:opacity-20 disabled:bg-white/20 disabled:text-white"
          data-testid="button-next-slide"
        >
          <span className="hidden md:inline uppercase tracking-widest">Next</span> <ChevronRight className="w-5 h-5 md:ml-2" />
        </Button>
      </footer>
    </div>
  );
}
