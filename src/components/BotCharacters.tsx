import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BODY_TONES, type BotBodyTone, type BotCharacterId } from "@/lib/botStore";

export type BotMood = "idle" | "happy" | "thinking" | "talking" | "surprised" | "sleepy";

export const BOT_CHARACTERS: { id: BotCharacterId; label: string; vibe: string }[] = [
  { id: "sprout", label: "Sprout", vibe: "Cozy headphones" },
  { id: "cat", label: "Mochi Cat", vibe: "Playful ears" },
  { id: "fox", label: "Kitsune", vibe: "Clever fox" },
  { id: "panda", label: "Boba Panda", vibe: "Chill scholar" },
  { id: "owl", label: "Astro Owl", vibe: "Night owl" },
];

interface BotCharacterSvgProps {
  character: BotCharacterId;
  bodyTone: BotBodyTone;
  accentHex?: string;
  mood: BotMood;
  eyeOffset: { x: number; y: number };
  blinking: boolean;
  spinning: boolean;
  className?: string;
  /** Unique suffix so SVG gradient IDs don't clash when rendering previews */
  uid?: string;
}

export const BotCharacterSvg: React.FC<BotCharacterSvgProps> = ({
  character,
  bodyTone,
  accentHex,
  mood,
  eyeOffset,
  blinking,
  spinning,
  className,
  uid = "main",
}) => {
  const tone = BODY_TONES[bodyTone] || BODY_TONES.cream;
  const accent = accentHex && /^#[0-9a-fA-F]{6}$/.test(accentHex) ? accentHex : "hsl(var(--primary))";
  const isHappy = mood === "happy";
  const isTalking = mood === "talking";
  const isThinking = mood === "thinking";
  const isSurprised = mood === "surprised";
  const isSleepy = mood === "sleepy";

  const px = eyeOffset.x * 0.7;
  const py = eyeOffset.y * 0.7;
  const idShell = `bc-shell-${uid}`;
  const idFace = `bc-face-${uid}`;
  const idBoot = `bc-boot-${uid}`;

  return (
    <motion.div
      animate={{
        rotate: spinning ? 360 : 0,
        y: isSurprised ? -9 : isHappy ? [0, -7, 0] : [0, -3, 0],
      }}
      transition={
        spinning
          ? { duration: 0.58, ease: [0.22, 1, 0.36, 1] }
          : isHappy
            ? { duration: 0.45, ease: "easeOut" }
            : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
      }
      className={className || "relative w-[86px] h-[98px] select-none"}
    >
      <svg
        viewBox="0 0 100 112"
        className="w-full h-full overflow-visible drop-shadow-[0_10px_18px_rgba(0,0,0,0.42)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={idShell} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tone.top} />
            <stop offset="68%" stopColor={tone.mid} />
            <stop offset="100%" stopColor={tone.bot} />
          </linearGradient>
          <linearGradient id={idFace} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tone.faceTop} />
            <stop offset="100%" stopColor={tone.faceBot} />
          </linearGradient>
          <linearGradient id={idBoot} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="50" cy="106" rx="22" ry="4.5" fill="rgba(0,0,0,0.34)" />

        {/* Sneakers / Feet */}
        <motion.g
          style={{ transformOrigin: "40px 94px" }}
          animate={{ rotate: isHappy ? [-8, 6, -8] : 0 }}
          transition={{ duration: 0.45, repeat: isHappy ? Infinity : 0 }}
        >
          <rect x="31" y="92" width="16" height="11" rx="5.5" fill={`url(#${idBoot})`} stroke="#0f172a" strokeWidth="1.6" />
          <path d="M33 99 H45" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </motion.g>
        <motion.g
          style={{ transformOrigin: "60px 94px" }}
          animate={{ rotate: isHappy ? [8, -6, 8] : 0 }}
          transition={{ duration: 0.45, repeat: isHappy ? Infinity : 0 }}
        >
          <rect x="53" y="92" width="16" height="11" rx="5.5" fill={`url(#${idBoot})`} stroke="#0f172a" strokeWidth="1.6" />
          <path d="M55 99 H67" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </motion.g>

        {/* Fox fluffy tail behind body */}
        {character === "fox" && (
          <motion.g
            style={{ transformOrigin: "72px 84px" }}
            animate={{ rotate: [-6, 12, -6] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d="M70 84 Q90 80 91 66 Q80 65 70 76 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.5" />
            <path d="M84 71 Q90 68 91 66 Q86 64 81 67 Z" fill="#fff7ed" />
          </motion.g>
        )}

        {/* Left connected arm */}
        <motion.g
          style={{ transformOrigin: "28px 72px" }}
          animate={{ rotate: isSurprised ? 58 : isHappy ? [14, 30, 14] : [8, 16, 8] }}
          transition={{ duration: isHappy ? 0.55 : 2.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <rect
            x="16"
            y="68"
            width="14"
            height="22"
            rx="7"
            fill={character === "panda" ? "#1e293b" : `url(#${idShell})`}
            stroke={character === "panda" ? "#0f172a" : tone.stroke}
            strokeWidth="1.7"
          />
          <circle cx="23" cy="84" r="4" fill={character === "panda" ? "#475569" : "#ffb4a2"} />
        </motion.g>

        {/* Right connected WAVING arm */}
        <motion.g
          style={{ transformOrigin: "72px 72px" }}
          animate={{
            rotate: isSurprised
              ? -58
              : isHappy || isTalking
                ? [-18, -58, -24, -56, -18]
                : [-10, -22, -10],
          }}
          transition={{
            duration: isHappy || isTalking ? 0.8 : 2.8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <rect
            x="70"
            y="68"
            width="14"
            height="22"
            rx="7"
            fill={character === "panda" ? "#1e293b" : `url(#${idShell})`}
            stroke={character === "panda" ? "#0f172a" : tone.stroke}
            strokeWidth="1.7"
          />
          <circle cx="77" cy="84" r="4" fill={character === "panda" ? "#475569" : "#ffb4a2"} />
        </motion.g>

        {/* Cozy torso */}
        <rect
          x="26"
          y="63"
          width="48"
          height="33"
          rx="16"
          fill={`url(#${idShell})`}
          stroke={tone.stroke}
          strokeWidth="2"
        />

        {/* Scarf colored by accentHex or active theme */}
        <path
          d="M27 66 Q50 75 73 66 L72 74 Q50 82 28 74 Z"
          fill={accent}
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeOpacity="0.22"
        />
        <rect
          x="56"
          y="71"
          width="10"
          height="14"
          rx="4"
          fill={accent}
          stroke="#0f172a"
          strokeWidth="1.1"
          strokeOpacity="0.2"
          transform="rotate(8 61 78)"
        />
        <path
          d="M39 81 H54 A2 2 0 0 1 56 83 V88 A6 6 0 0 1 50 94 H43 A6 6 0 0 1 37 88 V83 A2 2 0 0 1 39 81 Z"
          fill={tone.pocket}
          stroke={tone.stroke}
          strokeWidth="1"
          strokeOpacity="0.45"
        />

        {/* Character-specific Topper & Ears */}
        {character === "sprout" && (
          <>
            <motion.g
              style={{ transformOrigin: "50px 24px" }}
              animate={{
                rotate: isTalking ? [-8, 10, -7, 8, 0] : isThinking ? [-12, 12, -10, 0] : [0, 6, -5, 0],
              }}
              transition={{ duration: isTalking ? 0.6 : 2.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <path d="M50 24 Q49 14 50 9" stroke="#52b788" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <path d="M50 13 Q40 5 35 12 Q41 18 50 13Z" fill="#52b788" stroke="#2d6a4f" strokeWidth="1.2" />
              <path d="M50 11 Q60 2 66 9 Q59 16 50 11Z" fill="#74c69d" stroke="#2d6a4f" strokeWidth="1.2" />
            </motion.g>
            <rect x="11" y="36" width="11" height="22" rx="5.5" fill={accent} stroke="#0f172a" strokeWidth="1.2" strokeOpacity="0.3" />
            <rect x="78" y="36" width="11" height="22" rx="5.5" fill={accent} stroke="#0f172a" strokeWidth="1.2" strokeOpacity="0.3" />
            <path d="M16 40 Q16 19 50 19 Q84 19 84 40" fill="none" stroke={accent} strokeWidth="4.2" strokeLinecap="round" />
          </>
        )}

        {character === "cat" && (
          <>
            <path d="M22 36 L19 11 L40 24 Z" fill={`url(#${idShell})`} stroke={tone.stroke} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M25 32 L23 18 L35 25 Z" fill="#ffb3c6" />
            <path d="M78 36 L81 11 L60 24 Z" fill={`url(#${idShell})`} stroke={tone.stroke} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M75 32 L77 18 L65 25 Z" fill="#ffb3c6" />
          </>
        )}

        {character === "fox" && (
          <>
            <path d="M20 38 L16 8 L41 25 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M24 33 L21 16 L36 26 Z" fill="#ffedd5" />
            <path d="M80 38 L84 8 L59 25 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M76 33 L79 16 L64 26 Z" fill="#ffedd5" />
          </>
        )}

        {character === "panda" && (
          <>
            <circle cx="24" cy="24" r="10.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="24" cy="24" r="5" fill="#475569" opacity="0.55" />
            <circle cx="76" cy="24" r="10.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="76" cy="24" r="5" fill="#475569" opacity="0.55" />
          </>
        )}

        {character === "owl" && (
          <>
            <path d="M24 28 L20 14 L34 22 Z" fill={accent} stroke="#0f172a" strokeWidth="1.2" strokeOpacity="0.28" strokeLinejoin="round" />
            <path d="M76 28 L80 14 L66 22 Z" fill={accent} stroke="#0f172a" strokeWidth="1.2" strokeOpacity="0.28" strokeLinejoin="round" />
            <path d="M12 41 Q10 47 19 52" fill="none" stroke={tone.stroke} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M88 41 Q90 47 81 52" fill="none" stroke={tone.stroke} strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}

        {/* Main Rounded Head */}
        <rect
          x="19"
          y="22"
          width="62"
          height="46"
          rx="23"
          fill={`url(#${idFace})`}
          stroke={tone.stroke}
          strokeWidth="2"
        />

        {/* Panda eye patches */}
        {character === "panda" && (
          <>
            <ellipse cx="36.5" cy="45" rx="10" ry="8.5" fill="#1e293b" transform="rotate(-12 36.5 45)" />
            <ellipse cx="63.5" cy="45" rx="10" ry="8.5" fill="#1e293b" transform="rotate(12 63.5 45)" />
          </>
        )}

        {/* Owl big warm spectacle rings */}
        {character === "owl" && (
          <>
            <circle cx="37" cy="45" r="10.5" fill="#fffdf9" stroke={accent} strokeWidth="2.2" />
            <circle cx="63" cy="45" r="10.5" fill="#fffdf9" stroke={accent} strokeWidth="2.2" />
            <line x1="47.5" y1="45" x2="52.5" y2="45" stroke={accent} strokeWidth="2.2" />
          </>
        )}

        {/* Soft forehead highlight */}
        <ellipse cx="36" cy="30" rx="10" ry="3.2" fill="#ffffff" opacity="0.65" transform="rotate(-10 36 30)" />

        {/* Rosy blush cheeks */}
        <ellipse cx="29.5" cy="52.5" rx="5.5" ry="3.2" fill={tone.cheek} opacity={isHappy || isTalking ? 0.8 : 0.45} />
        <ellipse cx="70.5" cy="52.5" rx="5.5" ry="3.2" fill={tone.cheek} opacity={isHappy || isTalking ? 0.8 : 0.45} />

        {/* Cat whiskers */}
        {character === "cat" && (
          <g stroke={tone.stroke} strokeWidth="1.2" strokeLinecap="round" opacity="0.55">
            <line x1="14" y1="49" x2="23" y2="50" />
            <line x1="14" y1="54" x2="23" y2="53" />
            <line x1="86" y1="49" x2="77" y2="50" />
            <line x1="86" y1="54" x2="77" y2="53" />
          </g>
        )}

        {/* Expressive eyebrows */}
        {!isSleepy && character !== "owl" && (
          <>
            <path
              d={isSurprised ? "M31 33 Q36 29 41 33" : isThinking ? "M31 36 Q36 32 41 35" : "M32 36 Q36.5 33.5 41 36"}
              fill="none"
              stroke={bodyTone === "obsidian" ? "#e2e8f0" : "#5c4632"}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d={isSurprised ? "M59 33 Q64 29 69 33" : isThinking ? "M59 34 Q64 31 69 35" : "M59 36 Q63.5 33.5 68 36"}
              fill="none"
              stroke={bodyTone === "obsidian" ? "#e2e8f0" : "#5c4632"}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Living Sparkling Eyes */}
        <g transform={`translate(${px}, ${py})`}>
          {isHappy ? (
            <>
              <path d="M31 46 Q37 38 43 46" fill="none" stroke={character === "panda" ? "#fff" : tone.eye} strokeWidth="3" strokeLinecap="round" />
              <path d="M57 46 Q63 38 69 46" fill="none" stroke={character === "panda" ? "#fff" : tone.eye} strokeWidth="3" strokeLinecap="round" />
            </>
          ) : isSleepy ? (
            <>
              <path d="M32 46 Q37 50 42 46" fill="none" stroke={character === "panda" ? "#e2e8f0" : tone.stroke} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M58 46 Q63 50 68 46" fill="none" stroke={character === "panda" ? "#e2e8f0" : tone.stroke} strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : blinking ? (
            <>
              <path d="M32 45 H42" stroke={character === "panda" ? "#fff" : tone.eye} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M58 45 H68" stroke={character === "panda" ? "#fff" : tone.eye} strokeWidth="2.8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="37" cy="45" r={isSurprised ? 6.6 : 5.6} fill={character === "panda" ? "#020617" : tone.eye} />
              <circle cx="35" cy="42.6" r="2.2" fill="#ffffff" />
              <circle cx="39.4" cy="47.2" r="1" fill="#ffffff" />

              <circle cx="63" cy="45" r={isSurprised ? 6.6 : 5.6} fill={character === "panda" ? "#020617" : tone.eye} />
              <circle cx="61" cy="42.6" r="2.2" fill="#ffffff" />
              <circle cx="65.4" cy="47.2" r="1" fill="#ffffff" />
            </>
          )}
        </g>

        {/* Owl beak / Fox nose / Cute mouths */}
        {character === "owl" && (
          <path d="M46 51 L54 51 L50 57 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" strokeLinejoin="round" />
        )}
        {character === "fox" && (
          <circle cx="50" cy="51.5" r="2.1" fill="#2b1e16" />
        )}
        {character !== "owl" && (
          isTalking ? (
            <motion.ellipse
              cx="50"
              cy="56"
              rx="4.4"
              fill="#d9534f"
              stroke={tone.mouth}
              strokeWidth="1.3"
              animate={{ ry: [2, 4.6, 2] }}
              transition={{ duration: 0.28, repeat: Infinity }}
            />
          ) : isSurprised ? (
            <circle cx="50" cy="56.5" r="3.2" fill="#d9534f" stroke={tone.mouth} strokeWidth="1.3" />
          ) : isHappy ? (
            <path d="M43.5 54 Q50 61 56.5 54 Z" fill="#e05a5a" stroke={tone.mouth} strokeWidth="1.4" strokeLinejoin="round" />
          ) : isThinking ? (
            <path d="M46 56 Q50 54 54 56" fill="none" stroke={tone.mouth} strokeWidth="2" strokeLinecap="round" />
          ) : isSleepy ? (
            <circle cx="50" cy="56" r="1.9" fill="#d97777" />
          ) : (
            <path
              d="M44.5 54.5 Q47.2 57.8 50 54.8 Q52.8 57.8 55.5 54.5"
              fill="none"
              stroke={tone.mouth}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )
        )}
      </svg>

      {/* Sleepy floating Z */}
      <AnimatePresence>
        {isSleepy && (
          <motion.span
            initial={{ opacity: 0, y: 0, x: 0 }}
            animate={{ opacity: [0, 1, 0], y: -18, x: 10 }}
            transition={{ duration: 2.2, repeat: Infinity }}
            className="absolute top-0 right-0 text-xs font-mono font-bold text-primary drop-shadow"
          >
            Z
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
