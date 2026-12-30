import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Play,
  FileText,
  Compass,
  PenTool,
  Sparkles,
} from "lucide-react";

const stages = [
  {
    id: 0,
    short: "Video",
    title: "Reading the video",
    subtitle: "Getting the video details and captions.",
    icon: Play,
  },
  {
    id: 1,
    short: "Transcript",
    title: "Going through what was said",
    subtitle: "Picking out the main points from the video.",
    icon: Compass,
  },
  {
    id: 2,
    short: "Organize",
    title: "Sorting the key ideas",
    subtitle: "Grouping topics in an easy order.",
    icon: FileText,
  },
  {
    id: 3,
    short: "Write",
    title: "Writing simple notes",
    subtitle: "Turning it into short, clear sentences.",
    icon: PenTool,
  },
  {
    id: 4,
    short: "Done",
    title: "Finishing up your notes",
    subtitle: "Making everything clean and easy to read.",
    icon: Sparkles,
  },
];

const reflections = [
  {
    tag: "Study tip",
    text: "Short, clear notes are easier to remember than long walls of text.",
  },
  {
    tag: "Quick tip",
    text: "Read the key takeaways first to get the big picture fast.",
  },
  {
    tag: "Next step",
    text: "Try the Quiz or Flashcards tab once your notes are ready.",
  },
  {
    tag: "Ask AI",
    text: "Confused by a topic? Switch to Ask AI to get a simple answer.",
  },
];

interface GenerationLoaderProps {
  isCompleting?: boolean;
  onComplete?: () => void;
}

const DIAL_SIZE = 240;
const STROKE = 7;
const RADIUS = (DIAL_SIZE - 42) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function GenerationLoader({
  isCompleting = false,
  onComplete,
}: GenerationLoaderProps) {
  const [progress, setProgress] = useState(3);
  const [quoteIdx, setQuoteIdx] = useState(0);

  // Smooth organic progress glide; snaps gracefully to 100% when isCompleting=true
  useEffect(() => {
    if (isCompleting) {
      setProgress(100);
      const doneTimer = setTimeout(() => {
        onComplete?.();
      }, 900);
      return () => clearTimeout(doneTimer);
    }

    const tick = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) return 92;
        const step =
          prev < 25 ? 1.15 : prev < 55 ? 0.72 : prev < 78 ? 0.42 : 0.16;
        return Math.min(92, prev + step);
      });
    }, 120);
    return () => clearInterval(tick);
  }, [isCompleting, onComplete]);

  // Rotate quiet reflection
  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % reflections.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  const currentStageIdx = isCompleting
    ? stages.length - 1
    : Math.min(
        stages.length - 1,
        Math.floor((progress / 100) * stages.length)
      );

  const stage = stages[currentStageIdx];
  const StageIcon = stage.icon;
  const displayPct = Math.round(progress);
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress / 100);

  // Bead position at tip of circular arc
  const angleRad = ((progress / 100) * 360 - 90) * (Math.PI / 180);
  const center = DIAL_SIZE / 2;
  const beadX = center + RADIUS * Math.cos(angleRad);
  const beadY = center + RADIUS * Math.sin(angleRad);

  const reflection = reflections[quoteIdx];

  return (
    <div className="w-full h-full flex items-center justify-center p-6 sm:p-10 relative overflow-hidden">
      {/* Subtle concentric compass aura */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 44%, hsl(var(--primary) / 0.09) 0%, transparent 48%)",
        }}
      />

      {/* Quiet drafting grid */}
      <div
        className="pointer-events-none absolute inset-0 bg-grid-paper opacity-[0.28]"
        style={{
          maskImage:
            "radial-gradient(ellipse 60% 60% at 50% 46%, #000 10%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 60% 60% at 50% 46%, #000 10%, transparent 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-lg flex flex-col items-center text-center space-y-8">
        {/* Radial Compass Dial Centerpiece */}
        <div
          className="relative flex items-center justify-center"
          style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
        >
          {/* Slow rotating outer dashed orbit ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border border-dashed border-border"
          />

          {/* Orbiting tiny satellite marker */}
          <motion.div
            animate={{ rotate: isCompleting ? 360 : -360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
            className="absolute inset-[6px] rounded-full pointer-events-none"
          >
            <span className="block w-2 h-2 rounded-full bg-primary/60 absolute -top-1 left-1/2 -translate-x-1/2" />
          </motion.div>

          {/* SVG Radial Progress Gauge */}
          <svg
            width={DIAL_SIZE}
            height={DIAL_SIZE}
            viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
            className="relative z-10"
          >
            <defs>
              <linearGradient
                id="scriptmindDialGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop
                  offset="0%"
                  stopColor={
                    isCompleting
                      ? "hsl(152 60% 45%)"
                      : "hsl(var(--primary) / 0.85)"
                  }
                />
                <stop
                  offset="100%"
                  stopColor={
                    isCompleting ? "hsl(152 60% 45%)" : "hsl(28 92% 60%)"
                  }
                />
              </linearGradient>
            </defs>

            {/* 60 subtle compass tick marks */}
            {Array.from({ length: 60 }).map((_, i) => {
              const deg = i * 6;
              const isMajor = i % 5 === 0;
              const inner = RADIUS - (isMajor ? 16 : 12);
              const outer = RADIUS - 9;
              const rad = ((deg - 90) * Math.PI) / 180;
              const reached = (i / 60) * 100 <= progress;
              return (
                <line
                  key={i}
                  x1={center + inner * Math.cos(rad)}
                  y1={center + inner * Math.sin(rad)}
                  x2={center + outer * Math.cos(rad)}
                  y2={center + outer * Math.sin(rad)}
                  stroke={
                    reached
                      ? isCompleting
                        ? "hsl(152 60% 45% / 0.7)"
                        : "hsl(var(--primary) / 0.65)"
                      : "hsl(var(--border))"
                  }
                  strokeWidth={isMajor ? 1.8 : 1}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Base ring track */}
            <circle
              cx={center}
              cy={center}
              r={RADIUS}
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth={STROKE}
            />

            {/* Animated progress arc */}
            <motion.circle
              cx={center}
              cy={center}
              r={RADIUS}
              fill="none"
              stroke="url(#scriptmindDialGrad)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              animate={{ strokeDashoffset }}
              transition={{
                duration: isCompleting ? 0.6 : 0.35,
                ease: [0.22, 1, 0.36, 1],
              }}
              transform={`rotate(-90 ${center} ${center})`}
            />

            {/* Glowing tip bead */}
            <motion.circle
              animate={{ cx: beadX, cy: beadY }}
              transition={{
                duration: isCompleting ? 0.6 : 0.35,
                ease: [0.22, 1, 0.36, 1],
              }}
              r={6}
              fill="hsl(var(--card))"
              stroke={
                isCompleting ? "hsl(152 60% 45%)" : "hsl(var(--primary))"
              }
              strokeWidth={2.5}
            />
          </svg>

          {/* Center Core Card */}
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={isCompleting ? "complete-icon" : stage.id}
                initial={{ opacity: 0, scale: 0.75, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: -4 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className={`mb-2 w-8 h-8 rounded-lg border flex items-center justify-center ${
                  isCompleting
                    ? "bg-emerald-500/12 border-emerald-500/35 text-emerald-500"
                    : "bg-card border-border text-primary shadow-sm"
                }`}
              >
                {isCompleting ? (
                  <Check className="w-4 h-4 stroke-[2.5]" />
                ) : (
                  <StageIcon className="w-4 h-4" />
                )}
              </motion.div>
            </AnimatePresence>

            <div className="text-4xl font-mono font-bold tracking-tight text-foreground tabular-nums leading-none">
              {displayPct}
              <span className="text-base text-muted-foreground font-medium ml-0.5">
                %
              </span>
            </div>

            <span
              className={`mt-1.5 text-sm font-serif italic ${
                isCompleting ? "text-emerald-500" : "text-muted-foreground"
              }`}
            >
              {isCompleting ? "Complete" : stage.short}
            </span>
          </div>
        </div>

        {/* Dynamic Heading & Subtitle */}
        <div className="space-y-1.5 max-w-md">
          <AnimatePresence mode="wait">
            <div className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-foreground">
              {isCompleting ? "Your notes are ready" : stage.title}
            </div>
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.p
              key={isCompleting ? "done-p" : `sub-${stage.id}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="text-xs sm:text-sm text-muted-foreground"
            >
              {isCompleting
                ? "Opening your easy-to-read study notes now."
                : stage.subtitle}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Sleek Stage Pill Track */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {stages.map((s, idx) => {
            const done = isCompleting || idx < currentStageIdx;
            const active = !isCompleting && idx === currentStageIdx;
            return (
              <div
                key={s.id}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-medium transition-all duration-300 ${
                  done
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
                    : active
                      ? "bg-card border-primary/40 text-foreground shadow-sm"
                      : "bg-muted/35 border-border text-muted-foreground/55"
                }`}
              >
                {done ? (
                  <Check className="w-3 h-3 stroke-[2.5]" />
                ) : active ? (
                  <motion.span
                    animate={{ scale: [1, 1.35, 1], opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                    className="w-1.5 h-1.5 rounded-full bg-primary"
                  />
                ) : (
                  <span className="font-mono text-[9px] opacity-60">
                    0{idx + 1}
                  </span>
                )}
                <span>{s.short}</span>
              </div>
            );
          })}
        </div>

        {/* Quiet Clickable Reflection Pill */}
        <button
          type="button"
          onClick={() => setQuoteIdx((prev) => (prev + 1) % reflections.length)}
          title="Click for another thought"
          className="group w-full max-w-md rounded-xl border border-border bg-muted/35 hover:bg-muted/55 px-5 py-3.5 text-center transition-colors cursor-pointer focus:outline-none"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={quoteIdx}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.3 }}
              className="space-y-1"
            >
              <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-primary/85">
                {reflection.tag}
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed group-hover:text-foreground/90 transition-colors">
                “{reflection.text}”
              </p>
            </motion.div>
          </AnimatePresence>
        </button>
      </div>
    </div>
  );
}
