import React, { useState } from "react";
import {
  Dices,
  RotateCcw,
  Copy,
  Check,
  Palette,
  Layers,
  Grid3X3,
  Type,
  SlidersHorizontal,
  BookmarkPlus,
  Trash2,
  Upload,
  Code2,
  Square,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  useTheme,
  type BgPattern,
  type SurfaceStyle,
  type FontStyle,
  type UiDensity,
  type CardStyle,
} from "@/context/ThemeContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const QUICK_COLORS = [
  "#DC2626", "#E11D48", "#EA580C", "#D97706",
  "#16A34A", "#0D9488", "#0284C7", "#2563EB",
  "#4F46E5", "#7C3AED", "#C026D3", "#EC4899",
];

const PATTERNS: { id: BgPattern; label: string; previewStyle: React.CSSProperties }[] = [
  { id: "none", label: "Clean", previewStyle: {} },
  {
    id: "dots",
    label: "Dots",
    previewStyle: {
      backgroundImage: "radial-gradient(hsl(var(--foreground) / 0.35) 1px, transparent 1px)",
      backgroundSize: "10px 10px",
    },
  },
  {
    id: "grid",
    label: "Grid",
    previewStyle: {
      backgroundImage:
        "linear-gradient(to right, hsl(var(--foreground) / 0.16) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--foreground) / 0.16) 1px, transparent 1px)",
      backgroundSize: "12px 12px",
    },
  },
  {
    id: "lines",
    label: "Hatch",
    previewStyle: {
      backgroundImage:
        "repeating-linear-gradient(-45deg, hsl(var(--foreground) / 0.14) 0px, hsl(var(--foreground) / 0.14) 1px, transparent 1px, transparent 8px)",
    },
  },
  {
    id: "cross",
    label: "Plus",
    previewStyle: {
      backgroundImage:
        "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'%3e%3cpath d='M7 4v6M4 7h6' stroke='%23888888' stroke-opacity='0.45' stroke-width='1' fill='none'/%3e%3c/svg%3e\")",
      backgroundSize: "14px 14px",
    },
  },
  {
    id: "glow",
    label: "Ambient",
    previewStyle: {
      background:
        "radial-gradient(circle at 25% 30%, hsl(var(--primary) / 0.35), transparent 65%), radial-gradient(circle at 80% 75%, hsl(var(--primary) / 0.25), transparent 65%)",
    },
  },
];

const SURFACES: { id: SurfaceStyle; label: string; desc: string }[] = [
  { id: "warm", label: "Warm", desc: "Paper feel" },
  { id: "neutral", label: "Neutral", desc: "Pure grey" },
  { id: "cool", label: "Cool", desc: "Blue slate" },
  { id: "obsidian", label: "Obsidian", desc: "Deep black" },
  { id: "tinted", label: "Tinted", desc: "Uses accent" },
];

const CARD_STYLES: { id: CardStyle; label: string; desc: string }[] = [
  { id: "bordered", label: "Bordered", desc: "Crisp 1px" },
  { id: "flat", label: "Flat", desc: "Minimal" },
  { id: "elevated", label: "Elevated", desc: "Soft depth" },
  { id: "glass", label: "Glass", desc: "Frosted" },
  { id: "brutalist", label: "Brutalist", desc: "Bold offset" },
];

const FONTS: { id: FontStyle; label: string; sample: string; cls: string }[] = [
  { id: "jakarta", label: "Jakarta", sample: "Aa", cls: "font-sans" },
  { id: "editorial", label: "Serif", sample: "Aa", cls: "font-serif italic" },
  { id: "mono", label: "Mono", sample: "Aa", cls: "font-mono" },
  { id: "system", label: "System", sample: "Aa", cls: "" },
];

const DENSITIES: { id: UiDensity; label: string }[] = [
  { id: "compact", label: "Compact" },
  { id: "comfortable", label: "Normal" },
  { id: "airy", label: "Airy" },
];

export const DesignStudioCard: React.FC = () => {
  const {
    mode,
    design,
    updateDesign,
    resetDesign,
    randomizeDesign,
    brand,
    savedThemes,
    saveCustomTheme,
    applySavedTheme,
    deleteSavedTheme,
    importThemeJson,
  } = useTheme();
  const { toast } = useToast();

  const [hexDraft, setHexDraft] = useState(design.accentHex);
  const [copiedJson, setCopiedJson] = useState(false);
  const [newThemeName, setNewThemeName] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [showCss, setShowCss] = useState(Boolean(design.customCss?.trim()));

  const applyHex = (raw: string) => {
    setHexDraft(raw);
    const val = raw.startsWith("#") ? raw : `#${raw}`;
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      updateDesign({ accentHex: val.toUpperCase(), useCustomAccent: true });
    }
  };

  const handleCopyTheme = async () => {
    const payload = JSON.stringify({ mode, design, brand }, null, 2);
    await navigator.clipboard.writeText(payload);
    setCopiedJson(true);
    toast({ title: "Theme copied", description: "Your complete UI design JSON is copied." });
    setTimeout(() => setCopiedJson(false), 1600);
  };

  const handleImportTheme = () => {
    const ok = importThemeJson(importText);
    if (ok) {
      toast({ title: "Theme imported", description: "Your custom UI design is now active." });
      setImportOpen(false);
      setImportText("");
      const saved = JSON.parse(localStorage.getItem("scriptmind-design-config") || "{}");
      if (saved.accentHex) setHexDraft(saved.accentHex);
    } else {
      toast({ variant: "destructive", title: "Invalid JSON", description: "Paste a valid exported theme JSON." });
    }
  };

  const handleSaveTheme = () => {
    if (!newThemeName.trim()) {
      toast({ variant: "destructive", title: "Name required", description: "Give your custom theme a name first." });
      return;
    }
    saveCustomTheme(newThemeName);
    toast({ title: "Theme saved", description: `"${newThemeName.trim()}" added to your library.` });
    setNewThemeName("");
  };

  const handleRandomize = () => {
    randomizeDesign();
    setTimeout(() => {
      const saved = JSON.parse(localStorage.getItem("scriptmind-design-config") || "{}");
      if (saved.accentHex) setHexDraft(saved.accentHex);
    }, 50);
  };

  const customColorFields: { key: "customBgHex" | "customCardHex" | "customTextHex"; label: string; fallback: string }[] = [
    { key: "customBgHex", label: "Canvas Background", fallback: mode === "light" ? "#FAFAF8" : "#101216" },
    { key: "customCardHex", label: "Card Surface", fallback: mode === "light" ? "#FFFFFF" : "#161920" },
    { key: "customTextHex", label: "Text Ink", fallback: mode === "light" ? "#161A24" : "#F2F1EC" },
  ];

  return (
    <Card className="surface-card rounded-xl overflow-hidden">
      <CardHeader className="border-b border-border bg-muted/25 pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-lg font-bold tracking-tight flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              Build Your Own UI
            </CardTitle>
            <CardDescription className="text-xs">
              Design unlimited custom themes with your own colors, card styles, patterns, fonts, custom CSS, and save/share presets.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRandomize}
              className="h-8 gap-1.5 text-xs rounded-lg"
            >
              <Dices className="w-3.5 h-3.5 text-primary" />
              Surprise me
            </Button>

            <Dialog open={importOpen} onOpenChange={setImportOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-xs rounded-lg">
                  <Upload className="w-3.5 h-3.5" />
                  Import
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                  <DialogTitle>Import Custom Theme JSON</DialogTitle>
                  <DialogDescription>
                    Paste an exported ScriptMind theme JSON below to apply it immediately.
                  </DialogDescription>
                </DialogHeader>
                <Textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='{"mode":"dark","design":{...},"brand":{...}}'
                  className="min-h-[160px] font-mono text-xs"
                />
                <Button onClick={handleImportTheme} disabled={!importText.trim()} className="w-full h-9 text-xs font-semibold">
                  Apply Imported Theme
                </Button>
              </DialogContent>
            </Dialog>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyTheme}
              className="h-8 gap-1.5 text-xs rounded-lg"
            >
              {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedJson ? "Copied" : "Export"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                resetDesign();
                setHexDraft("#DC2626");
              }}
              title="Reset to default"
              className="h-8 px-2 text-xs rounded-lg text-muted-foreground"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Saved Custom Themes Library */}
        <div className="space-y-3 p-4 rounded-xl bg-muted/30 border border-border">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <Input
              value={newThemeName}
              onChange={(e) => setNewThemeName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveTheme()}
              placeholder="Name your design (e.g. Midnight Mint, Matcha Study)..."
              maxLength={32}
              className="h-9 text-xs bg-background border-border rounded-lg flex-1"
            />
            <Button
              type="button"
              size="sm"
              onClick={handleSaveTheme}
              className="h-9 px-4 gap-1.5 text-xs font-semibold rounded-lg shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save My Theme
            </Button>
          </div>

          {savedThemes.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {savedThemes.map((t) => (
                <div
                  key={t.id}
                  className="group inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-lg bg-card border border-border hover:border-primary/45 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      applySavedTheme(t.id);
                      setHexDraft(t.design.accentHex);
                      toast({ title: "Theme applied", description: `Switched to "${t.name}".` });
                    }}
                    className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: t.design.accentHex }}
                    />
                    <span>{t.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedTheme(t.id)}
                    aria-label={`Delete ${t.name}`}
                    className="p-1 rounded text-muted-foreground hover:text-destructive opacity-60 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 1. Unlimited Accent Color */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Accent Color
            </Label>
            <span className="text-[10.5px] font-mono text-muted-foreground">
              {design.useCustomAccent ? design.accentHex : "THEME DEFAULT"}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2.5 p-2 rounded-xl border border-border bg-background shrink-0">
              <label
                htmlFor="dynamic-accent-picker"
                className="relative w-10 h-10 rounded-lg border border-black/15 cursor-pointer overflow-hidden shadow-sm shrink-0"
                style={{ backgroundColor: design.accentHex }}
                title="Open full color picker"
              >
                <input
                  id="dynamic-accent-picker"
                  type="color"
                  value={design.accentHex}
                  onChange={(e) => applyHex(e.target.value)}
                  className="opacity-0 w-full h-full cursor-pointer"
                />
              </label>
              <div className="space-y-0.5 pr-1">
                <p className="text-[10px] font-mono uppercase text-muted-foreground leading-none">
                  Any Hex
                </p>
                <Input
                  value={hexDraft}
                  onChange={(e) => applyHex(e.target.value)}
                  placeholder="#DC2626"
                  maxLength={7}
                  className="h-7 w-[100px] px-2 text-xs font-mono uppercase bg-muted/40 border-border rounded-md"
                />
              </div>
            </div>

            <div className="flex-1 flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-border bg-muted/25">
              {QUICK_COLORS.map((hex) => {
                const active = design.useCustomAccent && design.accentHex.toUpperCase() === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => applyHex(hex)}
                    title={hex}
                    style={{ backgroundColor: hex }}
                    className={cn(
                      "w-7 h-7 rounded-full border-2 transition-transform cursor-pointer hover:scale-110",
                      active ? "border-foreground scale-110 ring-2 ring-primary/30" : "border-transparent"
                    )}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* 2. Full Manual Palette Overrides (Canvas / Card / Text) */}
        <div className="space-y-2.5 pt-4 border-t border-border">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Custom Surface &amp; Text Colors (Optional)
            </Label>
            {(design.customBgHex || design.customCardHex || design.customTextHex) && (
              <button
                type="button"
                onClick={() =>
                  updateDesign({ customBgHex: "", customCardHex: "", customTextHex: "" })
                }
                className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
              >
                Clear overrides
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {customColorFields.map((field) => {
              const current = design[field.key];
              return (
                <div
                  key={field.key}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-border bg-background"
                >
                  <label
                    className="w-8 h-8 rounded-lg border border-border cursor-pointer overflow-hidden shrink-0"
                    style={{ backgroundColor: current || field.fallback }}
                  >
                    <input
                      type="color"
                      value={current || field.fallback}
                      onChange={(e) => updateDesign({ [field.key]: e.target.value.toUpperCase() })}
                      className="opacity-0 w-full h-full cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-semibold text-foreground leading-none truncate">
                      {field.label}
                    </p>
                    <p className="text-[10px] font-mono text-muted-foreground mt-1 leading-none">
                      {current || "Auto"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Card Design Style */}
        <div className="space-y-2.5 pt-4 border-t border-border">
          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Square className="w-3.5 h-3.5" />
            Card Style
          </Label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CARD_STYLES.map((cs) => {
              const active = (design.cardStyle || "bordered") === cs.id;
              return (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => updateDesign({ cardStyle: cs.id })}
                  className={cn(
                    "px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer",
                    active
                      ? "border-primary bg-primary/[0.05] ring-1 ring-primary/15"
                      : "border-border bg-background hover:bg-muted/40"
                  )}
                >
                  <p className="text-xs font-semibold text-foreground leading-tight">{cs.label}</p>
                  <p className="text-[10.5px] text-muted-foreground leading-tight mt-0.5">{cs.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Background Pattern Gallery */}
        <div className="space-y-2.5 pt-4 border-t border-border">
          <div className="flex items-center justify-between gap-4">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Grid3X3 className="w-3.5 h-3.5" />
              Background Pattern
            </Label>
            <div className="flex items-center gap-2.5 w-44">
              <span className="text-[10.5px] font-mono text-muted-foreground tabular-nums w-8 text-right">
                {design.patternOpacity}%
              </span>
              <input
                type="range"
                min={10}
                max={100}
                value={design.patternOpacity}
                disabled={design.pattern === "none"}
                onChange={(e) => updateDesign({ patternOpacity: Number(e.target.value) })}
                className="w-full accent-primary cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {PATTERNS.map((p) => {
              const active = design.pattern === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateDesign({ pattern: p.id })}
                  className={cn(
                    "group flex flex-col gap-1.5 p-2 rounded-xl border transition-all cursor-pointer",
                    active
                      ? "border-primary bg-primary/[0.05] ring-1 ring-primary/20"
                      : "border-border bg-background hover:bg-muted/40"
                  )}
                >
                  <div
                    className="w-full h-11 rounded-lg border border-border/70 bg-muted/35"
                    style={p.previewStyle}
                  />
                  <span
                    className={cn(
                      "text-[11px] font-medium text-center leading-none pb-0.5",
                      active ? "text-primary font-semibold" : "text-muted-foreground"
                    )}
                  >
                    {p.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Surface Mood */}
        <div className="space-y-2.5 pt-4 border-t border-border">
          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            Surface Mood
          </Label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {SURFACES.map((s) => {
              const active = design.surface === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    updateDesign({
                      surface: s.id,
                      ...(s.id === "tinted" ? { useCustomAccent: true } : {}),
                    })
                  }
                  className={cn(
                    "px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer",
                    active
                      ? "border-primary bg-primary/[0.05] ring-1 ring-primary/15"
                      : "border-border bg-background hover:bg-muted/40"
                  )}
                >
                  <p className="text-xs font-semibold text-foreground leading-tight">{s.label}</p>
                  <p className="text-[10.5px] text-muted-foreground leading-tight mt-0.5">{s.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Radius, Font & Density */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-border">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Corners
              </Label>
              <span className="text-xs font-mono text-foreground tabular-nums">
                {design.radiusPx}px
              </span>
            </div>
            <div className="space-y-2 p-3 rounded-xl border border-border bg-muted/25">
              <input
                type="range"
                min={0}
                max={20}
                step={2}
                value={design.radiusPx}
                onChange={(e) => updateDesign({ radiusPx: Number(e.target.value) })}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                <span>Sharp</span>
                <span>Balanced</span>
                <span>Soft</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" />
              Font Family
            </Label>
            <div className="grid grid-cols-4 gap-1.5">
              {FONTS.map((f) => {
                const active = design.font === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateDesign({ font: f.id })}
                    className={cn(
                      "flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary/[0.06] text-primary"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span className={cn("text-base leading-none font-bold", f.cls)}>
                      {f.sample}
                    </span>
                    <span className="text-[10px] mt-1 font-medium leading-none">{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              UI Scale / Density
            </Label>
            <div className="grid grid-cols-3 gap-1.5">
              {DENSITIES.map((d) => {
                const active = design.density === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => updateDesign({ density: d.id })}
                    className={cn(
                      "py-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary/[0.06] text-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 7. Live Custom CSS Override Editor */}
        <div className="pt-4 border-t border-border space-y-2.5">
          <button
            type="button"
            onClick={() => setShowCss((v) => !v)}
            className="w-full flex items-center justify-between text-left py-1 cursor-pointer"
          >
            <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-primary" />
              Custom CSS (Advanced)
            </span>
            {showCss ? (
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            )}
          </button>

          {showCss && (
            <div className="space-y-2">
              <Textarea
                value={design.customCss || ""}
                onChange={(e) => updateDesign({ customCss: e.target.value })}
                placeholder={`/* Write your own live CSS overrides */\n.surface-card {\n  border-style: dashed;\n}`}
                className="min-h-[120px] font-mono text-xs bg-background border-border rounded-xl"
              />
              <p className="text-[11px] text-muted-foreground">
                Applied immediately across the app and saved with your custom themes.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
