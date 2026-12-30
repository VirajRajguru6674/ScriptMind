import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  RotateCcw,
  Pipette,
  Smile,
  Sparkles,
  Volume2,
  Upload,
  Wand2,
  Trash2,
  Palette,
  MessageSquare,
  Move,
  UserCheck,
  Power,
  SlidersHorizontal,
  ArrowUpRight,
} from "lucide-react";
import {
  useBotConfig,
  BODY_TONES,
  BOT_MOTIONS,
  type BotBodyTone,
  type BotChatStyle,
  type BotPosition,
  type BotSize,
  type BotAvatarTraits,
  type BotHairStyle,
  type BotGlasses,
  type BotFacialHair,
  type BotMotionId,
} from "@/lib/botStore";
import {
  BOT_CHARACTERS,
  BotCharacterSvg,
  type BotMood,
} from "@/components/BotCharacters";
import { StretchTabs, StretchTabPanel } from "@/components/ui/stretch-tabs";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type BotStudioTab = "character" | "avatar" | "colors" | "chat" | "placement" | "voice";

const BOT_STUDIO_TABS: { id: BotStudioTab; label: string; icon: typeof Smile }[] = [
  { id: "character", label: "Character", icon: Smile },
  { id: "avatar", label: "Photo Avatar", icon: UserCheck },
  { id: "colors", label: "Colors", icon: Palette },
  { id: "chat", label: "Chat UI", icon: MessageSquare },
  { id: "placement", label: "Position", icon: Move },
  { id: "voice", label: "Name & Voice", icon: Volume2 },
];

const QUICK_SCARF_COLORS = [
  "",
  "#DC2626",
  "#EA580C",
  "#D97706",
  "#16A34A",
  "#0D9488",
  "#2563EB",
  "#7C3AED",
  "#EC4899",
];

const SKIN_PRESETS = ["#FBE3D3", "#F1C6A7", "#D8A17B", "#B87A52", "#8C5435", "#5B3623"];
const HAIR_PRESETS = ["#1B1716", "#3D261C", "#7A482A", "#D49B4B", "#A8382B", "#CBD5E1"];

function avgRegionColor(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ignoreBrightBg = false
): { hex: string; lum: number } {
  const data = ctx.getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
  let rSum = 0, gSum = 0, bSum = 0, count = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 180) continue;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    if (ignoreBrightBg && lum > 220 && max - min < 22) continue;
    rSum += r; gSum += g; bSum += b; count++;
  }
  if (count === 0) return { hex: "#D8A17B", lum: 165 };
  const r = Math.round(rSum / count);
  const g = Math.round(gSum / count);
  const b = Math.round(bSum / count);
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
  return { hex, lum: (r + g + b) / 3 };
}

/** Compress uploaded portrait & analyze 3 facial/clothing regions */
function processBotPhoto(file: File): Promise<{
  dataUrl: string;
  accentHex: string;
  traits: Partial<BotAvatarTraits>;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format."));
      img.onload = () => {
        const MAX = 512;
        let { width, height } = img;
        if (width > MAX || height > MAX) {
          const r = Math.min(MAX / width, MAX / height);
          width = Math.round(width * r);
          height = Math.round(height * r);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve({ dataUrl: String(reader.result), accentHex: "", traits: {} });
        ctx.drawImage(img, 0, 0, width, height);

        let bestHex = "";
        let bestScore = -1;
        let traits: Partial<BotAvatarTraits> = {};

        try {
          const s = 32;
          const sample = document.createElement("canvas");
          sample.width = s;
          sample.height = s;
          const sctx = sample.getContext("2d");
          if (sctx) {
            sctx.drawImage(img, 0, 0, s, s);
            const data = sctx.getImageData(0, 0, s, s).data;
            for (let i = 0; i < data.length; i += 4) {
              const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
              if (a < 180) continue;
              const max = Math.max(r, g, b), min = Math.min(r, g, b);
              const sat = max === 0 ? 0 : (max - min) / max;
              const lum = (r + g + b) / 3;
              if (lum < 35 || lum > 225) continue;
              const score = sat * 2 + (1 - Math.abs(lum - 130) / 130);
              if (score > bestScore) {
                bestScore = score;
                bestHex = `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
              }
            }

            const skinSample = avgRegionColor(sctx, 11, 10, 21, 19, true);
            const topHair = avgRegionColor(sctx, 9, 2, 23, 8, true);
            const leftSide = avgRegionColor(sctx, 5, 16, 10, 24, true);
            const rightSide = avgRegionColor(sctx, 22, 16, 27, 24, true);
            const clothesSample = avgRegionColor(sctx, 6, 22, 26, 31, true);
            const sideDark = (leftSide.lum + rightSide.lum) / 2 < 115;

            traits = {
              skinHex: skinSample.hex,
              hairColorHex: topHair.lum < 175 ? topHair.hex : "#231B17",
              outfitHex: bestHex || clothesSample.hex,
              hairStyle: sideDark ? "long" : "short",
            };
          }
        } catch {
          // ignore
        }

        const out = canvas.toDataURL("image/webp", 0.88);
        resolve({
          dataUrl: out.startsWith("data:image/webp") ? out : canvas.toDataURL("image/jpeg", 0.88),
          accentHex: bestHex,
          traits,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const BotSettings: React.FC = () => {
  const { config, updateConfig, resetConfig } = useBotConfig();
  const { toast } = useToast();

  const [tab, setTab] = useState<BotStudioTab>("character");
  const [tabDir, setTabDir] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewMood, setPreviewMood] = useState<BotMood>("happy");
  const [spin, setSpin] = useState(false);
  const [motionIdx, setMotionIdx] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const selectedMotions = config.motions || [];
  useEffect(() => {
    setMotionIdx(0);
    if (selectedMotions.length <= 1) return;
    const t = window.setInterval(() => {
      setMotionIdx((i) => (i + 1) % selectedMotions.length);
    }, 2200);
    return () => window.clearInterval(t);
  }, [selectedMotions.length, selectedMotions.join(",")]);

  const activeMotion: BotMotionId | null =
    config.enabled && selectedMotions.length > 0
      ? selectedMotions[motionIdx % selectedMotions.length]
      : null;

  const toggleMotion = (id: BotMotionId) => {
    const exists = selectedMotions.includes(id);
    const next = exists
      ? selectedMotions.filter((m) => m !== id)
      : [...selectedMotions, id];
    updateConfig({ motions: next });
  };

  const changeTab = (next: BotStudioTab) => {
    const prevIdx = BOT_STUDIO_TABS.findIndex((t) => t.id === tab);
    const nextIdx = BOT_STUDIO_TABS.findIndex((t) => t.id === next);
    setTabDir(nextIdx >= prevIdx ? 1 : -1);
    setTab(next);
  };

  const openModule = (next: BotStudioTab) => {
    changeTab(next);
    setModalOpen(true);
  };

  const handleSpinPreview = () => {
    setSpin(true);
    setPreviewMood("surprised");
    setTimeout(() => setSpin(false), 580);
    setTimeout(() => setPreviewMood("happy"), 540);
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith("image/")) {
      toast({ variant: "destructive", title: "Images only", description: "Upload a PNG, JPG, or WebP photo." });
      return;
    }
    try {
      const { dataUrl, accentHex, traits } = await processBotPhoto(file);
      updateConfig({
        character: "custom",
        customImage: dataUrl,
        extractedAccent: accentHex,
        ...(accentHex ? { accentHex } : {}),
        avatarTraits: { ...config.avatarTraits, ...traits },
      });
      toast({
        title: "Look-alike bot generated!",
        description: "Matched skin tone, hair, and clothes color from your photo.",
      });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Upload failed", description: err?.message || "Could not load photo." });
    }
  };

  const scaleFactor = config.size === "sm" ? 0.85 : config.size === "lg" ? 1.15 : 1;
  const activeCharMeta = BOT_CHARACTERS.find((c) => c.id === config.character) || BOT_CHARACTERS[0];
  const activeBodyTone = BODY_TONES[config.bodyTone] || BODY_TONES.cream;
  const activeAccent = config.accentHex || "hsl(var(--primary))";

  return (
    <div className="space-y-5">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handlePhotoUpload(e.target.files);
          e.target.value = "";
        }}
      />

      {/* SINGLE FOCUSED LIVE STAGE CARD (Larger, Stylish Studio Stage + Tactile ON/OFF + Animated Edit Button) */}
      <div className="relative surface-card rounded-3xl overflow-hidden border border-border/90 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.45)]">
        {/* Top Control Bar */}
        <div className="px-5 py-3.5 border-b border-border/80 bg-muted/25 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3">
          {/* Stylish Tactile ON / OFF Power Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={config.enabled}
            onClick={() => {
              const next = !config.enabled;
              updateConfig({ enabled: next });
              toast({
                title: next ? `${config.name || "Pip"} is active` : `${config.name || "Pip"} paused`,
              });
            }}
            className={cn(
              "group relative inline-flex items-center gap-3 pl-2 pr-4 py-1.5 rounded-full border text-xs font-semibold transition-all duration-300 cursor-pointer select-none",
              config.enabled
                ? "bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)]"
                : "bg-muted/70 border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <div
              className={cn(
                "relative w-11 h-6 rounded-full p-0.5 transition-colors duration-300 flex items-center",
                config.enabled ? "bg-emerald-500" : "bg-muted-foreground/30"
              )}
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 520, damping: 32 }}
                className={cn(
                  "w-5 h-5 rounded-full bg-white shadow-sm flex items-center justify-center",
                  config.enabled ? "ml-auto text-emerald-600" : "ml-0 text-muted-foreground"
                )}
              >
                <Power className="w-2.5 h-2.5" />
              </motion.span>
            </div>
            <div className="flex items-center gap-2">
              <span className="tracking-tight">{config.name || "Pip"}</span>
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider",
                  config.enabled
                    ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                    : "bg-background/80 text-muted-foreground"
                )}
              >
                {config.enabled ? "ON" : "OFF"}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <StretchTabs<BotMood>
              size="xs"
              value={previewMood}
              onValueChange={setPreviewMood}
              items={[
                { id: "idle", label: "Idle" },
                { id: "happy", label: "Happy" },
                { id: "talking", label: "Talk" },
                { id: "thinking", label: "Think" },
                { id: "sleepy", label: "Sleep" },
              ]}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2.5 text-[11px] text-muted-foreground gap-1 rounded-lg hover:bg-background/70"
              title="Reset bot to default"
              onClick={() => {
                resetConfig();
                toast({ title: "Reset bot to default" });
              }}
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
            <motion.button
              type="button"
              whileHover={{ y: -1, scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 450, damping: 24 }}
              onClick={() => openModule("character")}
              className="group relative inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-[0_6px_18px_-6px_hsl(var(--primary)/0.7)] hover:brightness-110 transition-all cursor-pointer overflow-hidden"
            >
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700"
                style={{
                  background:
                    "linear-gradient(105deg, transparent 25%, rgba(255,255,255,0.3) 50%, transparent 75%)",
                }}
              />
              <SlidersHorizontal className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-12" />
              <span>Edit Bot</span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </motion.button>
          </div>
        </div>

        {/* Centerpiece Live Studio Stage (Bigger & Architectural) */}
        <div className="relative min-h-[380px] sm:min-h-[410px] bg-background flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-14 px-7 py-10 sm:px-12 sm:py-12 overflow-hidden">
          {/* Fine Drafting Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-grid-paper opacity-50 dark:opacity-30"
          />

          {/* Subtle Studio Vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, transparent 45%, hsl(var(--background) / 0.72) 100%)",
            }}
          />

          {/* Architectural Corner Brackets */}
          <div aria-hidden="true" className="pointer-events-none absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-primary/30 rounded-tl-sm" />
          <div aria-hidden="true" className="pointer-events-none absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-primary/30 rounded-tr-sm" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-primary/30 rounded-bl-sm" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-primary/30 rounded-br-sm" />

          {/* Left Hero: Orbital Pedestal + Bigger Bot */}
          <div className="relative z-10 flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center w-64 h-64 sm:w-72 sm:h-72">
              {/* Accent Spotlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-full blur-3xl transition-all duration-500"
                style={{
                  background: `radial-gradient(circle, ${activeAccent}45 0%, transparent 70%)`,
                  opacity: config.enabled ? 0.95 : 0.15,
                }}
              />

              {/* Outer Dashed Orbital Ring */}
              <motion.div
                aria-hidden="true"
                animate={config.enabled ? { rotate: 360 } : { rotate: 0 }}
                transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
                className={cn(
                  "pointer-events-none absolute inset-0 rounded-full border border-dashed transition-opacity duration-500",
                  config.enabled ? "opacity-55" : "opacity-15"
                )}
                style={{ borderColor: activeAccent }}
              />

              {/* Inner Counter-Rotating Ring */}
              <motion.div
                aria-hidden="true"
                animate={config.enabled ? { rotate: -360 } : { rotate: 0 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className={cn(
                  "pointer-events-none absolute inset-5 rounded-full border transition-opacity duration-500",
                  config.enabled ? "opacity-25" : "opacity-10"
                )}
                style={{ borderColor: activeAccent }}
              />

              {/* Grounded Pedestal Pad */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-5 w-36 h-6 rounded-full blur-md transition-opacity duration-500"
                style={{
                  background: `radial-gradient(ellipse, ${activeAccent}55 0%, transparent 72%)`,
                  opacity: config.enabled ? 0.85 : 0.2,
                }}
              />

              {/* Interactive Bigger Bot */}
              <motion.button
                type="button"
                whileHover={config.enabled ? { scale: 1.05 } : undefined}
                whileTap={config.enabled ? { scale: 0.95 } : undefined}
                onClick={handleSpinPreview}
                title="Click to spin!"
                className={cn(
                  "relative z-10 cursor-pointer focus:outline-none transition-all duration-300",
                  !config.enabled && "opacity-35 grayscale"
                )}
                style={{ transform: `scale(${(scaleFactor * 1.55).toFixed(2)})` }}
              >
                <BotCharacterSvg
                  character={config.character}
                  bodyTone={config.bodyTone}
                  accentHex={config.accentHex}
                  mood={config.enabled ? previewMood : "sleepy"}
                  eyeOffset={{ x: 0, y: 0 }}
                  blinking={false}
                  spinning={spin}
                  activeMotion={activeMotion}
                  avatarTraits={config.avatarTraits}
                  uid="settings-stage"
                />
              </motion.button>
            </div>

            <span className="mt-1 text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground/75">
              {config.enabled
                ? activeMotion
                  ? `Now: ${activeMotion}${selectedMotions.length > 1 ? ` (${(motionIdx % selectedMotions.length) + 1}/${selectedMotions.length})` : ""}`
                  : "Click bot to spin"
                : "Companion paused"}
            </span>
          </div>

          {/* Right Hero: Stylish Live Chat Bubble + Quick Spec Strip */}
          <div className="relative z-10 flex flex-col gap-3 max-w-[330px] w-full">
            <div
              className={cn(
                "relative flex flex-col gap-2.5 p-5 border text-foreground transition-all duration-300",
                !config.enabled && "opacity-45",
                config.chatStyle === "glass"
                  ? "rounded-2xl bg-card/70 backdrop-blur-xl border-white/25 shadow-lg"
                  : config.chatStyle === "sharp"
                    ? "rounded-none bg-card border-border shadow-md"
                    : config.chatStyle === "brutalist"
                      ? "rounded-xl bg-card border-2 border-foreground shadow-[5px_5px_0_0_hsl(var(--foreground))]"
                      : "rounded-2xl bg-card border-border shadow-[0_14px_34px_-16px_rgba(0,0,0,0.45)]"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono uppercase text-muted-foreground">
                <span className="inline-flex items-center gap-2 text-foreground font-semibold">
                  <span
                    className="w-2.5 h-2.5 rounded-full ring-2 ring-background"
                    style={{ backgroundColor: activeAccent }}
                  />
                  {config.name || "Pip"} · {activeCharMeta.label}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-muted/60 text-[9.5px]">
                  {config.chatStyle}
                </span>
              </div>

              <p className="text-[13px] leading-relaxed text-foreground/90">
                {config.enabled
                  ? previewMood === "thinking"
                    ? "Hmm, connecting concepts across your video chapters..."
                    : previewMood === "talking"
                      ? "I can summarize lectures, quiz you, or explain tricky timestamps!"
                      : "Hey! Click me to spin, or hit Edit Bot below to customize my look, photo avatar & chat style."
                  : "Assistant is paused right now. Flip the power switch above to wake me up!"}
              </p>

              {/* Animated Waveform / Status Bar */}
              <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[10px] font-mono text-muted-foreground">
                <span className="capitalize">Mood: {config.enabled ? previewMood : "sleepy"}</span>
                <div className="flex items-center gap-1 h-3">
                  {[0, 1, 2, 3].map((bar) => (
                    <motion.span
                      key={bar}
                      animate={
                        config.enabled && (previewMood === "talking" || previewMood === "happy")
                          ? { height: ["3px", "11px", "4px"] }
                          : { height: "3px" }
                      }
                      transition={{
                        duration: 0.7,
                        repeat: Infinity,
                        delay: bar * 0.12,
                        ease: "easeInOut",
                      }}
                      className="w-1 rounded-full"
                      style={{ backgroundColor: activeAccent }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Compact Studio Spec Strip */}
            <div className="grid grid-cols-3 gap-2 text-[10.5px] font-mono">
              <div className="rounded-xl border border-border/80 bg-card/70 px-3 py-2">
                <div className="text-[9px] uppercase text-muted-foreground">Look</div>
                <div className="text-foreground font-semibold truncate">{activeCharMeta.label}</div>
              </div>
              <div className="rounded-xl border border-border/80 bg-card/70 px-3 py-2">
                <div className="text-[9px] uppercase text-muted-foreground">Accent</div>
                <div className="flex items-center gap-1.5 text-foreground font-semibold truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                    style={{ backgroundColor: activeAccent }}
                  />
                  <span className="truncate">{config.accentHex || "Theme"}</span>
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-card/70 px-3 py-2">
                <div className="text-[9px] uppercase text-muted-foreground">Dock</div>
                <div className="text-foreground font-semibold capitalize truncate">
                  {config.position === "bottom-left" ? "Left" : "Right"} · {config.size}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Movement Combination Multi-Select Strip */}
        <div className="px-5 py-3 border-t border-border/70 bg-muted/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground mr-1">
              Motion Combo
            </span>
            {BOT_MOTIONS.map((m) => {
              const selectedIdx = selectedMotions.indexOf(m.id);
              const isSelected = selectedIdx !== -1;
              const isPlaying = activeMotion === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMotion(m.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer select-none",
                    isSelected
                      ? "bg-primary/15 border-primary/50 text-foreground shadow-sm"
                      : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
                  )}
                >
                  {isSelected && (
                    <span
                      className={cn(
                        "w-4 h-4 rounded-full text-[9.5px] font-mono font-bold flex items-center justify-center transition-colors",
                        isPlaying
                          ? "bg-primary text-primary-foreground"
                          : "bg-primary/25 text-primary"
                      )}
                    >
                      {selectedIdx + 1}
                    </span>
                  )}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {selectedMotions.length > 0 && (
            <button
              type="button"
              onClick={() => updateConfig({ motions: [] })}
              className="text-[10.5px] font-mono text-muted-foreground hover:text-foreground underline underline-offset-2 cursor-pointer"
            >
              Clear ({selectedMotions.length})
            </button>
          )}
        </div>
      </div>

      {/* CLEAN STUDY BOT STUDIO MODAL (matches Appearance Studio Modal!) */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-3xl max-h-[88vh] p-0 overflow-hidden bg-card border-border flex flex-col">
          <div className="px-5 pt-4 pb-3 border-b border-border bg-muted/25 space-y-3 shrink-0">
            <div className="pr-8">
              <DialogTitle className="text-base font-bold text-foreground">
                Study Bot Studio
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Customize your companion character, photo avatar, colors, and chat UI — changes apply live.
              </DialogDescription>
            </div>

            <StretchTabs
              fullWidth
              size="sm"
              showAccentBar
              value={tab}
              onValueChange={changeTab}
              ariaLabel="Study bot studio sections"
              items={BOT_STUDIO_TABS.map((t) => ({
                id: t.id,
                label: t.label,
                icon: t.icon,
              }))}
            />
          </div>

          <div className="flex-1 overflow-y-auto thin-scrollbar p-5 sm:p-6 overflow-x-clip">
            <StretchTabPanel panelKey={tab} direction={tabDir}>
              {tab === "character" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Select Character
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileRef.current?.click()}
                      className="h-7 px-2.5 text-[11px] rounded-lg gap-1.5"
                    >
                      <Upload className="w-3 h-3 text-primary" />
                      Upload Photo
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {BOT_CHARACTERS.map((char) => {
                      const active = config.character === char.id;
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => {
                            if (char.id === "custom" && !config.customImage) {
                              changeTab("avatar");
                            } else {
                              updateConfig({ character: char.id });
                            }
                          }}
                          className={cn(
                            "rounded-2xl border p-3 flex flex-col items-center gap-2 transition-all cursor-pointer",
                            active
                              ? "border-primary bg-primary/[0.06] ring-1 ring-primary/25"
                              : "border-border bg-background hover:border-primary/40"
                          )}
                        >
                          <div className="h-[74px] w-[66px] flex items-center justify-center scale-[0.76]">
                            <BotCharacterSvg
                              character={char.id}
                              bodyTone={config.bodyTone}
                              accentHex={config.accentHex}
                              mood={active ? "happy" : "idle"}
                              eyeOffset={{ x: 0, y: 0 }}
                              blinking={false}
                              spinning={false}
                              avatarTraits={config.avatarTraits}
                              uid={`modal-${char.id}`}
                            />
                          </div>
                          <div className="text-center">
                            <p className={cn("text-xs font-semibold leading-none", active ? "text-primary" : "text-foreground")}>
                              {char.label}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1 leading-none">{char.vibe}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === "avatar" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {config.customImage ? (
                        <img
                          src={config.customImage}
                          alt="Reference"
                          className="w-11 h-11 rounded-xl object-cover border border-border shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl border border-dashed border-border flex items-center justify-center text-muted-foreground">
                          <Wand2 className="w-4 h-4" />
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-semibold text-foreground">Photo-to-Bot Match</p>
                        <p className="text-[11px] text-muted-foreground">
                          Upload a photo to match skin tone, hair, and outfit color automatically.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => fileRef.current?.click()}
                        className="h-8 px-3 text-xs gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {config.customImage ? "Change Photo" : "Upload Photo"}
                      </Button>
                      {config.customImage && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            updateConfig({
                              customImage: "",
                              character: "sprout",
                              extractedAccent: "",
                            })
                          }
                          className="h-8 px-2 text-xs text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-border">
                    <Label className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                      Hair Style
                    </Label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {(["short", "long", "bob", "curly", "bun", "ponytail"] as BotHairStyle[]).map((hs) => (
                        <button
                          key={hs}
                          type="button"
                          onClick={() =>
                            updateConfig({
                              character: "custom",
                              avatarTraits: { ...config.avatarTraits, hairStyle: hs },
                            })
                          }
                          className={cn(
                            "px-2.5 py-2 rounded-lg border text-xs font-medium capitalize cursor-pointer transition-colors",
                            config.avatarTraits.hairStyle === hs
                              ? "bg-primary/10 border-primary text-primary font-semibold"
                              : "bg-background border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {hs}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">Skin Tone</Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {SKIN_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              updateConfig({
                                character: "custom",
                                avatarTraits: { ...config.avatarTraits, skinHex: hex },
                              })
                            }
                            style={{ backgroundColor: hex }}
                            className={cn(
                              "w-6 h-6 rounded-full border-2 cursor-pointer",
                              config.avatarTraits.skinHex.toUpperCase() === hex ? "border-primary scale-110" : "border-black/15"
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">Hair Color</Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {HAIR_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              updateConfig({
                                character: "custom",
                                avatarTraits: { ...config.avatarTraits, hairColorHex: hex },
                              })
                            }
                            style={{ backgroundColor: hex }}
                            className={cn(
                              "w-6 h-6 rounded-full border-2 cursor-pointer",
                              config.avatarTraits.hairColorHex.toUpperCase() === hex ? "border-primary scale-110" : "border-black/15"
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">Glasses</Label>
                      <StretchTabs<BotGlasses>
                        fullWidth
                        size="sm"
                        value={config.avatarTraits.glasses}
                        onValueChange={(glasses) =>
                          updateConfig({
                            character: "custom",
                            avatarTraits: { ...config.avatarTraits, glasses },
                          })
                        }
                        items={[
                          { id: "none", label: "None" },
                          { id: "round", label: "Round" },
                          { id: "square", label: "Square" },
                        ]}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">Facial Hair</Label>
                      <StretchTabs<BotFacialHair>
                        fullWidth
                        size="sm"
                        value={config.avatarTraits.facialHair}
                        onValueChange={(facialHair) =>
                          updateConfig({
                            character: "custom",
                            avatarTraits: { ...config.avatarTraits, facialHair },
                          })
                        }
                        items={[
                          { id: "none", label: "None" },
                          { id: "stubble", label: "Stubble" },
                          { id: "beard", label: "Beard" },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              )}

              {tab === "colors" && (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Character Body Tone
                    </Label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                      {(Object.keys(BODY_TONES) as BotBodyTone[]).map((toneId) => {
                        const t = BODY_TONES[toneId];
                        const active = config.bodyTone === toneId;
                        return (
                          <button
                            key={toneId}
                            type="button"
                            onClick={() => updateConfig({ bodyTone: toneId })}
                            className={cn(
                              "flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer",
                              active
                                ? "border-primary bg-primary/[0.06] text-foreground font-semibold"
                                : "border-border bg-background text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <span
                              className="w-6 h-6 rounded-full border border-black/15"
                              style={{ background: `linear-gradient(135deg, ${t.top}, ${t.bot})` }}
                            />
                            <span className="truncate text-[11px]">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-border">
                    <div className="space-y-2.5">
                      <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                        Clothes Color (Photo Avatar)
                      </Label>
                      <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background">
                        <label
                          className="w-9 h-9 rounded-lg border border-border cursor-pointer overflow-hidden shrink-0"
                          style={{ backgroundColor: config.avatarTraits.outfitHex }}
                        >
                          <input
                            type="color"
                            value={config.avatarTraits.outfitHex}
                            onChange={(e) =>
                              updateConfig({
                                character: "custom",
                                avatarTraits: { ...config.avatarTraits, outfitHex: e.target.value.toUpperCase() },
                              })
                            }
                            className="opacity-0 w-full h-full cursor-pointer"
                          />
                        </label>
                        <div>
                          <p className="text-xs font-semibold text-foreground">Outfit &amp; Sleeves</p>
                          <p className="text-[10.5px] font-mono text-muted-foreground">
                            {config.avatarTraits.outfitHex}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                          Scarf &amp; Chat Accent
                        </Label>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {config.accentHex || "THEME"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {QUICK_SCARF_COLORS.map((hex) => {
                          const active = config.accentHex.toUpperCase() === hex.toUpperCase();
                          return (
                            <button
                              key={hex || "theme"}
                              type="button"
                              title={hex || "Follow app theme"}
                              onClick={() => updateConfig({ accentHex: hex })}
                              className={cn(
                                "w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer flex items-center justify-center text-[8px] font-mono font-bold",
                                active ? "border-foreground scale-110 ring-2 ring-primary/30" : "border-border"
                              )}
                              style={{ backgroundColor: hex || "hsl(var(--primary))" }}
                            >
                              {!hex && <span className="text-primary-foreground">T</span>}
                            </button>
                          );
                        })}
                        <label className="w-7 h-7 rounded-full border border-dashed border-muted-foreground/60 flex items-center justify-center cursor-pointer hover:border-primary text-muted-foreground hover:text-primary">
                          <Pipette className="w-3.5 h-3.5" />
                          <input
                            type="color"
                            value={config.accentHex || "#0D9488"}
                            onChange={(e) => updateConfig({ accentHex: e.target.value.toUpperCase() })}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === "chat" && (
                <div className="space-y-4">
                  <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                    Chat Window Style
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(["rounded", "glass", "sharp", "brutalist"] as BotChatStyle[]).map((styleId) => {
                      const active = config.chatStyle === styleId;
                      return (
                        <button
                          key={styleId}
                          type="button"
                          onClick={() => updateConfig({ chatStyle: styleId })}
                          className={cn(
                            "p-3.5 border text-left transition-all cursor-pointer flex flex-col gap-3",
                            styleId === "glass"
                              ? "rounded-2xl bg-card/65 backdrop-blur-md"
                              : styleId === "sharp"
                                ? "rounded-none bg-card"
                                : styleId === "brutalist"
                                  ? "rounded-xl bg-card border-2 border-foreground shadow-[3px_3px_0_0_hsl(var(--foreground))]"
                                  : "rounded-2xl bg-card",
                            active ? "border-primary ring-2 ring-primary/25" : "border-border hover:border-primary/40"
                          )}
                        >
                          <div className="space-y-1.5">
                            <span className="block h-1.5 w-8 rounded-full bg-primary/80" />
                            <span className="block h-1.5 w-full rounded-full bg-foreground/20" />
                          </div>
                          <span className={cn("text-xs font-semibold capitalize", active ? "text-primary" : "text-foreground")}>
                            {styleId}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === "placement" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Size
                    </Label>
                    <StretchTabs<BotSize>
                      fullWidth
                      size="md"
                      value={config.size}
                      onValueChange={(size) => updateConfig({ size })}
                      items={[
                        { id: "sm", label: "Small" },
                        { id: "md", label: "Normal" },
                        { id: "lg", label: "Large" },
                      ]}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Default Corner
                    </Label>
                    <StretchTabs<BotPosition>
                      fullWidth
                      size="md"
                      value={config.position}
                      onValueChange={(position) => updateConfig({ position })}
                      items={[
                        { id: "bottom-left", label: "Bottom Left" },
                        { id: "bottom-right", label: "Bottom Right" },
                      ]}
                    />
                  </div>
                </div>
              )}

              {tab === "voice" && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="bot-custom-name" className="text-xs font-semibold">
                      Buddy Name
                    </Label>
                    <Input
                      id="bot-custom-name"
                      value={config.name}
                      onChange={(e) => updateConfig({ name: e.target.value })}
                      placeholder="Pip"
                      maxLength={16}
                      className="h-10 text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-muted/30 border border-border">
                    <div className="flex items-center gap-3">
                      <Volume2 className="w-4 h-4 text-primary shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">Voice on by default</p>
                        <p className="text-[11px] text-muted-foreground">Speaks replies out loud using browser speech</p>
                      </div>
                    </div>
                    <Switch
                      checked={config.voiceDefault}
                      onCheckedChange={(voiceDefault) => updateConfig({ voiceDefault })}
                    />
                  </div>
                </div>
              )}
            </StretchTabPanel>
          </div>

          <div className="px-5 py-3 border-t border-border bg-muted/25 flex items-center justify-between gap-3 shrink-0">
            <span className="text-[11px] font-mono text-muted-foreground">
              Changes save automatically to your browser.
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              className="h-8 px-4 text-xs"
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
