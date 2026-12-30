import React from "react";
import { motion, AnimatePresence, type Easing } from "framer-motion";
import {
  BODY_TONES,
  DEFAULT_AVATAR_TRAITS,
  type BotAvatarTraits,
  type BotBodyTone,
  type BotCharacterId,
  type BotMotionId,
} from "@/lib/botStore";

export type BotMood = "idle" | "happy" | "thinking" | "talking" | "surprised" | "sleepy";

export const BOT_CHARACTERS: { id: BotCharacterId; label: string; vibe: string }[] = [
  { id: "sprout", label: "Sprout", vibe: "Cozy headphones" },
  { id: "cat", label: "Mochi Cat", vibe: "Playful ears" },
  { id: "fox", label: "Kitsune", vibe: "Clever fox" },
  { id: "panda", label: "Boba Panda", vibe: "Chill scholar" },
  { id: "owl", label: "Astro Owl", vibe: "Night owl" },
  { id: "custom", label: "My Avatar", vibe: "Look-alike bot" },
];

function shadeHex(hex: string, pct: number): string {
  const c = (hex || "").replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(c)) return hex;
  const n = parseInt(c, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) + pct * 2.55);
  const g = clamp(((n >> 8) & 255) + pct * 2.55);
  const b = clamp((n & 255) + pct * 2.55);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

interface BotCharacterSvgProps {
  character: BotCharacterId;
  bodyTone: BotBodyTone;
  accentHex?: string;
  mood: BotMood;
  eyeOffset: { x: number; y: number };
  blinking: boolean;
  spinning: boolean;
  activeMotion?: BotMotionId | null;
  avatarTraits?: BotAvatarTraits;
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
  activeMotion = null,
  avatarTraits = DEFAULT_AVATAR_TRAITS,
  className,
  uid = "main",
}) => {
  const tone = BODY_TONES[bodyTone] || BODY_TONES.cream;
  const accent = accentHex && /^#[0-9a-fA-F]{6}$/.test(accentHex) ? accentHex : "hsl(var(--primary))";
  const isHappy = mood === "happy";
  const isTalking = mood === "talking";
  const isThinking = mood === "thinking";
  const isSleepy = mood === "sleepy";
  const isSurprised = mood === "surprised" || (!isSleepy && activeMotion === "fall");

  const px = eyeOffset.x * 0.7;
  const py = eyeOffset.y * 0.7;
  const idShell = `bc-shell-${uid}`;
  const idFace = `bc-face-${uid}`;
  const idBoot = `bc-boot-${uid}`;
  const idOutfit = `bc-outfit-${uid}`;

  const isCustomAvatar = character === "custom";
  const traits = avatarTraits || DEFAULT_AVATAR_TRAITS;
  const skinTop = shadeHex(traits.skinHex, 8);
  const skinBot = shadeHex(traits.skinHex, -8);
  const skinStroke = shadeHex(traits.skinHex, -30);
  const hairCol = traits.hairColorHex || "#231B17";
  const hairStroke = shadeHex(hairCol, -20);
  const outfitCol = traits.outfitHex || "#9E2A6B";
  const outfitTop = shadeHex(outfitCol, 10);
  const outfitBot = shadeHex(outfitCol, -14);
  const outfitStroke = shadeHex(outfitCol, -34);

  const currentMotion = isSleepy ? null : activeMotion;

  const wrapperAnimate = spinning
    ? { rotate: 360, y: 0, x: 0, scaleX: 1, scaleY: 1 }
    : currentMotion === "climb"
      ? { y: [2, -5, 2, -5, 2], x: 0, rotate: [-2.5, 2.5, -2.5], scaleX: 1, scaleY: 1 }
      : currentMotion === "jump"
        ? { y: [0, -24, 0], x: 0, rotate: [0, -4, 4, 0], scaleY: [0.91, 1.09, 0.94, 1], scaleX: [1.08, 0.93, 1.05, 1] }
        : currentMotion === "dance"
          ? { x: [-10, 10, -10], y: [0, -8, 0, -8, 0], rotate: [-11, 11, -11], scaleX: 1, scaleY: 1 }
          : currentMotion === "walk"
            ? {
                x: [-34, 34, 34, -34, -34],
                scaleX: [1, 1, -1, -1, 1],
                y: [0, -5, 0, -5, 0, -5, 0, -5, 0],
                rotate: [5, 3, 5, 3, 5],
              }
            : currentMotion === "fall"
              ? {
                  y: [0, -6, 22, 16, 22, 22, 0],
                  x: [0, 4, 14, 15, 16, 16, 0],
                  rotate: [0, 18, 84, 75, 88, 88, 0],
                  scaleY: [1, 1.04, 0.82, 0.98, 0.94, 0.94, 1],
                  scaleX: [1, 0.96, 1.16, 1.02, 1.06, 1.06, 1],
                }
              : {
                  rotate: 0,
                  x: 0,
                  scaleX: 1,
                  scaleY: 1,
                  y: isSurprised ? -9 : isHappy ? [0, -7, 0] : [0, -3, 0],
                };

  const wrapperTransition = spinning
    ? { duration: 0.58, ease: [0.22, 1, 0.36, 1] as const }
    : currentMotion === "climb"
      ? { duration: 0.95, repeat: Infinity, ease: "easeInOut" as const }
      : currentMotion === "jump"
        ? { duration: 0.72, repeat: Infinity, ease: "easeInOut" as const }
        : currentMotion === "dance"
          ? { duration: 0.95, repeat: Infinity, ease: "easeInOut" as const }
          : currentMotion === "walk"
            ? {
                duration: 2.6,
                repeat: Infinity,
                ease: "easeInOut" as const,
                x: { times: [0, 0.45, 0.5, 0.95, 1], duration: 2.6, repeat: Infinity, ease: "linear" as const },
                scaleX: { times: [0, 0.46, 0.49, 0.96, 1], duration: 2.6, repeat: Infinity, ease: "linear" as const },
                y: { duration: 2.6, repeat: Infinity, ease: "easeInOut" as const },
                rotate: { duration: 2.6, repeat: Infinity, ease: "easeInOut" as const },
              }
            : currentMotion === "fall"
              ? {
                  duration: 2.2,
                  repeat: Infinity,
                  times: [0, 0.16, 0.4, 0.5, 0.6, 0.82, 1],
                  ease: ["easeOut", "easeIn", "easeOut", "easeIn", "easeOut", "easeInOut"] as Easing[],
                }
              : isHappy
                ? { duration: 0.45, ease: "easeOut" as const }
                : { duration: 2.8, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <motion.div
      animate={wrapperAnimate}
      transition={wrapperTransition}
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
            <stop offset="0%" stopColor={isCustomAvatar ? skinTop : tone.faceTop} />
            <stop offset="100%" stopColor={isCustomAvatar ? skinBot : tone.faceBot} />
          </linearGradient>
          <linearGradient id={idBoot} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id={idOutfit} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={outfitTop} />
            <stop offset="100%" stopColor={outfitBot} />
          </linearGradient>
        </defs>

        {/* Ground contact shadow (widens on floor impact when falling) */}
        <motion.ellipse
          cx="50"
          cy="106"
          rx={currentMotion === "jump" ? 16 : currentMotion === "fall" ? 30 : 22}
          ry="4.5"
          fill="rgba(0,0,0,0.34)"
          opacity={currentMotion === "climb" ? 0.14 : 1}
        />

        {/* Floor Impact Dust Puff when Falling */}
        {currentMotion === "fall" && (
          <g aria-hidden="true">
            <motion.circle
              cx="26"
              cy="96"
              r="7"
              fill="#e2e8f0"
              opacity={0}
              animate={{
                cx: [34, 14, 6],
                cy: [98, 92, 86],
                r: [2, 8, 2],
                opacity: [0, 0, 0.72, 0.35, 0, 0],
              }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                times: [0, 0.38, 0.42, 0.52, 0.64, 1],
                ease: "easeOut",
              }}
            />
            <motion.circle
              cx="74"
              cy="96"
              r="7"
              fill="#e2e8f0"
              opacity={0}
              animate={{
                cx: [66, 86, 94],
                cy: [98, 90, 84],
                r: [2, 7.5, 2],
                opacity: [0, 0, 0.7, 0.3, 0, 0],
              }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                times: [0, 0.38, 0.42, 0.54, 0.66, 1],
                ease: "easeOut",
              }}
            />
            <motion.text
              x="50"
              y="8"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill={accent}
              opacity={0}
              animate={{
                y: [16, 4, -2],
                opacity: [0, 0, 0.95, 0.9, 0, 0],
              }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                times: [0, 0.38, 0.44, 0.68, 0.8, 1],
                ease: "easeOut",
              }}
            >
              BONK!
            </motion.text>
          </g>
        )}

        {/* Wooden Seedi / Ladder (drawn cleanly behind the character) */}
        {currentMotion === "climb" && (
          <g aria-hidden="true">
            <defs>
              <clipPath id={`ladder-clip-${uid}`}>
                <rect x="6" y="-26" width="88" height="148" rx="4" />
              </clipPath>
            </defs>
            <g clipPath={`url(#ladder-clip-${uid})`}>
              {/* Scrolling Horizontal Rungs (move downward as bot climbs UP) */}
              <motion.g
                animate={{ y: [0, 24] }}
                transition={{ duration: 0.95, repeat: Infinity, ease: "linear" }}
              >
                {[-36, -12, 12, 36, 60, 84, 108].map((ry) => (
                  <g key={ry}>
                    <rect
                      x="14"
                      y={ry}
                      width="72"
                      height="6"
                      rx="2"
                      fill="#b45309"
                      stroke="#78350f"
                      strokeWidth="1.2"
                    />
                    <line
                      x1="16"
                      y1={ry + 1.6}
                      x2="84"
                      y2={ry + 1.6}
                      stroke="#fcd34d"
                      strokeWidth="1.2"
                      opacity="0.55"
                    />
                  </g>
                ))}
              </motion.g>

              {/* Left Wooden Rail */}
              <rect x="10" y="-26" width="7.5" height="148" rx="3.5" fill="#92400e" stroke="#451a03" strokeWidth="1.2" />
              <line x1="12.2" y1="-24" x2="12.2" y2="120" stroke="#fbbf24" strokeWidth="1.2" opacity="0.45" />

              {/* Right Wooden Rail */}
              <rect x="82.5" y="-26" width="7.5" height="148" rx="3.5" fill="#92400e" stroke="#451a03" strokeWidth="1.2" />
              <line x1="84.7" y1="-24" x2="84.7" y2="120" stroke="#fbbf24" strokeWidth="1.2" opacity="0.45" />
            </g>
          </g>
        )}

        {/* Falling Rushing Wind Streaks (upward past body to sell terminal velocity) */}
        {currentMotion === "fall" && (
          <g aria-hidden="true">
            {[
              { x: 6, h: 28, d: 0.42, delay: 0, o: 0.7 },
              { x: 18, h: 20, d: 0.36, delay: 0.14, o: 0.45 },
              { x: 84, h: 32, d: 0.4, delay: 0.06, o: 0.7 },
              { x: 95, h: 22, d: 0.34, delay: 0.2, o: 0.5 },
              { x: 42, h: 16, d: 0.38, delay: 0.26, o: 0.35 },
              { x: 64, h: 18, d: 0.44, delay: 0.11, o: 0.35 },
            ].map((w, idx) => (
              <motion.line
                key={idx}
                x1={w.x}
                y1={0}
                x2={w.x}
                y2={w.h}
                stroke={idx % 2 === 0 ? accent : "#e2e8f0"}
                strokeWidth={idx % 2 === 0 ? "2.2" : "1.5"}
                strokeLinecap="round"
                animate={{ y: [118, -38], opacity: [0, w.o, w.o, 0] }}
                transition={{ duration: w.d, repeat: Infinity, delay: w.delay, ease: "linear" }}
              />
            ))}
            {/* Upward wind puff ring near feet */}
            <motion.ellipse
              cx="50"
              cy="98"
              rx="22"
              ry="4"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="1.4"
              animate={{ ry: [2, 6], rx: [18, 30], opacity: [0.55, 0], y: [4, -14] }}
              transition={{ duration: 0.48, repeat: Infinity, ease: "easeOut" }}
            />
          </g>
        )}

        {/* Back Hair Layer for Illustrated Persona Avatar */}
        {isCustomAvatar && traits.hairStyle === "long" && (
          <path
            d="M21 36 Q13 55 15 86 Q25 91 34 84 L66 84 Q75 91 85 86 Q87 55 79 36 Q74 16 50 16 Q26 16 21 36 Z"
            fill={hairCol}
            stroke={hairStroke}
            strokeWidth="1.6"
          />
        )}
        {isCustomAvatar && traits.hairStyle === "bob" && (
          <path
            d="M19 36 Q14 54 18 69 Q28 73 36 68 L64 68 Q72 73 82 69 Q86 54 81 36 Q74 16 50 16 Q26 16 19 36 Z"
            fill={hairCol}
            stroke={hairStroke}
            strokeWidth="1.6"
          />
        )}
        {isCustomAvatar && traits.hairStyle === "curly" && (
          <g fill={hairCol} stroke={hairStroke} strokeWidth="1.4">
            <circle cx="22" cy="36" r="10" />
            <circle cx="78" cy="36" r="10" />
            <circle cx="20" cy="52" r="9" />
            <circle cx="80" cy="52" r="9" />
            <circle cx="26" cy="24" r="9" />
            <circle cx="74" cy="24" r="9" />
            <circle cx="50" cy="19" r="12" />
          </g>
        )}
        {isCustomAvatar && traits.hairStyle === "bun" && (
          <circle cx="50" cy="13" r="11" fill={hairCol} stroke={hairStroke} strokeWidth="1.6" />
        )}
        {isCustomAvatar && traits.hairStyle === "ponytail" && (
          <motion.path
            style={{ transformOrigin: "74px 28px" }}
            animate={{ rotate: [0, 7, -4, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            d="M73 24 Q92 30 89 58 Q81 60 76 46 Z"
            fill={hairCol}
            stroke={hairStroke}
            strokeWidth="1.5"
          />
        )}

        {/* Sneakers / Feet (contralateral stepping on ladder rungs during climb) */}
        <motion.g
          style={{ transformOrigin: "40px 94px" }}
          animate={{
            rotate:
              currentMotion === "walk"
                ? [-24, 24, -24]
                : currentMotion === "climb"
                  ? [4, -12, 4]
                  : currentMotion === "dance"
                    ? [-14, 14, -14]
                    : currentMotion === "fall"
                      ? [-32, 24, -32]
                      : currentMotion === "jump"
                        ? [0, 18, 0]
                        : isHappy
                          ? [-8, 6, -8]
                          : 0,
            y:
              currentMotion === "climb"
                ? [3, -11, 3]
                : currentMotion === "fall"
                  ? [-2, 3, -2]
                  : 0,
          }}
          transition={{
            duration: currentMotion === "walk" ? 0.5 : currentMotion === "climb" ? 0.95 : currentMotion === "dance" ? 0.45 : currentMotion === "fall" ? 0.24 : currentMotion === "jump" ? 0.72 : 0.45,
            repeat: currentMotion || isHappy ? Infinity : 0,
            ease: "easeInOut",
          }}
        >
          <rect x="31" y="92" width="16" height="11" rx="5.5" fill={`url(#${idBoot})`} stroke="#0f172a" strokeWidth="1.6" />
          <path d="M33 99 H45" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </motion.g>
        <motion.g
          style={{ transformOrigin: "60px 94px" }}
          animate={{
            rotate:
              currentMotion === "walk"
                ? [24, -24, 24]
                : currentMotion === "climb"
                  ? [-12, 4, -12]
                  : currentMotion === "dance"
                    ? [14, -14, 14]
                    : currentMotion === "fall"
                      ? [26, -32, 26]
                      : currentMotion === "jump"
                        ? [0, -18, 0]
                        : isHappy
                          ? [8, -6, 8]
                          : 0,
            y:
              currentMotion === "climb"
                ? [-11, 3, -11]
                : currentMotion === "fall"
                  ? [3, -2, 3]
                  : 0,
          }}
          transition={{
            duration: currentMotion === "walk" ? 0.5 : currentMotion === "climb" ? 0.95 : currentMotion === "dance" ? 0.45 : currentMotion === "fall" ? 0.24 : currentMotion === "jump" ? 0.72 : 0.45,
            repeat: currentMotion || isHappy ? Infinity : 0,
            ease: "easeInOut",
          }}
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

        {/* Left connected arm (hidden during rope climb; drawn gripping rope in foreground) */}
        {currentMotion !== "climb" && (
          <motion.g
            style={{ transformOrigin: "28px 72px" }}
            animate={{
              rotate:
                currentMotion === "jump"
                  ? [18, 78, 18]
                  : currentMotion === "dance"
                    ? [16, 66, 16]
                    : currentMotion === "walk"
                      ? [-20, 22, -20]
                      : currentMotion === "fall"
                        ? [142, 168, 138, 166, 142]
                        : isSurprised
                          ? 58
                          : isHappy
                            ? [14, 30, 14]
                            : [8, 16, 8],
            }}
            transition={{
              duration: currentMotion === "walk" ? 0.55 : currentMotion === "dance" ? 0.48 : currentMotion === "jump" ? 0.72 : currentMotion === "fall" ? 0.34 : isHappy ? 0.55 : 2.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <rect
              x="16"
              y="68"
              width="14"
              height="22"
              rx="7"
              fill={isCustomAvatar ? `url(#${idOutfit})` : character === "panda" ? "#1e293b" : `url(#${idShell})`}
              stroke={isCustomAvatar ? outfitStroke : character === "panda" ? "#0f172a" : tone.stroke}
              strokeWidth="1.7"
            />
            <circle cx="23" cy="84" r="4" fill={isCustomAvatar ? skinBot : character === "panda" ? "#475569" : "#ffb4a2"} />
          </motion.g>
        )}

        {/* Right connected WAVING arm (hidden during rope climb; drawn gripping rope in foreground) */}
        {currentMotion !== "climb" && (
          <motion.g
            style={{ transformOrigin: "72px 72px" }}
            animate={{
              rotate:
                currentMotion === "jump"
                  ? [-18, -78, -18]
                  : currentMotion === "dance"
                    ? [-66, -16, -66]
                    : currentMotion === "walk"
                      ? [22, -20, 22]
                      : currentMotion === "fall"
                        ? [-142, -168, -138, -166, -142]
                        : isSurprised
                          ? -58
                          : isHappy || isTalking
                            ? [-18, -58, -24, -56, -18]
                            : [-10, -22, -10],
            }}
            transition={{
              duration: currentMotion === "walk" ? 0.55 : currentMotion === "dance" ? 0.48 : currentMotion === "jump" ? 0.72 : currentMotion === "fall" ? 0.34 : isHappy || isTalking ? 0.8 : 2.8,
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
              fill={isCustomAvatar ? `url(#${idOutfit})` : character === "panda" ? "#1e293b" : `url(#${idShell})`}
              stroke={isCustomAvatar ? outfitStroke : character === "panda" ? "#0f172a" : tone.stroke}
              strokeWidth="1.7"
            />
            <circle cx="77" cy="84" r="4" fill={isCustomAvatar ? skinBot : character === "panda" ? "#475569" : "#ffb4a2"} />
          </motion.g>
        )}

        {/* Cozy torso wearing matched clothes color when in My Avatar mode */}
        <rect
          x="26"
          y="63"
          width="48"
          height="33"
          rx="16"
          fill={isCustomAvatar ? `url(#${idOutfit})` : `url(#${idShell})`}
          stroke={isCustomAvatar ? outfitStroke : tone.stroke}
          strokeWidth="2"
        />

        {/* Collar/Scarf colored cleanly */}
        <path
          d="M27 66 Q50 75 73 66 L72 74 Q50 82 28 74 Z"
          fill={isCustomAvatar ? shadeHex(outfitCol, 22) : accent}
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
          fill={isCustomAvatar ? shadeHex(outfitCol, 22) : accent}
          stroke="#0f172a"
          strokeWidth="1.1"
          strokeOpacity="0.2"
          transform="rotate(8 61 78)"
        />
        <path
          d="M39 81 H54 A2 2 0 0 1 56 83 V88 A6 6 0 0 1 50 94 H43 A6 6 0 0 1 37 88 V83 A2 2 0 0 1 39 81 Z"
          fill={isCustomAvatar ? shadeHex(outfitCol, -10) : tone.pocket}
          stroke={isCustomAvatar ? outfitStroke : tone.stroke}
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

        {/* Cute human ears for Illustrated Persona Avatar */}
        {isCustomAvatar && (
          <>
            <circle cx="19.5" cy="46" r="4.5" fill={skinBot} stroke={skinStroke} strokeWidth="1.4" />
            <circle cx="80.5" cy="46" r="4.5" fill={skinBot} stroke={skinStroke} strokeWidth="1.4" />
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
          stroke={isCustomAvatar ? skinStroke : tone.stroke}
          strokeWidth="2"
        />

        {/* Soft forehead highlight */}
        <ellipse cx="36" cy="30" rx="10" ry="3.2" fill="#ffffff" opacity="0.45" transform="rotate(-10 36 30)" />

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

        {/* Facial Hair for Illustrated Persona Avatar */}
        {isCustomAvatar && traits.facialHair === "stubble" && (
          <path
            d="M27 52 Q50 69 73 52 Q70 67 50 68 Q30 67 27 52 Z"
            fill={hairCol}
            opacity="0.22"
          />
        )}
        {isCustomAvatar && traits.facialHair === "beard" && (
          <path
            d="M23 48 Q24 69 50 70 Q76 69 77 48 Q71 57 59 56 Q50 52 41 56 Q29 57 23 48 Z"
            fill={hairCol}
            opacity="0.88"
          />
        )}

        {/* Glasses Overlay */}
        {isCustomAvatar && traits.glasses === "round" && (
          <g fill="none" stroke="#1e293b" strokeWidth="2">
            <circle cx="37" cy="45" r="8.5" fill="rgba(255,255,255,0.1)" />
            <circle cx="63" cy="45" r="8.5" fill="rgba(255,255,255,0.1)" />
            <line x1="45.5" y1="45" x2="54.5" y2="45" />
          </g>
        )}
        {isCustomAvatar && traits.glasses === "square" && (
          <g fill="none" stroke="#1e293b" strokeWidth="2">
            <rect x="28" y="37" width="17" height="14" rx="3.5" fill="rgba(255,255,255,0.1)" />
            <rect x="55" y="37" width="17" height="14" rx="3.5" fill="rgba(255,255,255,0.1)" />
            <line x1="45" y1="43.5" x2="55" y2="43.5" />
          </g>
        )}

        {/* Front Hair Crown & Parted Bangs for Illustrated Persona Avatar */}
        {isCustomAvatar && (
          traits.hairStyle === "short" ? (
            <path
              d="M19 38 Q19 16 50 16 Q81 16 81 38 Q72 25 58 29 Q46 21 32 30 Q24 27 19 38 Z"
              fill={hairCol}
              stroke={hairStroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          ) : traits.hairStyle === "curly" ? (
            <g fill={hairCol}>
              <circle cx="32" cy="24" r="8.5" />
              <circle cx="45" cy="21" r="9.5" />
              <circle cx="58" cy="21" r="9.5" />
              <circle cx="69" cy="25" r="8" />
            </g>
          ) : (
            /* Natural parted bangs for long / bob / bun / ponytail */
            <path
              d="M19 42 Q18 17 50 17 Q82 17 81 42 Q75 26 52 27 Q31 28 19 42 Z"
              fill={hairCol}
              stroke={hairStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          )
        )}
        {/* Foreground Seedi / Ladder Gripping Arms & Hands (contralateral alternating!) */}
        {currentMotion === "climb" && (
          <g aria-hidden="true">
            {/* Left Arm + Hand gripping LEFT ladder rail (x=14) */}
            <motion.g
              animate={{ y: [-11, 10, -11] }}
              transition={{ duration: 0.95, repeat: Infinity, ease: "easeInOut" }}
            >
              <path
                d="M28 73 Q19 64 14 54"
                fill="none"
                stroke={isCustomAvatar ? outfitStroke : character === "panda" ? "#0f172a" : tone.stroke}
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M28 73 Q19 64 14 54"
                fill="none"
                stroke={isCustomAvatar ? outfitCol : character === "panda" ? "#1e293b" : tone.mid}
                strokeWidth="8.8"
                strokeLinecap="round"
              />
              {/* Rounded fist wrapped firmly around left rail */}
              <rect
                x="8.2"
                y="49"
                width="11.5"
                height="9.2"
                rx="4.6"
                fill={isCustomAvatar ? skinBot : character === "panda" ? "#475569" : "#ffb4a2"}
                stroke={isCustomAvatar ? skinStroke : "#7c2d12"}
                strokeWidth="1.4"
              />
              <line x1="10.5" y1="53.6" x2="17.5" y2="53.6" stroke={isCustomAvatar ? skinStroke : "#7c2d12"} strokeWidth="1" opacity="0.55" />
            </motion.g>

            {/* Right Arm + Hand gripping RIGHT ladder rail (x=86) - opposite phase! */}
            <motion.g
              animate={{ y: [10, -11, 10] }}
              transition={{ duration: 0.95, repeat: Infinity, ease: "easeInOut" }}
            >
              <path
                d="M72 73 Q81 64 86 54"
                fill="none"
                stroke={isCustomAvatar ? outfitStroke : character === "panda" ? "#0f172a" : tone.stroke}
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M72 73 Q81 64 86 54"
                fill="none"
                stroke={isCustomAvatar ? outfitCol : character === "panda" ? "#1e293b" : tone.mid}
                strokeWidth="8.8"
                strokeLinecap="round"
              />
              {/* Rounded fist wrapped firmly around right rail */}
              <rect
                x="80.3"
                y="49"
                width="11.5"
                height="9.2"
                rx="4.6"
                fill={isCustomAvatar ? skinBot : character === "panda" ? "#475569" : "#ffb4a2"}
                stroke={isCustomAvatar ? skinStroke : "#7c2d12"}
                strokeWidth="1.4"
              />
              <line x1="82.5" y1="53.6" x2="89.5" y2="53.6" stroke={isCustomAvatar ? skinStroke : "#7c2d12"} strokeWidth="1" opacity="0.55" />
            </motion.g>
          </g>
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
