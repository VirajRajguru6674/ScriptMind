import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type MascotMood =
  | "idle"
  | "email"
  | "passwordHidden"
  | "passwordShown"
  | "loading"
  | "error";

interface StudyMascotStageProps {
  mood: MascotMood;
}

const IDLE_QUIPS = [
  "2× speed still counts as studying. Barely.",
  "Bookmarking a 3-hour lecture ≠ watching it.",
  "Skipping the sponsor read in 3... 2... 1.",
  "Coffee: 80%. Exam readiness: classified.",
  "We take the notes so you keep your sanity.",
  "Yes, we actually read past timestamp 04:00.",
];

const MOOD_QUIPS: Record<Exclude<MascotMood, "idle">, string> = {
  email: "Checking the handwriting... looks legit.",
  passwordHidden: "Eyes off the screen. Scout's honor.",
  passwordShown: "Bold move displaying that in broad daylight.",
  loading: "Verifying your hall pass...",
  error: "Ooh. That answer didn't pass the quiz.",
};

interface EyePairProps {
  pupilX: number;
  pupilY: number;
  closed?: boolean;
  isError?: boolean;
  darkPupil?: boolean;
  spacing?: number;
  size?: number;
}

const EyePair: React.FC<EyePairProps> = ({
  pupilX,
  pupilY,
  closed = false,
  isError = false,
  darkPupil = true,
  spacing = 12,
  size = 11,
}) => {
  const strokeColor = darkPupil ? "#14171C" : "#F4F3EF";

  if (isError) {
    return (
      <div className="flex items-center" style={{ gap: `${spacing}px` }}>
        {[0, 1].map((i) => (
          <svg
            key={i}
            width={size}
            height={size}
            viewBox="0 0 12 12"
            fill="none"
          >
            <path
              d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center" style={{ gap: `${spacing}px` }}>
      {[0, 1].map((i) => (
        <motion.div
          key={i}
          animate={{ scaleY: closed ? 0.14 : 1 }}
          transition={{ duration: 0.14, ease: "easeOut" }}
          className="rounded-full flex items-center justify-center relative overflow-hidden"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            backgroundColor: closed
              ? strokeColor
              : darkPupil
                ? "#FFFFFF"
                : "#101216",
            border: darkPupil ? "1.5px solid #14171C" : "1.5px solid #F4F3EF",
          }}
        >
          {!closed && (
            <motion.div
              animate={{ x: pupilX, y: pupilY }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="rounded-full"
              style={{
                width: `${Math.max(4, size * 0.48)}px`,
                height: `${Math.max(4, size * 0.48)}px`,
                backgroundColor: darkPupil ? "#14171C" : "#F4F3EF",
              }}
            />
          )}
        </motion.div>
      ))}
    </div>
  );
};

export const StudyMascotStage: React.FC<StudyMascotStageProps> = ({ mood }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [cursorOffset, setCursorOffset] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);
  const [idleIndex, setIdleIndex] = useState(0);
  const [bounceId, setBounceId] = useState<string | null>(null);

  // Smooth cursor tracking
  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / 140;
      const dy = (e.clientY - cy) / 140;
      setCursorOffset({
        x: Math.max(-2.6, Math.min(2.6, dx)),
        y: Math.max(-2.2, Math.min(2.2, dy)),
      });
    };
    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  // Natural blinking loop
  useEffect(() => {
    let inner: ReturnType<typeof setTimeout>;
    const outer = setInterval(() => {
      setIsBlinking(true);
      inner = setTimeout(() => setIsBlinking(false), 140);
    }, 3800);
    return () => {
      clearInterval(outer);
      clearTimeout(inner);
    };
  }, []);

  // Rotate witty idle lines
  useEffect(() => {
    if (mood !== "idle") return;
    const id = setInterval(() => {
      setIdleIndex((prev) => (prev + 1) % IDLE_QUIPS.length);
    }, 5200);
    return () => clearInterval(id);
  }, [mood]);

  const triggerBounce = (id: string) => {
    setBounceId(id);
    if (mood === "idle") {
      setIdleIndex((prev) => (prev + 1) % IDLE_QUIPS.length);
    }
    setTimeout(() => setBounceId((cur) => (cur === id ? null : cur)), 380);
  };

  // Compute eye direction & state from mood
  const eyeX =
    mood === "passwordShown"
      ? 2.8
      : mood === "passwordHidden"
        ? -2.8
        : mood === "email"
          ? 2.4
          : cursorOffset.x;

  const eyeY =
    mood === "passwordHidden"
      ? -1.2
      : mood === "email"
        ? 0.6
        : cursorOffset.y;

  const eyesClosed = mood === "passwordHidden" || isBlinking;
  const activeCaption =
    mood === "idle" ? IDLE_QUIPS[idleIndex] : MOOD_QUIPS[mood];

  const statusTag =
    mood === "idle"
      ? "READY"
      : mood === "email"
        ? "READING"
        : mood === "passwordHidden"
          ? "NOT PEEKING"
          : mood === "passwordShown"
            ? "PEEKING"
            : mood === "loading"
              ? "CHECKING"
              : "WHOOPS";

  const statusColor =
    mood === "error"
      ? "text-red-400 bg-red-500/10 border-red-500/25"
      : mood === "passwordShown"
        ? "text-amber-300 bg-amber-500/10 border-amber-500/25"
        : mood === "loading"
          ? "text-sky-300 bg-sky-500/10 border-sky-500/25"
          : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";

  return (
    <div
      ref={stageRef}
      className="rounded-xl border border-white/10 bg-[#151820] overflow-hidden shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] select-none"
    >
      {/* Window Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-white/[0.02]">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-white/15" />
          <span className="w-2 h-2 rounded-full bg-white/15" />
          <span className="w-2 h-2 rounded-full bg-white/15" />
          <span className="ml-2 text-[11px] font-mono text-white/50">
            study-crew.desk
          </span>
        </div>
        <span
          className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${statusColor}`}
        >
          {statusTag}
        </span>
      </div>

      {/* Character Stage */}
      <div className="relative h-[210px] flex items-end justify-center px-6 pt-6 overflow-hidden">
        {/* Subtle ruled background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />

        {/* Desk Baseline */}
        <div className="absolute bottom-0 inset-x-0 h-5 bg-[#0F1116] border-t border-white/[0.08]" />

        {/* Speech Bubble Indicator */}
        <AnimatePresence mode="wait">
          <motion.div
            key={mood === "idle" ? `idle-${idleIndex}` : mood}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="absolute top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap max-w-[92%] truncate px-3 py-1 rounded-full bg-[#1E222D] border border-white/10 text-[11px] font-medium text-white/85 shadow-sm z-20"
          >
            {activeCaption}
          </motion.div>
        </AnimatePresence>

        {/* Mascot Trio */}
        <div className="relative z-10 flex items-end justify-center gap-3 pb-5">
          {/* 1. The Note Sheet (Nerdy Perfectionist) */}
          <motion.button
            type="button"
            onClick={() => triggerBounce("sheet")}
            title="Click me!"
            animate={{
              y:
                bounceId === "sheet"
                  ? -18
                  : mood === "loading"
                    ? [0, -8, 0]
                    : [0, -3, 0],
              rotate:
                mood === "error"
                  ? -7
                  : mood === "passwordHidden"
                    ? -5
                    : mood === "passwordShown"
                      ? 5
                      : mood === "email"
                        ? 3
                        : 0,
            }}
            transition={
              bounceId === "sheet"
                ? { type: "spring", stiffness: 420, damping: 14 }
                : mood === "loading"
                  ? { duration: 0.55, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
            }
            className="relative w-[92px] h-[126px] rounded-t-xl rounded-b-sm bg-[#F4F3EF] border-2 border-[#14171C] shadow-[0_8px_20px_rgba(0,0,0,0.4)] flex flex-col items-center pt-6 cursor-pointer origin-bottom focus:outline-none"
          >
            {/* Paperclip notch */}
            <div className="absolute -top-2.5 left-4 w-4 h-5 rounded-full border-2 border-[#E5484D] bg-transparent" />
            {/* Corner fold */}
            <div className="absolute top-0 right-0 w-4 h-4 bg-[#DEDCD4] border-l-2 border-b-2 border-[#14171C] rounded-bl-sm" />

            <EyePair
              pupilX={eyeX}
              pupilY={eyeY}
              closed={eyesClosed}
              isError={mood === "error"}
              darkPupil={true}
              spacing={10}
              size={13}
            />

            {/* Mouth */}
            <motion.div
              animate={{
                width:
                  mood === "passwordShown"
                    ? 10
                    : mood === "error"
                      ? 14
                      : 18,
                height: mood === "passwordShown" ? 10 : 3,
                borderRadius: mood === "passwordShown" ? "9999px" : "9999px",
                rotate: mood === "error" ? -10 : 0,
              }}
              transition={{ duration: 0.2 }}
              className="mt-3 bg-[#14171C]"
            />

            {/* Ruled note lines */}
            <div className="mt-4 w-full px-4 space-y-2">
              <div className="h-[2px] w-full bg-[#14171C]/15 rounded-full" />
              <div className="h-[2px] w-4/5 bg-[#14171C]/15 rounded-full" />
              <div className="h-[2px] w-3/5 bg-[#E5484D]/55 rounded-full" />
            </div>
          </motion.button>

          {/* 2. The Play Cube (Energetic Video Buddy) */}
          <motion.button
            type="button"
            onClick={() => triggerBounce("play")}
            title="Click me!"
            animate={{
              y:
                bounceId === "play"
                  ? -22
                  : mood === "loading"
                    ? [0, -11, 0]
                    : [0, -4, 0],
              rotate:
                mood === "error"
                  ? 8
                  : mood === "passwordHidden"
                    ? -8
                    : mood === "passwordShown"
                      ? 6
                      : mood === "email"
                        ? 2
                        : 0,
            }}
            transition={
              bounceId === "play"
                ? { type: "spring", stiffness: 450, damping: 13 }
                : mood === "loading"
                  ? {
                      duration: 0.55,
                      delay: 0.12,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
                  : {
                      duration: 2.9,
                      delay: 0.4,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
            }
            className="relative w-[96px] h-[94px] rounded-2xl bg-[#E5484D] border-2 border-[#14171C] shadow-[0_8px_20px_rgba(0,0,0,0.45)] flex flex-col items-center justify-center pt-1 cursor-pointer origin-bottom focus:outline-none"
          >
            {/* Tiny antenna play badge */}
            <div className="absolute -top-3 px-2 py-0.5 rounded-full bg-[#14171C] border border-white/15 flex items-center gap-1">
              <span className="w-0 h-0 border-t-[3.5px] border-t-transparent border-l-[6px] border-l-white border-b-[3.5px] border-b-transparent" />
              <span className="text-[7px] font-mono text-white tracking-wider">
                2X
              </span>
            </div>

            <EyePair
              pupilX={eyeX}
              pupilY={eyeY}
              closed={eyesClosed}
              isError={mood === "error"}
              darkPupil={true}
              spacing={12}
              size={14}
            />

            {/* Expressive mouth */}
            {mood === "passwordHidden" ? (
              <div className="mt-3 w-4 h-[3px] bg-[#14171C] rounded-full" />
            ) : mood === "error" ? (
              <div className="mt-3 w-5 h-2.5 border-t-[2.5px] border-[#14171C] rounded-t-full" />
            ) : (
              <div className="mt-3 w-6 h-3 border-b-[2.5px] border-[#14171C] rounded-b-full" />
            )}

            {/* Subtle blush marks */}
            <div className="absolute bottom-5 left-3 w-2.5 h-1.5 rounded-full bg-white/25" />
            <div className="absolute bottom-5 right-3 w-2.5 h-1.5 rounded-full bg-white/25" />
          </motion.button>

          {/* 3. The Flashcard Block (Deadpan Crammer) */}
          <motion.button
            type="button"
            onClick={() => triggerBounce("card")}
            title="Click me!"
            animate={{
              y:
                bounceId === "card"
                  ? -16
                  : mood === "loading"
                    ? [0, -7, 0]
                    : [0, -2.5, 0],
              rotate:
                mood === "error"
                  ? -4
                  : mood === "passwordHidden"
                    ? 6
                    : mood === "passwordShown"
                      ? 4
                      : 0,
            }}
            transition={
              bounceId === "card"
                ? { type: "spring", stiffness: 400, damping: 15 }
                : mood === "loading"
                  ? {
                      duration: 0.55,
                      delay: 0.24,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
                  : {
                      duration: 3.8,
                      delay: 0.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
            }
            className="relative w-[86px] h-[108px] rounded-xl bg-[#272D38] border-2 border-[#14171C] shadow-[0_8px_20px_rgba(0,0,0,0.45)] flex flex-col items-center pt-5 cursor-pointer origin-bottom focus:outline-none"
          >
            {/* Stacked card top rim */}
            <div className="absolute -top-1.5 inset-x-2 h-2 rounded-t-md bg-[#363E4C] border-t border-x border-white/15 -z-10" />
            <span className="text-[8px] font-mono uppercase tracking-wider text-white/45 mb-2.5">
              Q · 01
            </span>

            <EyePair
              pupilX={eyeX}
              pupilY={eyeY}
              closed={eyesClosed}
              isError={mood === "error"}
              darkPupil={false}
              spacing={10}
              size={12}
            />

            {/* Deadpan brow/mouth line */}
            <motion.div
              animate={{
                width: mood === "passwordShown" ? 16 : 12,
                rotate: mood === "passwordShown" ? -12 : mood === "error" ? 12 : 0,
              }}
              transition={{ duration: 0.2 }}
              className="mt-3.5 h-[2.5px] bg-[#F4F3EF]/85 rounded-full"
            />
          </motion.button>
        </div>
      </div>

      {/* Interactive Footer Hint */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-white/[0.08] bg-[#12151B] text-[10px] font-mono text-white/45">
        <span>Click any buddy for a tip</span>
        <span className="tabular-nums text-white/60">
          {mood === "passwordHidden"
            ? "PRIVACY: ON"
            : mood === "passwordShown"
              ? "PRIVACY: BRAVE"
              : "CURSORS: TRACKED"}
        </span>
      </div>
    </div>
  );
};
