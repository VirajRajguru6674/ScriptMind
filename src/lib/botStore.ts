import { useCallback, useEffect, useState } from "react";

export type BotCharacterId = "sprout" | "cat" | "fox" | "panda" | "owl" | "custom";
export type BotBodyTone = "cream" | "peach" | "mint" | "sky" | "lavender" | "obsidian";
export type BotChatStyle = "rounded" | "glass" | "sharp" | "brutalist";
export type BotPosition = "bottom-right" | "bottom-left";
export type BotSize = "sm" | "md" | "lg";
export type BotHairStyle = "short" | "long" | "bob" | "curly" | "bun" | "ponytail";
export type BotGlasses = "none" | "round" | "square";
export type BotFacialHair = "none" | "stubble" | "beard";
export type BotMotionId = "climb" | "jump" | "dance" | "walk" | "fall";

export const BOT_MOTIONS: { id: BotMotionId; label: string }[] = [
  { id: "climb", label: "Climb" },
  { id: "jump", label: "Jump" },
  { id: "dance", label: "Dance" },
  { id: "walk", label: "Walk" },
  { id: "fall", label: "Fall" },
];

export interface BotAvatarTraits {
  skinHex: string;
  hairColorHex: string;
  outfitHex: string;
  hairStyle: BotHairStyle;
  glasses: BotGlasses;
  facialHair: BotFacialHair;
}

export const DEFAULT_AVATAR_TRAITS: BotAvatarTraits = {
  skinHex: "#D8A17B",
  hairColorHex: "#231B17",
  outfitHex: "#9E2A6B",
  hairStyle: "long",
  glasses: "none",
  facialHair: "none",
};

export interface BotConfig {
  enabled: boolean;
  name: string;
  character: BotCharacterId;
  bodyTone: BotBodyTone;
  /** Empty string = follow active app theme primary color */
  accentHex: string;
  chatStyle: BotChatStyle;
  position: BotPosition;
  size: BotSize;
  voiceDefault: boolean;
  /** Reference uploaded photo data URL */
  customImage: string;
  extractedAccent: string;
  avatarTraits: BotAvatarTraits;
  /** Selected movement combination (cycles through in order when multiple are active) */
  motions: BotMotionId[];
}

export const BOT_CONFIG_KEY = "scriptmind-bot-config";
const BOT_EVENT = "scriptmind-bot-updated";

export const DEFAULT_BOT_CONFIG: BotConfig = {
  enabled: true,
  name: "Pip",
  character: "sprout",
  bodyTone: "cream",
  accentHex: "",
  chatStyle: "rounded",
  position: "bottom-right",
  size: "md",
  voiceDefault: false,
  customImage: "",
  extractedAccent: "",
  avatarTraits: DEFAULT_AVATAR_TRAITS,
  motions: [],
};

export const BODY_TONES: Record<
  BotBodyTone,
  { label: string; top: string; mid: string; bot: string; stroke: string; cheek: string; pocket: string; faceTop: string; faceBot: string; eye: string; mouth: string }
> = {
  cream: {
    label: "Cream",
    top: "#fff8ed",
    mid: "#f5e6cf",
    bot: "#e5cfa8",
    stroke: "#8a7256",
    cheek: "#ff9ebb",
    pocket: "#efe0c9",
    faceTop: "#fffdf9",
    faceBot: "#fcebd2",
    eye: "#2b1e16",
    mouth: "#3b281c",
  },
  peach: {
    label: "Peach",
    top: "#fff1ea",
    mid: "#ffd7c2",
    bot: "#f6b898",
    stroke: "#9a5b40",
    cheek: "#ff758f",
    pocket: "#f8cbb2",
    faceTop: "#fff8f4",
    faceBot: "#ffe3d3",
    eye: "#3a1f16",
    mouth: "#4c261b",
  },
  mint: {
    label: "Mint",
    top: "#f0fff8",
    mid: "#ccf3e0",
    bot: "#a1dec2",
    stroke: "#3c7a62",
    cheek: "#ff9ebb",
    pocket: "#bbead4",
    faceTop: "#f7fffb",
    faceBot: "#dcf7ea",
    eye: "#183329",
    mouth: "#1f4034",
  },
  sky: {
    label: "Sky",
    top: "#f0f9ff",
    mid: "#cce8fb",
    bot: "#9dd0f2",
    stroke: "#36688a",
    cheek: "#ffa3b8",
    pocket: "#bce0f7",
    faceTop: "#f8fcff",
    faceBot: "#dceffb",
    eye: "#142a3a",
    mouth: "#1b374c",
  },
  lavender: {
    label: "Lavender",
    top: "#f7f3ff",
    mid: "#e2d5fc",
    bot: "#c5b0f2",
    stroke: "#5c4a8a",
    cheek: "#ff9ec4",
    pocket: "#d4c3f7",
    faceTop: "#fbf9ff",
    faceBot: "#ebe2fd",
    eye: "#23193b",
    mouth: "#2e204f",
  },
  obsidian: {
    label: "Slate",
    top: "#475569",
    mid: "#334155",
    bot: "#1e293b",
    stroke: "#0f172a",
    cheek: "#fb7185",
    pocket: "#273449",
    faceTop: "#64748b",
    faceBot: "#334155",
    eye: "#020617",
    mouth: "#f8fafc",
  },
};

export function loadBotConfig(): BotConfig {
  try {
    const raw = localStorage.getItem(BOT_CONFIG_KEY);
    if (!raw) return DEFAULT_BOT_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_BOT_CONFIG,
      ...parsed,
      avatarTraits: { ...DEFAULT_AVATAR_TRAITS, ...(parsed.avatarTraits || {}) },
      motions: Array.isArray(parsed.motions) ? parsed.motions : [],
    };
  } catch {
    return DEFAULT_BOT_CONFIG;
  }
}

export function saveBotConfig(next: BotConfig): void {
  try {
    localStorage.setItem(BOT_CONFIG_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(BOT_EVENT));
  } catch {
    // ignore
  }
}

export function useBotConfig() {
  const [config, setConfig] = useState<BotConfig>(loadBotConfig);

  useEffect(() => {
    const onUpdate = () => setConfig(loadBotConfig());
    window.addEventListener(BOT_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(BOT_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  const updateConfig = useCallback((partial: Partial<BotConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      saveBotConfig(next);
      return next;
    });
  }, []);

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_BOT_CONFIG);
    saveBotConfig(DEFAULT_BOT_CONFIG);
  }, []);

  return { config, updateConfig, resetConfig };
}
