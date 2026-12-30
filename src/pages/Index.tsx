import { useState, useEffect, useCallback, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Youtube,
  ExternalLink,
  PlayCircle,
  Loader2,
  Clock,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { UrlInput } from "@/components/UrlInput";
import { VideoPreview } from "@/components/VideoPreview";
import { NotesDisplay, type NotesDisplayHandle } from "@/components/NotesDisplay";
import { HeroShowcase, HeroBackdrop } from "@/components/HeroShowcase";
import { useHeroShowcase } from "@/lib/heroMediaStore";
import { useAuth } from "@/context/AuthContext";
import { useNotes } from "@/context/NotesContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import API_BASE_URL from "@/lib/api";

interface Recommendation {
  title: string;
  thumbnail: string;
  channel?: string;
  videoId?: string;
  query: string;
}

const workflowSteps = [
  {
    step: "01",
    title: "Paste link",
    detail: "Any public YouTube lecture, tutorial, or talk.",
  },
  {
    step: "02",
    title: "Structure",
    detail: "Transcripts distilled into sections & takeaways.",
  },
  {
    step: "03",
    title: "Retain",
    detail: "Flashcards, quizzes, mind maps, and Q&A.",
  },
];

const Index = () => {
  const {
    videoInfo,
    notes,
    isLoadingVideo,
    isLoadingNotes,
    processVideo,
    reset,
    loadHistoryItem,
  } = useNotes();
  const { config: heroConfig, resolvedUrls: heroMediaUrls } = useHeroShowcase();
  const hasHeroMedia = heroConfig.items.some((i) => !!heroMediaUrls[i.id]);
  const isHomeHeroEmpty = !videoInfo && !notes && !isLoadingVideo && !isLoadingNotes;
  const isWholeScreenBackdrop = isHomeHeroEmpty && heroConfig.scale === "whole" && hasHeroMedia;
  const isFullHeroBackdrop = isHomeHeroEmpty && heroConfig.scale === "fullscreen" && hasHeroMedia;
  const isAnyBackdrop = isWholeScreenBackdrop || isFullHeroBackdrop;

  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isLoadingRecs, setIsLoadingRecs] = useState(false);
  const [historyTrigger, setHistoryTrigger] = useState(0);
  const notesDisplayRef = useRef<NotesDisplayHandle>(null);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const fetchRecs = useCallback(async () => {
    if (!videoInfo?.title && !notes) return;

    setIsLoadingRecs(true);
    try {
      const response = await fetch(`${API_BASE_URL}/recommendations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoTitle: videoInfo?.title || "Study Session",
          notes: notes,
        }),
      });
      if (!response.ok) throw new Error("Failed to fetch recommendations");
      const data = await response.json();
      setRecommendations(data.recommendations || []);
    } catch (error) {
      console.error("Failed to fetch recommendations:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load recommendations",
      });
    } finally {
      setIsLoadingRecs(false);
    }
  }, [videoInfo?.title, notes, toast]);

  useEffect(() => {
    if (notes) {
      fetchRecs();
    }
  }, [notes, fetchRecs]);

  const handleSubmit = async (url: string, manualTranscript?: string) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    await processVideo(url, manualTranscript);
    setHistoryTrigger((prev) => prev + 1);
  };

  const relatedScrollRef = useRef<HTMLDivElement>(null);
  const scrollUp = () =>
    relatedScrollRef.current?.scrollBy({ top: -200, behavior: "smooth" });
  const scrollDown = () =>
    relatedScrollRef.current?.scrollBy({ top: 200, behavior: "smooth" });

  return (
    <>
      <Helmet>
        <title>ScriptMind — Structured YouTube Study Notes</title>
        <meta
          name="description"
          content="Transform YouTube videos into structured study notes, flashcards, and quizzes."
        />
      </Helmet>

      <div className="min-h-screen bg-background font-sans selection:bg-primary/15 text-foreground transition-colors duration-200">
        <Sidebar
          onHistorySelect={loadHistoryItem}
          refreshTrigger={historyTrigger}
          onNewNote={reset}
          glassBackdrop={isWholeScreenBackdrop}
        />

        {/* Whole-viewport cinema backdrop (covers behind both Sidebar and Main) */}
        {isWholeScreenBackdrop && (
          <HeroBackdrop config={heroConfig} resolvedUrls={heroMediaUrls} fixed />
        )}

        <main className="lg:pl-[280px] pt-14 lg:pt-0 relative z-10">
          {isHomeHeroEmpty ? (
            <div className="relative min-h-screen flex items-center px-5 py-10 sm:px-8 lg:px-14 overflow-hidden">
              {/* Full-hero backdrop (covers main homepage area edge-to-edge) */}
              {isFullHeroBackdrop && (
                <HeroBackdrop config={heroConfig} resolvedUrls={heroMediaUrls} />
              )}
              {!isAnyBackdrop && (
                <div
                  className="pointer-events-none absolute inset-0 bg-grid-paper opacity-55 dark:opacity-35"
                  style={{
                    maskImage:
                      "radial-gradient(ellipse 80% 70% at 50% 40%, #000 35%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 80% 70% at 50% 40%, #000 35%, transparent 100%)",
                  }}
                />
              )}

              <div
                className={cn(
                  "relative z-10 w-full max-w-6xl mx-auto",
                  isAnyBackdrop && heroConfig.heroAlign === "center" && "flex justify-center",
                  isAnyBackdrop && heroConfig.heroAlign === "right" && "flex justify-end"
                )}
              >
                <div
                  className={
                    isAnyBackdrop
                      ? cn(
                          "max-w-2xl w-full",
                          heroConfig.heroAlign === "center" && "text-center",
                          heroConfig.heroAlign === "right" && "text-right"
                        )
                      : heroConfig.scale === "large" && hasHeroMedia && heroConfig.layout !== "notes"
                        ? "grid lg:grid-cols-[0.92fr_1.08fr] gap-12 lg:gap-14 items-center"
                        : "grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center"
                  }
                >
                  {/* Left Column: Editorial Headline + Input + Workflow Cards */}
                  <div
                    className={cn(
                      "flex flex-col space-y-8 animate-fade-in",
                      isAnyBackdrop && heroConfig.heroAlign === "center"
                        ? "items-center"
                        : isAnyBackdrop && heroConfig.heroAlign === "right"
                          ? "items-end"
                          : "items-start"
                    )}
                  >
                    <div className="space-y-5">
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-card border border-border text-[11px] font-mono font-medium uppercase tracking-wider text-muted-foreground">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                        Video Study Workspace
                      </div>

                      <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-bold tracking-[-0.035em] leading-[1.06] text-foreground text-balance">
                        Turn long videos into{" "}
                        <span className="font-serif italic font-normal text-primary tracking-[-0.01em]">
                          clear notes
                        </span>{" "}
                        you actually keep.
                      </h1>

                      <p className="text-[15px] sm:text-base text-muted-foreground leading-relaxed max-w-lg">
                        Paste any YouTube URL to extract structured outlines,
                        key definitions, flashcards, and practice quizzes in a
                        focused reading desk.
                      </p>
                    </div>

                    <div className="w-full max-w-xl">
                      <UrlInput
                        onSubmit={handleSubmit}
                        isLoading={isLoadingVideo || isLoadingNotes}
                      />
                    </div>

                    {/* 3-step structured card strip */}
                    <div className="w-full max-w-xl pt-2">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {workflowSteps.map((item) => (
                          <div
                            key={item.step}
                            className="surface-card rounded-xl p-3.5 space-y-1.5"
                          >
                            <span className="text-[10px] font-mono font-semibold text-primary tracking-wider">
                              {item.step}
                            </span>
                            <p className="text-sm font-semibold text-foreground">
                              {item.title}
                            </p>
                            <p className="text-xs text-muted-foreground leading-snug">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Pure Read-Only Hero Showcase (configured in Settings -> Hero Stage) */}
                  {!isAnyBackdrop && (
                    <HeroShowcase config={heroConfig} resolvedUrls={heroMediaUrls} />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="min-h-screen lg:h-screen p-4 overflow-y-auto lg:overflow-hidden flex flex-col">
              <div className="grid lg:grid-cols-[360px_1fr] gap-4 lg:h-full max-w-[1920px] mx-auto w-full">
                {/* Left Column: Video Context & Up Next */}
                <div className="flex flex-col gap-3.5 lg:h-full lg:min-h-0 lg:overflow-hidden">
                  {/* Video Reference Card */}
                  <div className="surface-card rounded-xl overflow-hidden shrink-0 w-full max-w-sm lg:max-w-none">
                    <VideoPreview video={videoInfo} isLoading={isLoadingVideo} />
                    <div className="p-3.5 space-y-2 border-t border-border">
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                          <Clock className="w-3 h-3" />
                          Study session
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-mono text-[10px] uppercase">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      </div>
                      <h3 className="font-semibold text-[13px] line-clamp-2 leading-snug text-foreground">
                        {videoInfo?.title}
                      </h3>
                      {videoInfo?.channelTitle && (
                        <p className="text-[11px] text-muted-foreground truncate">
                          {videoInfo.channelTitle}
                        </p>
                      )}
                      {videoInfo?.url && (
                        <div className="pt-2 border-t border-border">
                          <a
                            href={videoInfo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors group"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate font-mono text-[11px]">
                              {videoInfo.url}
                            </span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Related Content (fits 3 videos cleanly) */}
                  <div className="hidden lg:flex flex-col surface-card rounded-xl overflow-hidden flex-1 min-h-0">
                    <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between bg-muted/35 shrink-0">
                      <h3 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-primary" />
                        Up Next
                      </h3>
                      <div className="flex items-center gap-0.5">
                        {recommendations.length > 3 && (
                          <>
                            <button
                              type="button"
                              onClick={scrollUp}
                              className="p-1 hover:bg-muted rounded-md transition-colors text-muted-foreground hover:text-foreground"
                              aria-label="Scroll up"
                              title="Scroll up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={scrollDown}
                              className="p-1 hover:bg-muted rounded-md transition-colors text-muted-foreground hover:text-foreground"
                              aria-label="Scroll down"
                              title="Scroll down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {recommendations.length > 0 && (
                          <button
                            onClick={fetchRecs}
                            disabled={isLoadingRecs}
                            className="p-1 hover:bg-muted rounded-md transition-colors text-muted-foreground hover:text-foreground"
                            title="Refresh recommendations"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${
                                isLoadingRecs ? "animate-spin" : ""
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      ref={relatedScrollRef}
                      className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2 space-y-1.5 scroll-smooth thin-scrollbar"
                    >
                      {isLoadingRecs ? (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-8 space-y-2.5">
                          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                          <span className="text-xs font-medium">
                            Finding related videos...
                          </span>
                        </div>
                      ) : recommendations.length > 0 ? (
                        recommendations.map((rec, i) => (
                          <button
                            key={i}
                            onClick={() =>
                              rec.videoId
                                ? handleSubmit(
                                    `https://youtube.com/watch?v=${rec.videoId}`
                                  )
                                : window.open(
                                    `https://www.youtube.com/results?search_query=${encodeURIComponent(
                                      rec.query
                                    )}`,
                                    "_blank"
                                  )
                            }
                            className="w-full text-left group flex gap-2.5 p-1.5 rounded-lg hover:bg-muted/60 cursor-pointer transition-colors border border-transparent hover:border-border"
                          >
                            <div className="w-[84px] h-[48px] rounded-md bg-muted border border-border/60 overflow-hidden relative shrink-0">
                              {rec.thumbnail ? (
                                <img
                                  src={rec.thumbnail}
                                  className="w-full h-full object-cover"
                                  alt=""
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <PlayCircle className="w-4 h-4 text-muted-foreground" />
                                </div>
                              )}
                              {rec.videoId && (
                                <div className="absolute bottom-0.5 right-0.5 px-1 py-px rounded bg-black/80 text-[8px] font-mono font-semibold text-white">
                                  VID
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                              <h4 className="text-[11.5px] font-semibold leading-snug line-clamp-2 text-foreground group-hover:text-primary transition-colors">
                                {rec.title || rec.query}
                              </h4>
                              <p className="text-[10.5px] text-muted-foreground truncate mt-0.5">
                                {rec.channel || "Related topic"}
                              </p>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-8 space-y-2">
                          <Youtube className="w-6 h-6 opacity-50" />
                          <p className="text-xs">No recommendations yet</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Note Reader */}
                <div className="lg:h-full lg:min-h-0 flex flex-col min-h-[540px]">
                  <div className="h-full surface-card rounded-xl overflow-hidden flex flex-col">
                    <NotesDisplay
                      ref={notesDisplayRef}
                      notes={notes || ""}
                      isLoading={isLoadingVideo || isLoadingNotes || !notes}
                      videoTitle={videoInfo?.title}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default Index;
