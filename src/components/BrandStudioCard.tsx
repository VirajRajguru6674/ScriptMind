import React from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import {
  useTheme,
  type BrandConfig,
  type BrandMarkStyle,
  type BrandTextStyle,
  type BrandColorMode,
  type BrandMarkShape,
} from "@/context/ThemeContext";
import { BrandLogo, BrandMarkSvg } from "@/components/BrandLogo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MARK_STYLES: { id: BrandMarkStyle; label: string }[] = [
  { id: "prism", label: "Prism" },
  { id: "nib", label: "Bookmark" },
  { id: "orbit", label: "Orbit" },
  { id: "bars", label: "Wave" },
  { id: "monogram", label: "Initial" },
];

const MARK_SHAPES: { id: BrandMarkShape; label: string }[] = [
  { id: "rounded", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "square", label: "Square" },
  { id: "minimal", label: "Bare" },
];

const TEXT_STYLES: { id: BrandTextStyle; label: string }[] = [
  { id: "editorial", label: "Editorial" },
  { id: "clean", label: "Clean" },
  { id: "split", label: "Split" },
  { id: "mono", label: "Mono" },
];

const COLOR_MODES: { id: BrandColorMode; label: string }[] = [
  { id: "theme", label: "Theme" },
  { id: "duotone", label: "Duotone" },
  { id: "monochrome", label: "Mono" },
];

const PRESETS: { id: string; label: string; config: Partial<BrandConfig> }[] = [
  {
    id: "editorial",
    label: "Editorial",
    config: {
      markStyle: "prism",
      markShape: "rounded",
      textStyle: "editorial",
      colorMode: "theme",
      showMark: true,
      showTagline: false,
    },
  },
  {
    id: "creator",
    label: "Creator",
    config: {
      markStyle: "bars",
      markShape: "circle",
      textStyle: "clean",
      colorMode: "duotone",
      showMark: true,
      showTagline: true,
      tagline: "VIDEO LAB",
    },
  },
  {
    id: "academic",
    label: "Scholar",
    config: {
      markStyle: "nib",
      markShape: "minimal",
      textStyle: "editorial",
      colorMode: "duotone",
      showMark: true,
      showTagline: true,
      tagline: "STUDY NOTES",
    },
  },
  {
    id: "minimal",
    label: "Minimal",
    config: {
      markStyle: "monogram",
      markShape: "square",
      textStyle: "split",
      colorMode: "monochrome",
      showMark: true,
      showTagline: false,
    },
  },
  {
    id: "terminal",
    label: "Terminal",
    config: {
      markStyle: "orbit",
      markShape: "rounded",
      textStyle: "mono",
      colorMode: "duotone",
      showMark: true,
      showTagline: true,
      tagline: "NOTES ENGINE",
    },
  },
];

export const BrandStudioCard: React.FC<{ previewVariant?: string }> = ({
  previewVariant,
}) => {
  const { brand, updateBrand, resetBrand, variant } = useTheme();
  const activeVariant = previewVariant || variant;

  return (
    <Card className="surface-card rounded-xl overflow-hidden">
      <CardHeader className="border-b border-border bg-muted/25 pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-lg font-bold tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Brand &amp; Logo Studio
            </CardTitle>
            <CardDescription className="text-xs">
              Customize your logo, name, typography, and colors. Changes automatically match your active theme across every page.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={resetBrand}
            className="h-8 gap-1.5 text-xs rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Live Dual Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div
            className={cn(
              "dark rounded-xl border border-border bg-background p-5 flex items-center justify-center min-h-[96px]",
              activeVariant !== "default" && `theme-${activeVariant}`
            )}
          >
            <BrandLogo size="lg" />
          </div>
          <div
            className={cn(
              "light rounded-xl border border-border bg-background p-5 flex items-center justify-center min-h-[96px]",
              activeVariant !== "default" && `theme-${activeVariant}`
            )}
          >
            <BrandLogo size="lg" />
          </div>
        </div>

        {/* One-Click Style Presets */}
        <div className="space-y-2">
          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Quick Presets
          </Label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateBrand(preset.config)}
                className="px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted hover:border-primary/40 text-xs font-medium text-foreground transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Name & Tagline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
          <div className="space-y-1.5">
            <Label htmlFor="brand-name" className="text-xs font-semibold">
              Brand Name
            </Label>
            <Input
              id="brand-name"
              value={brand.name}
              onChange={(e) => updateBrand({ name: e.target.value })}
              placeholder="ScriptMind"
              maxLength={24}
              className="h-9 text-sm bg-background border-border rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand-tagline" className="text-xs font-semibold">
              Subtitle / Tagline
            </Label>
            <Input
              id="brand-tagline"
              value={brand.tagline}
              onChange={(e) => updateBrand({ tagline: e.target.value })}
              placeholder="STUDY STUDIO"
              maxLength={24}
              disabled={!brand.showTagline}
              className="h-9 text-xs font-mono uppercase bg-background border-border rounded-lg"
            />
          </div>
        </div>

        {/* Mark Icon Style */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Logo Icon Style
            </Label>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Show icon</span>
              <Switch
                checked={brand.showMark}
                onCheckedChange={(checked) => updateBrand({ showMark: checked })}
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {MARK_STYLES.map((m) => {
              const active = brand.markStyle === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!brand.showMark}
                  onClick={() => updateBrand({ markStyle: m.id })}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-lg border text-xs transition-colors cursor-pointer disabled:opacity-40",
                    active
                      ? "bg-primary/10 border-primary text-primary font-semibold"
                      : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  )}
                >
                  <BrandMarkSvg
                    style={m.id}
                    name={brand.name || "S"}
                    className="w-4 h-4"
                  />
                  <span className="text-[10.5px] leading-none">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Shape / Wordmark / Color Mode Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-border">
          <div className="space-y-2">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Icon Shape
            </Label>
            <div className="grid grid-cols-2 gap-1.5">
              {MARK_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateBrand({ markShape: s.id })}
                  className={cn(
                    "px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer",
                    brand.markShape === s.id
                      ? "bg-card border-primary text-foreground shadow-sm"
                      : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Text Style
            </Label>
            <div className="grid grid-cols-2 gap-1.5">
              {TEXT_STYLES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateBrand({ textStyle: t.id })}
                  className={cn(
                    "px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer",
                    brand.textStyle === t.id
                      ? "bg-card border-primary text-foreground shadow-sm"
                      : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
              Logo Color
            </Label>
            <div className="grid grid-cols-1 gap-1.5">
              {COLOR_MODES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateBrand({ colorMode: c.id })}
                  className={cn(
                    "px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer",
                    brand.colorMode === c.id
                      ? "bg-card border-primary text-foreground shadow-sm"
                      : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tagline Toggle */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div>
            <p className="text-xs font-semibold text-foreground">Show tagline under logo</p>
            <p className="text-[11px] text-muted-foreground">
              Adds a crisp monospace subtitle below the wordmark.
            </p>
          </div>
          <Switch
            checked={brand.showTagline}
            onCheckedChange={(checked) => updateBrand({ showTagline: checked })}
          />
        </div>
      </CardContent>
    </Card>
  );
};
