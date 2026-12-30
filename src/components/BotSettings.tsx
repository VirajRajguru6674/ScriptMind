import React, { useState } from "react";
import { RotateCcw, Pipette, Smile, Sparkles, Volume2 } from "lucide-react";
import {
  useBotConfig,
  BODY_TONES,
  type BotBodyTone,
  type BotChatStyle,
  type BotPosition,
  type BotSize,
} from "@/lib/botStore";
import {
  BOT_CHARACTERS,
  BotCharacterSvg,
  type BotMood,
} from "@/components/BotCharacters";
import { StretchTabs } from "@/components/ui/stretch-tabs";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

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

export const BotSettings: React.FC = () => {
  const { config, updateConfig, resetConfig } = useBotConfig();
  const { toast } = useToast();
  const [previewMood, setPreviewMood] = useState<BotMood>("happy");
  const [spin, setSpin] = useState(false);

  const handleSpinPreview = () => {
    setSpin(true);
    setPreviewMood("surprised");
    setTimeout(() => setSpin(false), 580);
    setTimeout(() => setPreviewMood("happy"), 540);
  };

  const scaleFactor = config.size === "sm" ? 0.85 : config.size === "lg" ? 1.15 : 1;

  return (
    <div className="space-y-5">
      {/* Top ON / OFF Master Toggle Card */}
      <div className="surface-card rounded-xl p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Smile className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">
              Show {config.name || "Pip"} Assistant
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {config.enabled
                ? "Active across your workspace, settings & admin pages."
                : "Hidden right now — toggle on anytime to bring your buddy back."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className={cn(
              "hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono uppercase font-semibold border",
              config.enabled
                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
                : "bg-muted border-border text-muted-foreground"
            )}
          >
            {config.enabled ? "ON" : "OFF"}
          </span>
          <Switch
            checked={config.enabled}
            onCheckedChange={(enabled) => {
              updateConfig({ enabled });
              toast({
                title: enabled ? `${config.name || "Pip"} is back!` : `${config.name || "Pip"} hidden`,
              });
            }}
          />
        </div>
      </div>

      {/* Live Interactive Character Preview Stage */}
      <div
        className={cn(
          "surface-card rounded-xl overflow-hidden transition-opacity",
          !config.enabled && "opacity-55"
        )}
      >
        <div className="px-4 py-2 border-b border-border bg-muted/35 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-foreground">
              Live Buddy Preview
            </span>
          </div>
          <div className="flex items-center gap-1.5">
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
              className="h-6 px-2 text-[10px] text-muted-foreground gap-1"
              onClick={() => {
                resetConfig();
                toast({ title: "Reset bot to default" });
              }}
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </Button>
          </div>
        </div>

        <div className="relative h-44 bg-background flex items-center justify-center gap-8 px-6 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-grid-paper opacity-35"
          />

          <button
            type="button"
            onClick={handleSpinPreview}
            title="Click to spin!"
            className="relative z-10 cursor-pointer focus:outline-none transition-transform"
            style={{ transform: `scale(${scaleFactor})` }}
          >
            <BotCharacterSvg
              character={config.character}
              bodyTone={config.bodyTone}
              accentHex={config.accentHex}
              mood={previewMood}
              eyeOffset={{ x: 0, y: 0 }}
              blinking={false}
              spinning={spin}
              uid="settings-stage"
            />
          </button>

          {/* Mini live preview of selected Chat Card UI Style */}
          <div
            className={cn(
              "relative z-10 hidden sm:flex flex-col gap-1.5 p-3.5 max-w-[230px] border text-foreground transition-all",
              config.chatStyle === "glass"
                ? "rounded-2xl bg-card/65 backdrop-blur-xl border-white/25"
                : config.chatStyle === "sharp"
                  ? "rounded-none bg-card border-border"
                  : config.chatStyle === "brutalist"
                    ? "rounded-xl bg-card border-2 border-foreground shadow-[4px_4px_0_0_hsl(var(--foreground))]"
                    : "rounded-2xl bg-card border-border shadow-md"
            )}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-muted-foreground">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: config.accentHex || "hsl(var(--primary))" }}
              />
              {config.name || "Pip"} · {config.chatStyle}
            </div>
            <p className="text-xs leading-snug">
              Hey! Click my tummy or double-click me to spin!
            </p>
          </div>
        </div>
      </div>

      {/* Character Picker (5 Live Rendered SVG Companions) */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
          Choose Character
        </Label>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {BOT_CHARACTERS.map((char) => {
            const active = config.character === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => updateConfig({ character: char.id })}
                className={cn(
                  "rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition-all cursor-pointer",
                  active
                    ? "border-primary bg-primary/[0.06] ring-1 ring-primary/25"
                    : "border-border bg-background hover:border-primary/40"
                )}
              >
                <div className="h-[68px] w-[60px] flex items-center justify-center scale-[0.72]">
                  <BotCharacterSvg
                    character={char.id}
                    bodyTone={config.bodyTone}
                    accentHex={config.accentHex}
                    mood={active ? "happy" : "idle"}
                    eyeOffset={{ x: 0, y: 0 }}
                    blinking={false}
                    spinning={false}
                    uid={`pick-${char.id}`}
                  />
                </div>
                <p className={cn("text-xs font-semibold leading-none", active ? "text-primary" : "text-foreground")}>
                  {char.label}
                </p>
                <p className="text-[10px] text-muted-foreground leading-none">{char.vibe}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Colors & Appearance Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Body Color Tone */}
        <div className="surface-card rounded-xl p-5 space-y-3">
          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Body Color
          </Label>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(BODY_TONES) as BotBodyTone[]).map((toneId) => {
              const t = BODY_TONES[toneId];
              const active = config.bodyTone === toneId;
              return (
                <button
                  key={toneId}
                  type="button"
                  onClick={() => updateConfig({ bodyTone: toneId })}
                  className={cn(
                    "flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer",
                    active
                      ? "border-primary bg-primary/[0.06] text-foreground font-semibold"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                    style={{ background: `linear-gradient(135deg, ${t.top}, ${t.bot})` }}
                  />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scarf / Accent Color */}
        <div className="surface-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Scarf &amp; Accent Color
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
            <label
              title="Custom hex color"
              className="w-7 h-7 rounded-full border border-dashed border-muted-foreground/60 flex items-center justify-center cursor-pointer hover:border-primary text-muted-foreground hover:text-primary"
            >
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

      {/* Chat UI Style, Name, Size, Corner, Voice */}
      <div className="surface-card rounded-xl p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <Label htmlFor="bot-custom-name" className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Buddy Name
            </Label>
            <Input
              id="bot-custom-name"
              value={config.name}
              onChange={(e) => updateConfig({ name: e.target.value })}
              placeholder="Pip"
              maxLength={16}
              className="h-9 text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Chat Bubble UI Style
            </Label>
            <StretchTabs<BotChatStyle>
              fullWidth
              size="sm"
              value={config.chatStyle}
              onValueChange={(chatStyle) => updateConfig({ chatStyle })}
              items={[
                { id: "rounded", label: "Rounded" },
                { id: "glass", label: "Glass" },
                { id: "sharp", label: "Sharp" },
                { id: "brutalist", label: "Brutalist" },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-border items-center">
          <div className="space-y-2">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Size
            </Label>
            <StretchTabs<BotSize>
              fullWidth
              size="sm"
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
              size="sm"
              value={config.position}
              onValueChange={(position) => updateConfig({ position })}
              items={[
                { id: "bottom-left", label: "Left" },
                { id: "bottom-right", label: "Right" },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/30 border border-border">
            <div className="flex items-center gap-2 min-w-0">
              <Volume2 className="w-4 h-4 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground leading-none">Voice on by default</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 truncate">Speaks replies aloud</p>
              </div>
            </div>
            <Switch
              checked={config.voiceDefault}
              onCheckedChange={(voiceDefault) => updateConfig({ voiceDefault })}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
