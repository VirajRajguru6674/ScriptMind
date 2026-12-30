import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { FileText, Layers, MessageSquare, Check, Volume2, VolumeX } from "lucide-react";
import {
  type HeroShowcaseConfig,
  type HeroMediaItem,
  type ShowcaseAspect,
  getYouTubeEmbedUrl,
} from "@/lib/heroMediaStore";
import { cn } from "@/lib/utils";

const sampleChapters = [
  { time: "00:00", title: "Core mental model & problem framing", active: false },
  { time: "04:18", title: "Request lifecycle and caching layers", active: true },
  { time: "11:42", title: "Trade-offs, bottlenecks, and checklist", active: false },
];

const ASPECT_RATIO_CSS: Record<ShowcaseAspect, string | undefined> = {
  wide: "16 / 10",
  landscape: "4 / 3",
  square: "1 / 1",
  portrait: "3 / 4",
  auto: undefined,
};

const GRAIN_BG =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E\")";

/** Original editorial Notes Preview Deck (default when no custom media is active) */
export const NotesPreviewDeck: React.FC = () => (
  <div className="w-full max-w-lg mx-auto lg:max-w-none space-y-3.5">
    <div className="surface-card rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/45">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-xs font-semibold text-foreground truncate">
            System Design · Caching Fundamentals
          </span>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-mono font-semibold shrink-0">
          <Check className="w-3 h-3" />
          READY
        </span>
      </div>
      <div className="p-5 space-y-4">
        <div className="space-y-2">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            Key Takeaways
          </p>
          <p className="text-sm font-semibold text-foreground leading-snug">
            Why read-through caching reduces tail latency under burst traffic
          </p>
          <ul className="space-y-2 pt-1">
            {[
              "Cache hits bypass database serialization and return in sub-5ms.",
              "Pair short TTLs with jitter to prevent synchronized cache stampedes.",
              "Invalidate on write for strict consistency; expire lazily for feeds.",
            ].map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed"
              >
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary/80 shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="pt-3 border-t border-border space-y-1">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
            Chapters
          </p>
          {sampleChapters.map((chapter) => (
            <div
              key={chapter.time}
              className={cn(
                "flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-xs border",
                chapter.active
                  ? "bg-muted/75 border-border text-foreground font-medium"
                  : "border-transparent text-muted-foreground"
              )}
            >
              <span className="truncate">{chapter.title}</span>
              <span className="font-mono text-[10px] tabular-nums shrink-0 opacity-80">
                {chapter.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      <div className="surface-card rounded-xl p-4 space-y-2.5 border-t-2 border-t-primary">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            <Layers className="w-3 h-3 text-primary" />
            Flashcard 01/10
          </span>
          <span className="text-[10px] font-mono text-muted-foreground">Q</span>
        </div>
        <p className="text-xs font-semibold text-foreground leading-relaxed">
          What prevents a thundering herd when a hot key expires?
        </p>
        <p className="text-[11px] text-muted-foreground pt-1 border-t border-border">
          TTL jitter &amp; request coalescing.
        </p>
      </div>

      <div className="surface-card rounded-xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            <MessageSquare className="w-3 h-3 text-foreground" />
            Follow-up
          </span>
          <span className="text-[10px] font-mono text-muted-foreground">QA</span>
        </div>
        <p className="text-xs font-medium text-foreground bg-muted/70 border border-border rounded-lg px-2.5 py-2 leading-snug">
          “Compare write-through vs. write-back in one line.”
        </p>
        <p className="text-[11px] text-muted-foreground leading-snug">
          Write-through commits synchronously; write-back batches asynchronously for speed.
        </p>
      </div>
    </div>
  </div>
);

/** Renders an image, direct video, or YouTube embed uniformly */
const MediaNode: React.FC<{
  item: HeroMediaItem;
  src: string;
  fit: "cover" | "contain";
  muted: boolean;
  loop: boolean;
  isBackdrop?: boolean;
  className?: string;
}> = ({ item, src, fit, muted, loop, isBackdrop = false, className }) => {
  if (item.kind === "youtube" && item.youtubeId) {
    // Always keep YouTube autoplay muted so browsers never pause it behind a Play button
    const embedSrc = getYouTubeEmbedUrl(item.youtubeId, { muted: true, loop });
    return (
      <div className={cn("relative w-full h-full overflow-hidden bg-black pointer-events-none select-none", className)}>
        <iframe
          key={embedSrc}
          src={embedSrc}
          title={item.label || "YouTube showcase video"}
          allow="autoplay; encrypted-media"
          tabIndex={-1}
          className={cn(
            "pointer-events-none select-none border-0 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
            isBackdrop
              ? "w-[max(106vw,188.4vh)] h-[max(59.6vw,106vh)] max-w-none max-h-none"
              : fit === "contain"
                ? "w-full h-full"
                : "w-[136%] h-[136%] min-w-full min-h-full"
          )}
        />
      </div>
    );
  }
  if (item.kind === "video") {
    return (
      <video
        src={src}
        autoPlay
        playsInline
        muted={muted}
        loop={loop}
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload noplaybackrate nopictureinpicture noremoteplayback"
        tabIndex={-1}
        className={cn(
          "w-full h-full pointer-events-none select-none",
          fit === "contain" ? "object-contain bg-black" : "object-cover",
          className
        )}
      />
    );
  }
  return (
    <img
      src={src}
      alt={item.label || "Hero media"}
      draggable={false}
      className={cn(
        "w-full h-full select-none",
        fit === "contain" ? "object-contain bg-black/80" : "object-cover",
        className
      )}
    />
  );
};

/** Full-screen ambient background renderer used for "fullscreen" and "whole" modes */
export const HeroBackdrop: React.FC<{
  config: HeroShowcaseConfig;
  resolvedUrls: Record<string, string>;
  /** True when covering the entire browser viewport behind Sidebar + Main */
  fixed?: boolean;
}> = ({ config, resolvedUrls, fixed = false }) => {
  const readyItems = config.items.filter((i) => !!resolvedUrls[i.id]);
  const [index, setIndex] = useState(0);
  const [localMuted, setLocalMuted] = useState(config.videoMuted);

  useEffect(() => setLocalMuted(config.videoMuted), [config.videoMuted]);

  useEffect(() => {
    const activeIdx = readyItems.findIndex((i) => i.id === config.activeItemId);
    if (activeIdx >= 0) setIndex(activeIdx);
  }, [config.activeItemId, readyItems.length]);

  useEffect(() => {
    if (!config.slideshow || readyItems.length <= 1) return;
    const ms = Math.max(3, config.slideshowSec) * 1000;
    const t = window.setInterval(() => {
      setIndex((i) => (i + 1) % readyItems.length);
    }, ms);
    return () => window.clearInterval(t);
  }, [config.slideshow, config.slideshowSec, readyItems.length]);

  if (readyItems.length === 0) return null;
  const current = readyItems[index % readyItems.length];
  const src = resolvedUrls[current.id];

  const scrimGradient =
    config.heroAlign === "center"
      ? "radial-gradient(ellipse 68% 68% at 50% 50%, hsl(var(--background) / 0.72) 0%, hsl(var(--background) / 0.25) 75%, transparent 100%)"
      : config.heroAlign === "right"
        ? "linear-gradient(260deg, hsl(var(--background) / 0.85) 0%, hsl(var(--background) / 0.42) 52%, hsl(var(--background) / 0.1) 100%)"
        : "linear-gradient(100deg, hsl(var(--background) / 0.85) 0%, hsl(var(--background) / 0.42) 52%, hsl(var(--background) / 0.1) 100%)";

  return (
    <div
      className={cn(
        "overflow-hidden z-0 pointer-events-none",
        fixed ? "fixed inset-0" : "absolute inset-0"
      )}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
          style={{
            filter: config.backdropBlur > 0 ? `blur(${config.backdropBlur}px)` : undefined,
            transform: config.backdropBlur > 0 ? "scale(1.06)" : undefined,
          }}
        >
          <MediaNode
            item={current}
            src={src}
            fit="cover"
            muted={localMuted}
            loop={config.videoLoop}
            isBackdrop
          />
        </motion.div>
      </AnimatePresence>

      {/* Readability dim matching theme background */}
      <div
        className="absolute inset-0 bg-background transition-opacity duration-300"
        style={{ opacity: Math.min(0.92, Math.max(0, config.backdropDim / 100)) }}
      />
      {/* Directional gradient wash so headline stays sharp */}
      <div
        className="absolute inset-0"
        style={{ background: scrimGradient, opacity: config.backdropDim > 0 ? 1 : 0 }}
      />

      {/* Quiet bottom-right audio toggle for direct video files only (no reload/play flash) */}
      {current.kind === "video" && (
        <button
          type="button"
          onClick={() => setLocalMuted((m) => !m)}
          aria-label={localMuted ? "Unmute background video" : "Mute background video"}
          className="pointer-events-auto fixed bottom-5 right-5 z-30 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 border border-white/20 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
        >
          {localMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
};

/** Interactive 3D tilt, slab depth, specular shine & ambient lighting wrapper */
const ThreeDSurface: React.FC<{
  config: HeroShowcaseConfig;
  item: HeroMediaItem;
  src: string;
  itemsCount: number;
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  className?: string;
}> = ({ config, item, src, itemsCount, activeIndex, onSelectIndex, className }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [localMuted, setLocalMuted] = useState(config.videoMuted);

  useEffect(() => setLocalMuted(config.videoMuted), [config.videoMuted]);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const maxTilt = (config.tilt / 100) * 16;

  const smoothX = useSpring(px, { stiffness: 180, damping: 22, mass: 0.55 });
  const smoothY = useSpring(py, { stiffness: 180, damping: 22, mass: 0.55 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const sheenX = useTransform(smoothX, [-0.5, 0.5], [88, 12]);
  const sheenY = useTransform(smoothY, [-0.5, 0.5], [85, 15]);
  const shadowX = useTransform(smoothX, [-0.5, 0.5], [20, -20]);
  const shadowY = useTransform(smoothY, [-0.5, 0.5], [14, -6]);
  const holoAngle = useTransform(smoothX, [-0.5, 0.5], [110, 240]);

  const sheenBg = useTransform(
    [sheenX, sheenY],
    ([x, y]: number[]) =>
      `radial-gradient(circle 280px at ${x}% ${y}%, rgba(255,255,255,${(
        (config.shine / 100) *
        (config.finish === "obsidian" ? 0.14 : 0.32)
      ).toFixed(3)}), rgba(255,255,255,0.05) 36%, transparent 72%)`
  );

  const holoBg = useTransform(
    [sheenX, sheenY, holoAngle],
    ([x, y, ang]: number[]) =>
      `linear-gradient(${ang}deg, rgba(255,140,180,0.2) 0%, rgba(120,230,255,0.2) 32%, rgba(255,245,160,0.16) 58%, rgba(190,150,255,0.22) 85%, transparent 100%), radial-gradient(circle 240px at ${x}% ${y}%, rgba(255,255,255,0.24), transparent 65%)`
  );

  const ambientGlowBg = useTransform(
    [sheenX, sheenY],
    ([x, y]: number[]) =>
      `radial-gradient(ellipse 75% 70% at ${100 - x}% ${100 - y}%, hsl(var(--primary) / ${(
        (config.ambient / 100) * 0.42
      ).toFixed(3)}), transparent 72%)`
  );

  const maxW =
    config.scale === "large"
      ? "max-w-[580px]"
      : config.aspect === "portrait"
        ? "max-w-[330px]"
        : config.aspect === "square"
          ? "max-w-[390px]"
          : "max-w-[470px]";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        setHovered(false);
        px.set(0);
        py.set(0);
      }}
      className={cn(
        "relative w-full mx-auto flex flex-col items-center justify-center py-5 px-2",
        maxW,
        className
      )}
      style={{ perspective: "1200px" }}
    >
      {/* Dynamic Studio Ambient Backlight */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 rounded-full blur-3xl transition-opacity duration-300"
        style={{
          background: ambientGlowBg,
          opacity: config.ambient > 0 ? (hovered ? 1 : 0.72) : 0,
        }}
      />

      {/* Grounded Floor Shadow */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-[12%] right-[12%] h-10 rounded-full blur-xl bg-black/50 dark:bg-black/80"
        style={{
          x: shadowX,
          y: shadowY,
          scaleX: hovered ? 1.04 : 0.96,
          opacity: hovered ? 0.85 : 0.55,
        }}
      />

      {/* Interactive 3D Slab */}
      <motion.div
        className="relative w-full will-change-transform"
        style={{
          aspectRatio: ASPECT_RATIO_CSS[config.aspect],
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        animate={{ scale: hovered ? 1.022 : 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
      >
        {/* Physical rim thickness layers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border border-white/15 bg-gradient-to-br from-neutral-500/35 via-neutral-800/70 to-black/90"
          style={{ borderRadius: `${config.radius}px`, transform: "translateZ(-5px)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border border-white/10 bg-black/80"
          style={{ borderRadius: `${config.radius}px`, transform: "translateZ(-9px)" }}
        />

        {/* Front face */}
        <div
          className={cn(
            "relative w-full h-full overflow-hidden border",
            config.finish === "glass"
              ? "border-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_28px_60px_-20px_rgba(0,0,0,0.65)] backdrop-blur-xl"
              : "border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_30px_60px_-22px_rgba(0,0,0,0.75)]"
          )}
          style={{ borderRadius: `${config.radius}px` }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 1.025 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full"
            >
              <MediaNode
                item={item}
                src={src}
                fit={config.fit}
                muted={localMuted}
                loop={config.videoLoop}
              />
            </motion.div>
          </AnimatePresence>

          {/* Subtle grain */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay"
            style={{ backgroundImage: GRAIN_BG }}
          />

          {/* Diagonal sheen bar */}
          {config.shine > 0 && config.finish !== "obsidian" && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-300"
              style={{
                opacity: (config.shine / 100) * (hovered ? 0.85 : 0.4),
                background:
                  "linear-gradient(122deg, transparent 24%, rgba(255,255,255,0.42) 44%, rgba(255,255,255,0.08) 54%, transparent 72%)",
              }}
            />
          )}

          {/* Cursor specular highlight */}
          {config.shine > 0 && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-screen"
              style={{
                background: config.finish === "holo" ? holoBg : sheenBg,
                opacity: hovered ? 1 : 0.35,
              }}
            />
          )}

          {/* Inner rim edge catching ambient theme light */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              borderRadius: `${config.radius}px`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.32), inset 0 -1px 0 hsl(var(--primary) / ${(
                (config.ambient / 100) * 0.42
              ).toFixed(2)})`,
            }}
          />

          {/* Quiet hover-only mute toggle for direct video files only */}
          {item.kind === "video" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLocalMuted((m) => !m);
              }}
              aria-label={localMuted ? "Unmute video" : "Mute video"}
              className={cn(
                "absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center backdrop-blur-md transition-opacity cursor-pointer",
                hovered ? "opacity-100" : "opacity-0"
              )}
            >
              {localMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </motion.div>

      {/* Subtle slideshow dots when multiple items are uploaded */}
      {itemsCount > 1 && (
        <div className="relative z-10 mt-4 flex items-center gap-1.5">
          {Array.from({ length: itemsCount }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Show media ${idx + 1}`}
              onClick={() => onSelectIndex(idx)}
              className={cn(
                "h-1.5 rounded-full transition-all cursor-pointer",
                idx === activeIndex
                  ? "w-5 bg-primary"
                  : "w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground"
              )}
            />
          ))}
        </div>
      )}

      {/* Optional Caption */}
      {config.showCaption && (config.captionTitle || config.captionMeta) && (
        <div className="relative z-10 mt-4 text-center space-y-0.5">
          {config.captionTitle && (
            <p className="text-xs font-semibold text-foreground">{config.captionTitle}</p>
          )}
          {config.captionMeta && (
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              {config.captionMeta}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

/** Layered 3D Gallery Stack for multiple photos/videos */
const StackGallery: React.FC<{
  config: HeroShowcaseConfig;
  readyItems: HeroMediaItem[];
  resolvedUrls: Record<string, string>;
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
}> = ({ config, readyItems, resolvedUrls, activeIndex, onSelectIndex }) => {
  const [fanned, setFanned] = useState(false);

  const ordered = [
    ...readyItems.slice(activeIndex),
    ...readyItems.slice(0, activeIndex),
  ].slice(0, 4);

  const maxW = config.scale === "large" ? "max-w-[540px]" : "max-w-[450px]";

  return (
    <div
      onMouseEnter={() => setFanned(true)}
      onMouseLeave={() => setFanned(false)}
      className={cn("relative w-full mx-auto py-8 px-4 flex flex-col items-center", maxW)}
      style={{ perspective: "1200px" }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle, hsl(var(--primary) / ${(
            (config.ambient / 100) * 0.34
          ).toFixed(2)}), transparent 70%)`,
        }}
      />

      <div
        className="relative w-full"
        style={{ aspectRatio: ASPECT_RATIO_CSS[config.aspect] || "16 / 10" }}
      >
        {ordered
          .slice()
          .reverse()
          .map((item, revIdx) => {
            const depth = ordered.length - 1 - revIdx;
            const isFront = depth === 0;
            const originalIdx = readyItems.findIndex((r) => r.id === item.id);
            const fanX = fanned ? depth * 30 - 12 : depth * 12;
            const fanY = fanned ? depth * -16 : depth * -9;
            const fanRot = fanned ? depth * 6.5 - 2 : depth * 3.2;

            return (
              <motion.div
                key={item.id}
                onClick={() => !isFront && onSelectIndex(originalIdx)}
                animate={{
                  x: fanX,
                  y: fanY,
                  rotateZ: fanRot,
                  scale: 1 - depth * 0.055,
                  opacity: 1 - depth * 0.14,
                }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className={cn(
                  "absolute inset-0 overflow-hidden border border-white/20 shadow-[0_26px_55px_-20px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.26)]",
                  !isFront && "cursor-pointer hover:brightness-110"
                )}
                style={{ borderRadius: `${config.radius}px`, zIndex: ordered.length - depth }}
              >
                <MediaNode
                  item={item}
                  src={resolvedUrls[item.id]}
                  fit={config.fit}
                  muted={config.videoMuted}
                  loop={config.videoLoop}
                />
                {isFront && config.shine > 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                    style={{
                      opacity: (config.shine / 100) * 0.55,
                      background:
                        "linear-gradient(125deg, transparent 22%, rgba(255,255,255,0.4) 45%, transparent 68%)",
                    }}
                  />
                )}
              </motion.div>
            );
          })}
      </div>

      {config.showCaption && (config.captionTitle || config.captionMeta) && (
        <div className="relative z-10 mt-6 text-center space-y-0.5">
          {config.captionTitle && (
            <p className="text-xs font-semibold text-foreground">{config.captionTitle}</p>
          )}
          {config.captionMeta && (
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              {config.captionMeta}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

/** Pure display component for the Home Hero (zero edit/upload controls!) */
export const HeroShowcase: React.FC<{
  config: HeroShowcaseConfig;
  resolvedUrls: Record<string, string>;
}> = ({ config, resolvedUrls }) => {
  const readyItems = config.items.filter((i) => !!resolvedUrls[i.id]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const idx = readyItems.findIndex((i) => i.id === config.activeItemId);
    if (idx >= 0) setActiveIndex(idx);
    else if (activeIndex >= readyItems.length) setActiveIndex(0);
  }, [config.activeItemId, readyItems.length]);

  useEffect(() => {
    if (!config.slideshow || readyItems.length <= 1 || config.layout === "notes") return;
    const ms = Math.max(3, config.slideshowSec) * 1000;
    const t = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % readyItems.length);
    }, ms);
    return () => window.clearInterval(t);
  }, [config.slideshow, config.slideshowSec, readyItems.length, config.layout]);

  // If user chose Notes Deck OR has not uploaded any media yet, show the real Notes Preview Deck
  if (config.layout === "notes" || readyItems.length === 0) {
    return <NotesPreviewDeck />;
  }

  const current = readyItems[activeIndex % readyItems.length];
  const src = resolvedUrls[current.id];

  if (config.layout === "stack") {
    return (
      <StackGallery
        config={config}
        readyItems={readyItems}
        resolvedUrls={resolvedUrls}
        activeIndex={activeIndex % readyItems.length}
        onSelectIndex={setActiveIndex}
      />
    );
  }

  if (config.layout === "frame") {
    return (
      <div
        className={cn(
          "surface-card rounded-2xl p-3 sm:p-4 mx-auto border border-border shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]",
          config.scale === "large" ? "max-w-[600px]" : "max-w-[490px]"
        )}
      >
        <ThreeDSurface
          config={{ ...config, tilt: Math.min(45, config.tilt), showCaption: false }}
          item={current}
          src={src}
          itemsCount={readyItems.length}
          activeIndex={activeIndex % readyItems.length}
          onSelectIndex={setActiveIndex}
          className="py-1 px-0"
        />
        {config.showCaption && (config.captionTitle || config.captionMeta) && (
          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-3 px-1">
            <div className="min-w-0">
              {config.captionTitle && (
                <p className="text-xs font-semibold text-foreground truncate">
                  {config.captionTitle}
                </p>
              )}
              {config.captionMeta && (
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground truncate">
                  {config.captionMeta}
                </p>
              )}
            </div>
            <span className="px-2 py-0.5 rounded bg-muted border border-border text-[9.5px] font-mono uppercase text-muted-foreground shrink-0">
              {current.kind}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <ThreeDSurface
      config={config}
      item={current}
      src={src}
      itemsCount={readyItems.length}
      activeIndex={activeIndex % readyItems.length}
      onSelectIndex={setActiveIndex}
    />
  );
};
