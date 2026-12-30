import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun,
  Moon,
  Monitor,
  Palette,
  Layers,
  Grid3X3,
  Type,
  SlidersHorizontal,
  BookmarkPlus,
  Trash2,
  Upload,
  Copy,
  Check,
  Dices,
  RotateCcw,
  Bookmark,
  Square,
  Sparkles,
  FileText,
  Play,
  Save,
  Loader2,
  Eye,
  Pencil,
  ChevronRight,
  Maximize2,
  Minimize2,
  Tablet,
  Smartphone,
  Share2,
  BookOpen,
} from "lucide-react";
import {
  useTheme,
  DEFAULT_BRAND_CONFIG,
  DEFAULT_DESIGN_CONFIG,
  type BgPattern,
  type SurfaceStyle,
  type FontStyle,
  type UiDensity,
  type CardStyle,
  type BrandConfig,
  type BrandMarkStyle,
  type BrandTextStyle,
  type BrandColorMode,
  type BrandMarkShape,
  type ThemeMode,
  type DesignConfig,
  type SavedCustomTheme,
} from "@/context/ThemeContext";
import { BrandLogo } from "@/components/BrandLogo";
import {
  SolarModeSwitcher,
  RadialColorOrbit,
  SpecimenCardStylePicker,
  PantoneMoodStrip,
  RadiusMorphScrubber,
  DensitySkeletonPicker,
  RadialMarkDial,
} from "@/components/AppearanceControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { StretchTabs, StretchTabPanel } from "@/components/ui/stretch-tabs";

type StudioTab = "theme" | "colors" | "surface" | "layout" | "logo" | "saved";

const STUDIO_TABS: { id: StudioTab; label: string; icon: typeof Palette }[] = [
  { id: "theme", label: "Theme", icon: Monitor },
  { id: "colors", label: "Colors", icon: Palette },
  { id: "surface", label: "Surface", icon: Layers },
  { id: "layout", label: "Layout", icon: SlidersHorizontal },
  { id: "logo", label: "Logo", icon: Sparkles },
  { id: "saved", label: "Saved", icon: Bookmark },
];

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
        "radial-gradient(circle at 25% 30%, hsl(var(--primary) / 0.38), transparent 65%), radial-gradient(circle at 80% 75%, hsl(var(--primary) / 0.25), transparent 65%)",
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

const DENSITIES: { id: UiDensity; label: string; desc: string }[] = [
  { id: "compact", label: "Compact", desc: "More info" },
  { id: "comfortable", label: "Normal", desc: "Balanced" },
  { id: "airy", label: "Airy", desc: "Relaxed" },
];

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

const LOGO_PRESETS: { id: string; label: string; config: Partial<BrandConfig> }[] = [
  {
    id: "editorial",
    label: "Editorial",
    config: { markStyle: "prism", markShape: "rounded", textStyle: "editorial", colorMode: "theme", showMark: true, showTagline: false },
  },
  {
    id: "creator",
    label: "Creator",
    config: { markStyle: "bars", markShape: "circle", textStyle: "clean", colorMode: "duotone", showMark: true, showTagline: true, tagline: "VIDEO LAB" },
  },
  {
    id: "scholar",
    label: "Scholar",
    config: { markStyle: "nib", markShape: "minimal", textStyle: "editorial", colorMode: "duotone", showMark: true, showTagline: true, tagline: "STUDY NOTES" },
  },
  {
    id: "minimal",
    label: "Minimal",
    config: { markStyle: "monogram", markShape: "square", textStyle: "split", colorMode: "monochrome", showMark: true, showTagline: false },
  },
  {
    id: "terminal",
    label: "Terminal",
    config: { markStyle: "orbit", markShape: "rounded", textStyle: "mono", colorMode: "duotone", showMark: true, showTagline: true, tagline: "NOTES ENGINE" },
  },
];

// Local color helpers for scoped Live Preview (without touching global :root)
function hexToRgb(hex: string): [number, number, number] | null {
  const cleaned = (hex || "").trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return [
    parseInt(cleaned.slice(0, 2), 16),
    parseInt(cleaned.slice(2, 4), 16),
    parseInt(cleaned.slice(4, 6), 16),
  ];
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
    hsl: `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`,
  };
}

function getContrastFg(r: number, g: number, b: number): string {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? "222 28% 10%" : "0 0% 100%";
}

interface AppearanceStudioProps {
  pendingTheme: ThemeMode;
  setPendingTheme: (mode: ThemeMode) => void;
  savingAppearance: boolean;
  hasUnsavedAppearance: boolean;
  onSaveAppearance: (payload?: {
    theme_mode?: ThemeMode;
    design_config?: DesignConfig;
    brand_config?: BrandConfig;
    saved_themes?: SavedCustomTheme[];
  }) => void;
  onRevertAppearance: () => void;
}

export const AppearanceStudio: React.FC<AppearanceStudioProps> = ({
  pendingTheme,
  setPendingTheme,
  savingAppearance,
  onSaveAppearance,
  onRevertAppearance,
}) => {
  const {
    mode,
    setMode,
    design,
    updateDesign,
    brand,
    updateBrand,
    savedThemes,
    saveCustomTheme,
    updateSavedTheme,
    deleteSavedTheme,
  } = useTheme();
  const { toast } = useToast();

  const [tab, setTab] = useState<StudioTab>("theme");
  const [tabDir, setTabDir] = useState(1);
  const [studioModalOpen, setStudioModalOpen] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");

  useEffect(() => {
    if (!fullPreviewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullPreviewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullPreviewOpen]);

  const changeTab = (next: StudioTab) => {
    const prevIdx = STUDIO_TABS.findIndex((t) => t.id === tab);
    const nextIdx = STUDIO_TABS.findIndex((t) => t.id === next);
    setTabDir(nextIdx >= prevIdx ? 1 : -1);
    setTab(next);
  };

  const openModule = (next: StudioTab) => {
    changeTab(next);
    setStudioModalOpen(true);
  };

  // --- DRAFT STATE (changes ONLY show inside Live Preview until user clicks Save!) ---
  const [draftMode, setDraftMode] = useState<ThemeMode>(pendingTheme);
  const [draftDesign, setDraftDesign] = useState<DesignConfig>(design);
  const [draftBrand, setDraftBrand] = useState<BrandConfig>(brand);
  const [hexDraft, setHexDraft] = useState(design.accentHex);

  const [newThemeName, setNewThemeName] = useState("");
  const [editingThemeId, setEditingThemeId] = useState<string | null>(null);
  const [editingThemeName, setEditingThemeName] = useState("");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [copiedJson, setCopiedJson] = useState(false);

  // Sync draft when saved global state loads or changes from DB
  useEffect(() => {
    setDraftMode(pendingTheme);
  }, [pendingTheme]);

  useEffect(() => {
    setDraftDesign(design);
    setHexDraft(design.accentHex);
  }, [design]);

  useEffect(() => {
    setDraftBrand(brand);
  }, [brand]);

  const updateDraftDesign = (partial: Partial<DesignConfig>) => {
    setDraftDesign((prev) => ({ ...prev, ...partial }));
  };

  const updateDraftBrand = (partial: Partial<BrandConfig>) => {
    setDraftBrand((prev) => ({ ...prev, ...partial }));
  };

  const isDirty = useMemo(() => {
    return (
      draftMode !== mode ||
      JSON.stringify(draftDesign) !== JSON.stringify(design) ||
      JSON.stringify(draftBrand) !== JSON.stringify(brand)
    );
  }, [draftMode, mode, draftDesign, design, draftBrand, brand]);

  const applyHex = (raw: string) => {
    setHexDraft(raw);
    const val = raw.startsWith("#") ? raw : `#${raw}`;
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      updateDraftDesign({ accentHex: val.toUpperCase(), useCustomAccent: true });
    }
  };

  const commitDraftToApp = (nextSavedThemes?: SavedCustomTheme[]) => {
    setMode(draftMode);
    setPendingTheme(draftMode);
    updateDesign(draftDesign);
    updateBrand(draftBrand);
    onSaveAppearance({
      theme_mode: draftMode,
      design_config: draftDesign,
      brand_config: draftBrand,
      ...(nextSavedThemes ? { saved_themes: nextSavedThemes } : {}),
    });
  };

  const handleOpenSaveDialog = () => {
    if (editingThemeId && editingThemeName) {
      setNewThemeName(editingThemeName);
    }
    setSaveDialogOpen(true);
  };

  const handleApplyOnly = () => {
    commitDraftToApp();
    setSaveDialogOpen(false);
    setNewThemeName("");
    setEditingThemeId(null);
    setEditingThemeName("");
    toast({
      title: "Theme applied & saved",
      description: "Your design is now live and saved to your account.",
    });
  };

  const handleUpdateExistingTheme = () => {
    if (!editingThemeId) return;
    const clean = newThemeName.trim();
    if (!clean) {
      toast({
        variant: "destructive",
        title: "Name required",
        description: "Enter a name for this saved theme.",
      });
      return;
    }
    const nextThemes = updateSavedTheme(editingThemeId, clean, {
      mode: draftMode,
      design: draftDesign,
      brand: draftBrand,
    });
    commitDraftToApp(nextThemes);
    setSaveDialogOpen(false);
    setNewThemeName("");
    setEditingThemeId(null);
    setEditingThemeName("");
    toast({
      title: "Theme updated",
      description: `"${clean}" has been updated and applied across the app.`,
    });
  };

  const handleApplyAndSaveToLibrary = () => {
    const clean = newThemeName.trim();
    if (!clean) {
      toast({
        variant: "destructive",
        title: "Name required",
        description: "Enter a name to save this theme in your library.",
      });
      return;
    }
    const nextThemes = saveCustomTheme(clean, {
      mode: draftMode,
      design: draftDesign,
      brand: draftBrand,
    });
    commitDraftToApp(nextThemes);
    setSaveDialogOpen(false);
    setNewThemeName("");
    setEditingThemeId(null);
    setEditingThemeName("");
    toast({
      title: "Theme applied & saved",
      description: `"${clean}" is now active and stored in your library & database.`,
    });
  };

  const handleRevert = () => {
    setDraftMode(mode);
    setPendingTheme(mode);
    setDraftDesign(design);
    setDraftBrand(brand);
    setHexDraft(design.accentHex);
    setEditingThemeId(null);
    setEditingThemeName("");
    setNewThemeName("");
    onRevertAppearance();
  };

  const handleResetToDefault = () => {
    setDraftMode("system");
    setDraftDesign(DEFAULT_DESIGN_CONFIG);
    setDraftBrand(DEFAULT_BRAND_CONFIG);
    setHexDraft(DEFAULT_DESIGN_CONFIG.accentHex);
    toast({ title: "Default loaded in preview", description: "Click Save Theme to apply it." });
  };

  const handleRandomizeDraft = () => {
    const patterns: BgPattern[] = ["dots", "grid", "lines", "cross", "glow", "none"];
    const surfaces: SurfaceStyle[] = ["neutral", "warm", "cool", "obsidian", "tinted"];
    const cardStyles: CardStyle[] = ["bordered", "flat", "elevated", "glass", "brutalist"];
    const accentHex = QUICK_COLORS[Math.floor(Math.random() * QUICK_COLORS.length)];
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    const surface = surfaces[Math.floor(Math.random() * surfaces.length)];
    const cardStyle = cardStyles[Math.floor(Math.random() * cardStyles.length)];
    const radiusChoices = [2, 6, 12, 16, 20];
    const radiusPx = radiusChoices[Math.floor(Math.random() * radiusChoices.length)];
    setHexDraft(accentHex);
    updateDraftDesign({
      accentHex,
      useCustomAccent: true,
      customBgHex: "",
      customCardHex: "",
      customTextHex: "",
      pattern,
      surface,
      cardStyle,
      radiusPx,
      patternOpacity: pattern === "none" ? draftDesign.patternOpacity : 35 + Math.floor(Math.random() * 35),
    });
  };

  const handleCopyTheme = async () => {
    await navigator.clipboard.writeText(
      JSON.stringify({ mode: draftMode, design: draftDesign, brand: draftBrand }, null, 2)
    );
    setCopiedJson(true);
    toast({ title: "Theme copied", description: "Preview design JSON copied to clipboard." });
    setTimeout(() => setCopiedJson(false), 1600);
  };

  const handleImportTheme = () => {
    try {
      const parsed = JSON.parse(importText);
      if (parsed.design && typeof parsed.design === "object") {
        setDraftDesign((prev) => ({ ...prev, ...parsed.design }));
        if (parsed.design.accentHex) setHexDraft(parsed.design.accentHex);
      }
      if (parsed.brand && typeof parsed.brand === "object") {
        setDraftBrand((prev) => ({ ...prev, ...parsed.brand }));
      }
      if (parsed.mode === "light" || parsed.mode === "dark" || parsed.mode === "system") {
        setDraftMode(parsed.mode);
      }
      setImportOpen(false);
      setImportText("");
      toast({ title: "Loaded into preview", description: "Click Save Theme when ready to apply." });
    } catch {
      toast({ variant: "destructive", title: "Invalid JSON", description: "Paste a valid theme JSON." });
    }
  };

  // Compute scoped CSS variables ONLY for the Live Preview box (follows draftMode directly)
  const effectivePreviewIsDark =
    draftMode === "dark"
      ? true
      : draftMode === "light"
        ? false
        : typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;

  const previewScopedVars = useMemo(() => {
    const vars: Record<string, string> = {};
    vars["--radius"] = `${draftDesign.radiusPx}px`;

    // Surface base tokens
    if (effectivePreviewIsDark) {
      if (draftDesign.surface === "neutral") {
        vars["--background"] = "0 0% 8%";
        vars["--card"] = "0 0% 11%";
        vars["--sidebar-background"] = "0 0% 9.5%";
        vars["--border"] = "0 0% 19%";
      } else if (draftDesign.surface === "cool") {
        vars["--background"] = "218 22% 7%";
        vars["--card"] = "218 18% 10.5%";
        vars["--sidebar-background"] = "218 20% 8.5%";
        vars["--border"] = "218 15% 19%";
      } else if (draftDesign.surface === "obsidian") {
        vars["--background"] = "0 0% 2%";
        vars["--card"] = "0 0% 6%";
        vars["--sidebar-background"] = "0 0% 3.5%";
        vars["--border"] = "0 0% 14%";
      }
    } else {
      if (draftDesign.surface === "neutral") {
        vars["--background"] = "0 0% 97%";
        vars["--card"] = "0 0% 100%";
        vars["--sidebar-background"] = "0 0% 94.5%";
        vars["--border"] = "0 0% 87%";
      } else if (draftDesign.surface === "cool") {
        vars["--background"] = "214 28% 97%";
        vars["--card"] = "0 0% 100%";
        vars["--sidebar-background"] = "214 24% 94.5%";
        vars["--border"] = "214 18% 86%";
      } else if (draftDesign.surface === "obsidian") {
        vars["--background"] = "0 0% 100%";
        vars["--card"] = "0 0% 100%";
        vars["--sidebar-background"] = "0 0% 97%";
        vars["--border"] = "0 0% 89%";
      }
    }

    // Accent override inside preview
    const accentRgb = hexToRgb(draftDesign.accentHex);
    if (draftDesign.useCustomAccent && accentRgb) {
      const { hsl, h, s } = rgbToHsl(...accentRgb);
      vars["--primary"] = hsl;
      vars["--ring"] = hsl;
      vars["--primary-foreground"] = getContrastFg(...accentRgb);
      if (draftDesign.surface === "tinted") {
        const tintSat = Math.min(22, Math.max(8, Math.round(s * 0.25)));
        if (effectivePreviewIsDark) {
          vars["--background"] = `${h} ${tintSat}% 7%`;
          vars["--card"] = `${h} ${tintSat}% 10.5%`;
          vars["--sidebar-background"] = `${h} ${tintSat}% 8.5%`;
          vars["--border"] = `${h} ${Math.max(6, tintSat - 4)}% 19%`;
        } else {
          vars["--background"] = `${h} ${tintSat + 10}% 97%`;
          vars["--card"] = "0 0% 100%";
          vars["--sidebar-background"] = `${h} ${tintSat + 8}% 95%`;
          vars["--border"] = `${h} ${Math.max(8, tintSat)}% 86%`;
        }
      }
    }

    // Manual Canvas / Card / Text overrides inside preview
    const bgRgb = hexToRgb(draftDesign.customBgHex);
    if (bgRgb) {
      const { hsl, h, s, l } = rgbToHsl(...bgRgb);
      vars["--background"] = hsl;
      vars["--sidebar-background"] = `${h} ${s}% ${Math.max(0, l > 50 ? l - 3 : l + 1.5)}%`;
    }
    const cardRgb = hexToRgb(draftDesign.customCardHex);
    if (cardRgb) vars["--card"] = rgbToHsl(...cardRgb).hsl;
    const textRgb = hexToRgb(draftDesign.customTextHex);
    if (textRgb) {
      const { hsl } = rgbToHsl(...textRgb);
      vars["--foreground"] = hsl;
      vars["--card-foreground"] = hsl;
      vars["--sidebar-foreground"] = hsl;
    }

    return vars as React.CSSProperties;
  }, [draftDesign, effectivePreviewIsDark]);

  const previewCardStyle: React.CSSProperties = useMemo(() => {
    const base: React.CSSProperties = { borderRadius: `${draftDesign.radiusPx}px` };
    switch (draftDesign.cardStyle) {
      case "flat":
        return { ...base, boxShadow: "none", borderColor: "hsl(var(--border) / 0.55)" };
      case "elevated":
        return {
          ...base,
          boxShadow: effectivePreviewIsDark
            ? "inset 0 1px 0 rgba(255,255,255,0.08), 0 16px 34px -14px rgba(0,0,0,0.7)"
            : "0 14px 28px -12px rgba(0,0,0,0.2), 0 2px 6px rgba(0,0,0,0.06)",
        };
      case "glass":
        return {
          ...base,
          backgroundColor: "hsl(var(--card) / 0.6)",
          backdropFilter: "blur(14px)",
          borderColor: "hsl(var(--foreground) / 0.16)",
        };
      case "brutalist":
        return {
          ...base,
          borderWidth: "2px",
          borderColor: "hsl(var(--foreground) / 0.85)",
          boxShadow: "4px 4px 0 0 hsl(var(--foreground) / 0.85)",
        };
      default:
        return base;
    }
  }, [draftDesign.cardStyle, draftDesign.radiusPx, effectivePreviewIsDark]);

  const activePatternStyle =
    PATTERNS.find((p) => p.id === draftDesign.pattern)?.previewStyle || {};

  const customColorFields: { key: "customBgHex" | "customCardHex" | "customTextHex"; label: string; fallback: string }[] = [
    { key: "customBgHex", label: "Canvas Background", fallback: effectivePreviewIsDark ? "#101216" : "#FAFAF8" },
    { key: "customCardHex", label: "Card Surface", fallback: effectivePreviewIsDark ? "#161920" : "#FFFFFF" },
    { key: "customTextHex", label: "Text Ink", fallback: effectivePreviewIsDark ? "#F2F1EC" : "#161A24" },
  ];

  return (
    <div className="space-y-5">
      {/* COMPACT LIVE PREVIEW (draft changes appear ONLY here until you click Save Theme!) */}
      <div className="surface-card rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-border bg-muted/35">
          <div className="flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10.5px] font-mono uppercase tracking-wider font-semibold text-foreground">
              Preview
            </span>

            {/* Animated Live Match / Draft / Editing status beacon */}
            <AnimatePresence mode="wait">
              {editingThemeId ? (
                <motion.span
                  key="status-edit"
                  initial={{ opacity: 0, scale: 0.9, x: -4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9, x: 4 }}
                  transition={{ type: "spring", stiffness: 460, damping: 28 }}
                  className="inline-flex items-center gap-1.5 text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-primary/15 border border-primary/35 text-primary font-semibold truncate max-w-[180px]"
                >
                  <span className="relative flex w-2 h-2 shrink-0">
                    <motion.span
                      animate={{ scale: [1, 1.9, 1], opacity: [0.7, 0, 0.7] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 rounded-full bg-primary"
                    />
                    <span className="relative w-2 h-2 rounded-full bg-primary" />
                  </span>
                  <span className="truncate">Editing: {editingThemeName}</span>
                </motion.span>
              ) : isDirty ? (
                <motion.span
                  key="status-draft"
                  initial={{ opacity: 0, scale: 0.9, x: -4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9, x: 4 }}
                  transition={{ type: "spring", stiffness: 460, damping: 28 }}
                  className="inline-flex items-center gap-1.5 text-[9.5px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-400 font-semibold"
                >
                  <span className="relative flex w-2 h-2 shrink-0">
                    <motion.span
                      animate={{ scale: [1, 1.85, 1], opacity: [0.75, 0, 0.75] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 rounded-full bg-amber-500"
                    />
                    <span className="relative w-2 h-2 rounded-full bg-amber-500" />
                  </span>
                  Draft
                </motion.span>
              ) : (
                <motion.span
                  key="status-live"
                  initial={{ opacity: 0, scale: 0.9, x: -4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9, x: 4 }}
                  transition={{ type: "spring", stiffness: 460, damping: 28 }}
                  className="inline-flex items-center gap-1.5 text-[9.5px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold"
                >
                  <span className="relative flex w-2 h-2 shrink-0">
                    <motion.span
                      animate={{ scale: [1, 2.0, 1], opacity: [0.65, 0, 0.65] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 rounded-full bg-emerald-500"
                    />
                    <span className="relative w-2 h-2 rounded-full bg-emerald-500" />
                  </span>
                  Live Match
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant={fullPreviewOpen ? "default" : "outline"}
              size="sm"
              onClick={() => setFullPreviewOpen((v) => !v)}
              className="h-6 px-2 gap-1 text-[10px] rounded-md"
              title={fullPreviewOpen ? "Switch back to compact preview" : "Expand live preview inside this page"}
            >
              {fullPreviewOpen ? (
                <>
                  <Minimize2 className="w-3 h-3" />
                  <span className="hidden sm:inline font-semibold">Compact</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3 h-3 text-primary" />
                  <span className="hidden sm:inline font-semibold">Full view</span>
                </>
              )}
            </Button>

            <Button type="button" variant="outline" size="sm" onClick={handleRandomizeDraft} className="h-6 px-2 gap-1 text-[10px] rounded-md">
              <Dices className="w-3 h-3 text-primary" />
              <span className="hidden sm:inline">Mix</span>
            </Button>

            <Dialog open={importOpen} onOpenChange={setImportOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="outline" size="sm" className="h-6 px-1.5 text-[10px] rounded-md" title="Import JSON into preview">
                  <Upload className="w-3 h-3" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                  <DialogTitle>Import Custom Theme JSON</DialogTitle>
                  <DialogDescription>Loads into Live Preview first so you can inspect before saving.</DialogDescription>
                </DialogHeader>
                <Textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='{"mode":"dark","design":{...},"brand":{...}}'
                  className="min-h-[150px] font-mono text-xs"
                />
                <Button onClick={handleImportTheme} disabled={!importText.trim()} className="w-full h-9 text-xs font-semibold">
                  Load into Preview
                </Button>
              </DialogContent>
            </Dialog>

            <Button type="button" variant="outline" size="sm" onClick={handleCopyTheme} className="h-6 px-1.5 text-[10px] rounded-md" title="Copy preview JSON">
              {copiedJson ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            </Button>

            <Button type="button" variant="ghost" size="sm" onClick={handleResetToDefault} className="h-6 px-1.5 text-[10px] rounded-md text-muted-foreground" title="Preview default style">
              <RotateCcw className="w-3 h-3" />
            </Button>
          </div>
        </div>

        {/* Scoped Live Preview Canvas (smoothly morphs inline between Compact & Full view right on the Settings page!) */}
        <div
          className={cn(
            "relative overflow-hidden bg-background text-foreground transition-colors duration-200",
            fullPreviewOpen ? "p-3.5 sm:p-5" : "px-3.5 py-3.5 sm:px-4 sm:py-3.5",
            effectivePreviewIsDark ? "dark" : "light"
          )}
          style={{
            ...previewScopedVars,
            fontFamily:
              draftDesign.font === "editorial"
                ? "'Instrument Serif', Georgia, serif"
                : draftDesign.font === "mono"
                  ? "'JetBrains Mono', monospace"
                  : draftDesign.font === "system"
                    ? "system-ui, sans-serif"
                    : "'Plus Jakarta Sans', system-ui, sans-serif",
          }}
        >
          {draftDesign.pattern !== "none" && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                ...activePatternStyle,
                opacity: (draftDesign.patternOpacity / 100) * 0.72,
              }}
            />
          )}

          <AnimatePresence mode="wait">
            {!fullPreviewOpen ? (
              <motion.div
                key="preview-compact"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 grid grid-cols-1 sm:grid-cols-[158px_1fr] gap-3 items-stretch"
              >
                {/* Compact Mini Sidebar */}
                <div
                  className="border border-border bg-sidebar-background px-2.5 py-2.5 flex flex-col justify-between gap-2.5"
                  style={{ borderRadius: `${Math.min(16, draftDesign.radiusPx)}px` }}
                >
                  <BrandLogo
                    size="sm"
                    forceDarkSurface={effectivePreviewIsDark}
                    configOverride={draftBrand}
                  />
                  <div className="space-y-1">
                    <div
                      className="px-2 py-1 text-[10.5px] font-semibold bg-primary text-primary-foreground flex items-center gap-1.5"
                      style={{ borderRadius: `${Math.max(2, Math.min(12, draftDesign.radiusPx - 2))}px` }}
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      New Note
                    </div>
                    <div className="px-2 py-1 text-[10.5px] font-medium text-foreground bg-card border border-border rounded flex items-center gap-1.5">
                      <FileText className="w-2.5 h-2.5 text-primary" />
                      Workspace
                    </div>
                  </div>
                </div>

                {/* Compact Mini Note Card */}
                <div
                  className="min-w-0 border border-border bg-card px-3.5 py-2.5 flex flex-col justify-between gap-2.5 transition-all"
                  style={previewCardStyle}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <span className="inline-flex items-center px-1.5 py-px rounded bg-primary/10 border border-primary/25 text-primary text-[8.5px] font-mono uppercase tracking-wider font-semibold">
                        {draftDesign.cardStyle}
                      </span>
                      <h4 className="text-sm font-bold tracking-tight text-foreground leading-snug truncate">
                        How your study notes look
                      </h4>
                    </div>
                    <span
                      className="px-2.5 py-1 text-[10px] font-semibold bg-primary text-primary-foreground shrink-0"
                      style={{ borderRadius: `${Math.max(2, draftDesign.radiusPx - 2)}px` }}
                    >
                      Share
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-foreground/15" />
                    <div className="h-1.5 w-3/4 rounded-full bg-primary/45" />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-muted border border-border text-[9.5px] font-mono text-muted-foreground">
                        {draftDesign.accentHex}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-muted border border-border text-[9.5px] font-mono text-muted-foreground capitalize">
                        {draftDesign.pattern}
                      </span>
                    </div>
                    <span className="text-[9.5px] font-mono text-muted-foreground capitalize">
                      {draftDesign.font} · {draftDesign.radiusPx}px
                    </span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="preview-expanded"
                initial={{ opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                className="relative z-10 space-y-3"
              >
                {/* Inline Device Switcher Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-card/90 border border-border backdrop-blur-sm">
                  <StretchTabs<"desktop" | "tablet" | "mobile">
                    size="xs"
                    value={previewDevice}
                    onValueChange={setPreviewDevice}
                    ariaLabel="Preview device viewport"
                    items={[
                      { id: "desktop", label: "Desktop", icon: Monitor },
                      { id: "tablet", label: "Tablet", icon: Tablet },
                      { id: "mobile", label: "Mobile", icon: Smartphone },
                    ]}
                  />
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {draftDesign.accentHex} · {draftDesign.cardStyle} · {draftDesign.surface} · {draftDesign.radiusPx}px
                  </span>
                </div>

                {/* Inline Morphed Workspace Frame */}
                <div className="flex justify-center">
                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 280, damping: 28 }}
                    style={{
                      width:
                        previewDevice === "mobile"
                          ? "340px"
                          : previewDevice === "tablet"
                            ? "580px"
                            : "100%",
                    }}
                    className="max-w-full rounded-xl overflow-hidden border border-border bg-background flex min-h-[290px] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)]"
                  >
                    {previewDevice !== "mobile" && (
                      <aside className="w-[178px] shrink-0 bg-sidebar-background border-r border-border p-3 flex flex-col justify-between">
                        <div className="space-y-3.5">
                          <BrandLogo
                            size="sm"
                            forceDarkSurface={effectivePreviewIsDark}
                            configOverride={draftBrand}
                          />
                          <div className="space-y-1">
                            <div
                              className="h-7 px-2.5 flex items-center gap-1.5 text-[11px] font-semibold bg-primary text-primary-foreground"
                              style={{ borderRadius: `${Math.max(4, draftDesign.radiusPx - 2)}px` }}
                            >
                              <Play className="w-3 h-3 fill-current" />
                              New Note
                            </div>
                            <div
                              className="h-7 px-2.5 flex items-center gap-1.5 text-[11px] font-semibold bg-card border border-border text-foreground"
                              style={{ borderRadius: `${Math.max(4, draftDesign.radiusPx - 2)}px` }}
                            >
                              <BookOpen className="w-3 h-3 text-primary" />
                              Workspace
                            </div>
                          </div>
                          <div className="pt-2.5 border-t border-border space-y-1.5">
                            {["System Design", "React Hooks", "SQL Indexing"].map((title, i) => (
                              <div
                                key={title}
                                className={cn(
                                  "px-2 py-1 border text-[10px] font-medium truncate",
                                  i === 0
                                    ? "bg-card border-border text-foreground"
                                    : "border-transparent text-muted-foreground"
                                )}
                                style={{ borderRadius: `${Math.max(4, draftDesign.radiusPx - 4)}px` }}
                              >
                                {title}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-border">
                          <span className="text-[10px] font-mono text-muted-foreground">Account</span>
                          <span className="w-2 h-2 rounded-full bg-primary" />
                        </div>
                      </aside>
                    )}

                    <div className="flex-1 min-w-0 p-3.5 flex flex-col gap-3">
                      {previewDevice === "mobile" && (
                        <div className="flex items-center justify-between pb-2 border-b border-border">
                          <BrandLogo
                            size="sm"
                            forceDarkSurface={effectivePreviewIsDark}
                            configOverride={draftBrand}
                          />
                          <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary text-[9px] font-mono uppercase font-semibold">
                            Mobile
                          </span>
                        </div>
                      )}

                      <div
                        className="flex items-center justify-between gap-2 p-2 border border-border bg-card"
                        style={previewCardStyle}
                      >
                        <div className="flex items-center gap-1 p-0.5 bg-muted/60 border border-border rounded-md">
                          <span className="px-2.5 py-1 rounded bg-card border border-border text-[10.5px] font-semibold text-foreground relative">
                            Notes
                            <span className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full bg-primary" />
                          </span>
                          <span className="px-2 py-1 text-[10.5px] text-muted-foreground">Ask AI</span>
                        </div>
                        <div
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-primary-foreground text-[10.5px] font-semibold"
                          style={{ borderRadius: `${Math.max(4, draftDesign.radiusPx - 2)}px` }}
                        >
                          <Share2 className="w-3 h-3" />
                          Share
                        </div>
                      </div>

                      <div
                        className="flex-1 p-4 border border-border bg-card space-y-3"
                        style={previewCardStyle}
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                          <h4 className="text-base font-bold tracking-tight text-foreground truncate">
                            Study Notes Preview
                          </h4>
                          <span className="text-[10px] font-mono uppercase text-primary font-semibold shrink-0">
                            {draftDesign.font}
                          </span>
                        </div>
                        <div className="space-y-2 text-xs text-foreground/85">
                          <p className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                            All edits preview live right here inside Settings.
                          </p>
                          <p className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                            Try switching Desktop, Tablet, and Mobile above.
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5 pt-2">
                          <div
                            className="p-2.5 border border-border bg-muted/35 space-y-1"
                            style={{ borderRadius: `${Math.max(4, draftDesign.radiusPx - 2)}px` }}
                          >
                            <p className="text-[9px] font-mono uppercase text-primary font-semibold">Flashcard</p>
                            <p className="text-[11px] font-semibold text-foreground leading-snug">
                              Ready to study?
                            </p>
                          </div>
                          <div
                            className="p-2.5 border border-border bg-muted/35 space-y-1.5"
                            style={{ borderRadius: `${Math.max(4, draftDesign.radiusPx - 2)}px` }}
                          >
                            <p className="text-[9px] font-mono uppercase text-muted-foreground font-semibold">Palette</p>
                            <div className="flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-background border border-border" />
                              <span className="w-4 h-4 rounded-full bg-card border border-border" />
                              <span className="w-4 h-4 rounded-full bg-foreground border border-border" />
                              <span className="w-4 h-4 rounded-full bg-primary" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* COMPACT EXTENSIBLE CUSTOMIZATION HUB (click any module to open its full studio modal!) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Customize Modules
          </span>
          <button
            type="button"
            onClick={() => openModule("theme")}
            className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Open full studio
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {(
            [
              {
                id: "theme" as StudioTab,
                icon: draftMode === "light" ? Sun : draftMode === "dark" ? Moon : Monitor,
                title: "Atmosphere",
                subtitle: "Light, dark, or OS auto",
                pill: draftMode,
                stage: (
                  <div className="relative h-full w-full overflow-hidden">
                    {draftMode === "light" && (
                      <div
                        className="absolute inset-0 flex items-center justify-between px-4"
                        style={{ background: "linear-gradient(135deg, #fbf9f4 0%, #ede6d8 100%)" }}
                      >
                        <div className="space-y-1.5">
                          <div className="h-2 w-14 rounded-full bg-neutral-900/25" />
                          <div className="h-1.5 w-9 rounded-full bg-neutral-900/15" />
                        </div>
                        <span className="w-8 h-8 rounded-full bg-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.75)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-45" />
                      </div>
                    )}
                    {draftMode === "dark" && (
                      <div
                        className="absolute inset-0 flex items-center justify-between px-4"
                        style={{ background: "linear-gradient(135deg, #1a1e26 0%, #0d0f14 100%)" }}
                      >
                        <div className="space-y-1.5">
                          <div className="h-2 w-14 rounded-full bg-white/30" />
                          <div className="h-1.5 w-9 rounded-full bg-white/15" />
                        </div>
                        <span className="relative w-7 h-7 rounded-full bg-slate-200 shadow-[0_0_20px_rgba(226,232,240,0.35)] transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-105">
                          <span className="absolute -top-0.5 -right-0.5 w-5.5 h-5.5 rounded-full bg-[#151820]" />
                        </span>
                      </div>
                    )}
                    {draftMode === "system" && (
                      <div className="absolute inset-0 flex">
                        <div className="w-1/2 h-full bg-[#f4efe6] flex items-center justify-center">
                          <span className="w-6 h-6 rounded-full bg-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.65)] transition-transform duration-300 group-hover:scale-110" />
                        </div>
                        <div className="w-1/2 h-full bg-[#11141a] flex items-center justify-center">
                          <span className="relative w-5.5 h-5.5 rounded-full bg-slate-200 transition-transform duration-300 group-hover:scale-110">
                            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#11141a]" />
                          </span>
                        </div>
                        <span className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-primary/80" />
                      </div>
                    )}
                  </div>
                ),
              },
              {
                id: "colors" as StudioTab,
                icon: Palette,
                title: "Colors & Ink",
                subtitle: "Orbit wheel & ink wells",
                pill: draftDesign.accentHex,
                stage: (
                  <div
                    className="relative h-full w-full overflow-hidden flex items-center justify-center gap-3 px-4"
                    style={{
                      background: `radial-gradient(circle at 50% 60%, ${draftDesign.accentHex}2e 0%, hsl(var(--muted) / 0.45) 75%)`,
                    }}
                  >
                    <div className="flex items-center -space-x-2 transition-transform duration-300 group-hover:scale-105">
                      {["#E11D48", "#D97706", "#16A34A", "#0284C7", "#7C3AED"].map((c, idx) => (
                        <span
                          key={c}
                          className="w-5 h-5 rounded-full border-2 border-card shadow-sm transition-transform duration-300"
                          style={{
                            backgroundColor: c,
                            transform: `translateY(${idx % 2 === 0 ? "-2px" : "2px"})`,
                          }}
                        />
                      ))}
                    </div>
                    <span
                      className="w-10 h-10 rounded-full border-2 border-white/35 shadow-[0_6px_18px_-4px_rgba(0,0,0,0.5)] flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shrink-0"
                      style={{ backgroundColor: draftDesign.accentHex }}
                    >
                      <Palette className="w-4 h-4 text-white drop-shadow" />
                    </span>
                  </div>
                ),
              },
              {
                id: "surface" as StudioTab,
                icon: Layers,
                title: "Surface & Texture",
                subtitle: "Cards, mood & pattern",
                pill: `${draftDesign.cardStyle} · ${draftDesign.pattern}`,
                stage: (
                  <div className="relative h-full w-full overflow-hidden bg-background flex items-center justify-center px-5">
                    {draftDesign.pattern !== "none" && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          ...activePatternStyle,
                          opacity: (draftDesign.patternOpacity / 100) * 0.85,
                        }}
                      />
                    )}
                    <div
                      className="relative z-10 w-full max-w-[168px] h-11 px-3 flex items-center justify-between border border-border bg-card transition-transform duration-300 group-hover:-translate-y-1"
                      style={previewCardStyle}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: draftDesign.accentHex }}
                        />
                        <span className="h-1.5 w-14 rounded-full bg-foreground/30" />
                      </div>
                      <span className="text-[8.5px] font-mono uppercase text-muted-foreground">
                        {draftDesign.surface}
                      </span>
                    </div>
                  </div>
                ),
              },
              {
                id: "layout" as StudioTab,
                icon: SlidersHorizontal,
                title: "Layout & Type",
                subtitle: "Radius, font & rhythm",
                pill: `${draftDesign.radiusPx}px · ${draftDesign.font}`,
                stage: (
                  <div className="relative h-full w-full overflow-hidden bg-muted/30 flex items-center justify-between px-5 gap-3">
                    <span
                      className={cn(
                        "text-4xl font-bold leading-none text-foreground transition-transform duration-300 group-hover:scale-105",
                        draftDesign.font === "editorial"
                          ? "font-serif italic font-normal"
                          : draftDesign.font === "mono"
                            ? "font-mono text-3xl"
                            : draftDesign.font === "system"
                              ? "font-sans"
                              : "font-sans"
                      )}
                    >
                      Aa
                    </span>
                    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                      <span className="absolute inset-0 border border-dashed border-muted-foreground/30" />
                      <div
                        className="w-full h-full bg-primary/15 border-2 border-primary flex items-center justify-center transition-all duration-300 group-hover:scale-105"
                        style={{ borderRadius: `${draftDesign.radiusPx}px` }}
                      >
                        <span className="text-[10px] font-mono font-bold text-primary tabular-nums">
                          {draftDesign.radiusPx}
                        </span>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: "logo" as StudioTab,
                icon: Sparkles,
                title: "Brand Logo",
                subtitle: "Radial mark & wordmark",
                pill: draftBrand.markStyle,
                stage: (
                  <div className="relative h-full w-full overflow-hidden bg-background flex items-center justify-center px-3">
                    <span className="pointer-events-none absolute top-2 left-2 w-2 h-2 border-t border-l border-muted-foreground/35" />
                    <span className="pointer-events-none absolute top-2 right-2 w-2 h-2 border-t border-r border-muted-foreground/35" />
                    <span className="pointer-events-none absolute bottom-2 left-2 w-2 h-2 border-b border-l border-muted-foreground/35" />
                    <span className="pointer-events-none absolute bottom-2 right-2 w-2 h-2 border-b border-r border-muted-foreground/35" />
                    <div className="transition-transform duration-300 group-hover:scale-105">
                      <BrandLogo
                        size="sm"
                        forceDarkSurface={effectivePreviewIsDark}
                        configOverride={draftBrand}
                      />
                    </div>
                  </div>
                ),
              },
              {
                id: "saved" as StudioTab,
                icon: Bookmark,
                title: "Saved Themes",
                subtitle: "Preview, edit & apply",
                pill: `${savedThemes.length} saved`,
                stage: (
                  <div className="relative h-full w-full overflow-hidden bg-muted/25 flex items-center justify-center px-4">
                    {savedThemes.length === 0 ? (
                      <div className="flex items-center gap-2 text-muted-foreground/70 text-[10.5px] font-mono">
                        <BookmarkPlus className="w-4 h-4 text-primary/70" />
                        <span>Empty collection</span>
                      </div>
                    ) : (
                      <div className="relative w-32 h-11 flex items-center justify-center">
                        {savedThemes.slice(0, 3).map((st, idx) => {
                          const sd = { ...DEFAULT_DESIGN_CONFIG, ...st.design };
                          const offset = (idx - (Math.min(3, savedThemes.length) - 1) / 2) * 18;
                          const rot = (idx - (Math.min(3, savedThemes.length) - 1) / 2) * 7;
                          return (
                            <span
                              key={st.id}
                              style={{
                                backgroundColor: sd.customCardHex || (st.mode === "light" ? "#fafaf8" : "#151820"),
                                borderColor: sd.accentHex,
                                transform: `translateX(${offset}px) rotate(${rot}deg)`,
                                zIndex: 3 - idx,
                              }}
                              className="absolute w-16 h-10 rounded-lg border-2 shadow-md flex flex-col justify-between p-1.5 transition-transform duration-300 group-hover:scale-105"
                            >
                              <span
                                className="w-3 h-1.5 rounded-full"
                                style={{ backgroundColor: sd.accentHex }}
                              />
                              <span className="h-1 w-full rounded-full bg-current opacity-20" />
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ),
              },
            ]
          ).map((mod) => {
            const Icon = mod.icon;
            return (
              <motion.button
                key={mod.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                onClick={() => openModule(mod.id)}
                className="group surface-card rounded-2xl overflow-hidden text-left flex flex-col border border-border hover:border-primary/55 transition-colors cursor-pointer"
              >
                {/* Live Miniature Visual Stage */}
                <div className="h-[80px] w-full border-b border-border/80 relative overflow-hidden">
                  {mod.stage}
                </div>

                {/* Clean Compact Footer */}
                <div className="px-3.5 py-3 bg-card flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 transition-transform duration-300 group-hover:scale-105">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-foreground leading-tight truncate">
                        {mod.title}
                      </p>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-0.5 truncate">
                        {mod.pill}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* CLEAN FULL STUDIO MODAL (all rich tactile controls live comfortably inside!) */}
      <Dialog open={studioModalOpen} onOpenChange={setStudioModalOpen}>
        <DialogContent className="max-w-3xl max-h-[88vh] p-0 overflow-hidden bg-card border-border flex flex-col">
          <div className="px-5 pt-4 pb-3 border-b border-border bg-muted/25 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-3 pr-6">
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Appearance Studio
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Changes preview live in the card behind this dialog until you click Save Theme.
                </DialogDescription>
              </div>
              {isDirty && (
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-mono uppercase font-semibold shrink-0">
                  Draft
                </span>
              )}
            </div>

            <StretchTabs
              fullWidth
              size="sm"
              showAccentBar
              value={tab}
              onValueChange={changeTab}
              ariaLabel="Appearance studio sections"
              items={STUDIO_TABS.map((item) => ({
                id: item.id,
                label: item.label,
                icon: item.icon,
                badge:
                  item.id === "saved" && savedThemes.length > 0 ? (
                    <span className="ml-0.5 px-1.5 py-px rounded-full bg-primary/15 text-primary text-[9.5px] font-mono tabular-nums">
                      {savedThemes.length}
                    </span>
                  ) : undefined,
              }))}
            />
          </div>

          <div className="flex-1 overflow-y-auto thin-scrollbar p-5 sm:p-6 overflow-x-clip">
            <StretchTabPanel panelKey={tab} direction={tabDir}>
        {tab === "theme" && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Atmosphere
              </Label>
              <SolarModeSwitcher value={draftMode} onChange={setDraftMode} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground">
                Tweak your orbit colors, tactile surfaces, geometry, or logo mark — then hit <strong>Save Theme</strong>.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRandomizeDraft}
                  className="h-8 px-3 text-xs gap-1.5 rounded-full"
                >
                  <Dices className="w-3.5 h-3.5 text-primary" />
                  Mix
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => changeTab("saved")}
                  className="h-8 px-3 text-xs gap-1.5 rounded-full"
                >
                  <Bookmark className="w-3.5 h-3.5 text-primary" />
                  Saved ({savedThemes.length})
                </Button>
              </div>
            </div>
          </div>
        )}

        {tab === "colors" && (
          <div className="space-y-6">
            <RadialColorOrbit
              colors={QUICK_COLORS}
              activeHex={draftDesign.accentHex}
              hexDraft={hexDraft}
              onSelectHex={applyHex}
            />

            <div className="space-y-3 pt-5 border-t border-border">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Surface Ink Wells
                </Label>
                {(draftDesign.customBgHex || draftDesign.customCardHex || draftDesign.customTextHex) && (
                  <button
                    type="button"
                    onClick={() => updateDraftDesign({ customBgHex: "", customCardHex: "", customTextHex: "" })}
                    className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    Reset to Auto
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {customColorFields.map((field) => {
                  const current = draftDesign[field.key];
                  return (
                    <label
                      key={field.key}
                      className="group relative rounded-2xl overflow-hidden border border-border hover:border-primary/50 transition-all cursor-pointer flex flex-col"
                    >
                      <input
                        type="color"
                        value={current || field.fallback}
                        onChange={(e) => updateDraftDesign({ [field.key]: e.target.value.toUpperCase() })}
                        className="sr-only"
                      />
                      <div
                        className="h-14 w-full flex items-end justify-between p-2.5 border-b border-border/60"
                        style={{ backgroundColor: current || field.fallback }}
                      >
                        <span
                          className="text-lg font-serif italic leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                          style={{
                            color: field.key === "customTextHex" ? (effectivePreviewIsDark ? "#111" : "#fff") : draftDesign.customTextHex || (effectivePreviewIsDark ? "#f4f4f5" : "#18181b"),
                          }}
                        >
                          Aa
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-black/55 text-[9.5px] font-mono text-white backdrop-blur-sm">
                          {current || "AUTO"}
                        </span>
                      </div>
                      <div className="px-3 py-2 bg-card flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">{field.label}</span>
                        <span className="text-[10px] font-mono text-muted-foreground group-hover:text-primary transition-colors">
                          Pick
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === "surface" && (
          <div className="space-y-6">
            <div className="space-y-3">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Square className="w-3.5 h-3.5" />
                Card Elevation
              </Label>
              <SpecimenCardStylePicker
                value={draftDesign.cardStyle || "bordered"}
                onChange={(cardStyle) => updateDraftDesign({ cardStyle })}
              />
            </div>

            <div className="space-y-3 pt-5 border-t border-border">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Tonal Mood Strip
              </Label>
              <PantoneMoodStrip
                value={draftDesign.surface}
                accentHex={draftDesign.accentHex}
                onChange={(surface) =>
                  updateDraftDesign({
                    surface,
                    ...(surface === "tinted" ? { useCustomAccent: true } : {}),
                  })
                }
              />
            </div>

            <div className="space-y-3 pt-5 border-t border-border">
              <div className="flex items-center justify-between gap-4">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Grid3X3 className="w-3.5 h-3.5" />
                  Background Texture
                </Label>
                <div className="flex items-center gap-2.5 w-44">
                  <span className="text-[10.5px] font-mono text-muted-foreground tabular-nums w-8 text-right">
                    {draftDesign.patternOpacity}%
                  </span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={draftDesign.patternOpacity}
                    disabled={draftDesign.pattern === "none"}
                    onChange={(e) => updateDraftDesign({ patternOpacity: Number(e.target.value) })}
                    className="w-full accent-primary cursor-pointer disabled:opacity-40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {PATTERNS.map((p) => {
                  const active = draftDesign.pattern === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateDraftDesign({ pattern: p.id })}
                      className={cn(
                        "flex flex-col gap-1.5 p-1.5 rounded-2xl border transition-all cursor-pointer",
                        active
                          ? "border-primary bg-primary/[0.06] ring-1 ring-primary/25"
                          : "border-border bg-background hover:border-primary/40"
                      )}
                    >
                      <div
                        className="w-full h-12 rounded-xl border border-border/60 bg-muted/35"
                        style={{
                          ...p.previewStyle,
                          opacity: p.id === "none" ? 1 : 0.35 + (draftDesign.patternOpacity / 100) * 0.65,
                        }}
                      />
                      <span className={cn("text-[10.5px] font-semibold text-center leading-none pb-1", active ? "text-primary" : "text-muted-foreground")}>
                        {p.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === "layout" && (
          <div className="space-y-6">
            <RadiusMorphScrubber
              radiusPx={draftDesign.radiusPx}
              onChange={(radiusPx) => updateDraftDesign({ radiusPx })}
            />

            <div className="space-y-3 pt-5 border-t border-border">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5" />
                Type Foundry
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {FONTS.map((f) => {
                  const active = draftDesign.font === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateDraftDesign({ font: f.id })}
                      className={cn(
                        "flex flex-col items-start justify-between h-24 p-3.5 rounded-2xl border transition-all cursor-pointer text-left",
                        active
                          ? "border-primary bg-primary/[0.06] ring-1 ring-primary/20 text-primary"
                          : "border-border bg-background text-foreground hover:border-primary/40"
                      )}
                    >
                      <span className={cn("text-3xl leading-none font-bold", f.cls)}>{f.sample}</span>
                      <div className="flex items-center justify-between w-full">
                        <span className="text-[11px] font-semibold">{f.label}</span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-5 border-t border-border">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Spatial Rhythm
              </Label>
              <DensitySkeletonPicker
                value={draftDesign.density}
                onChange={(density) => updateDraftDesign({ density })}
              />
            </div>
          </div>
        )}

        {tab === "logo" && (
          <div className="space-y-6">
            {/* Presets as sleek miniature chips */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {LOGO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateDraftBrand(preset.config)}
                    className="px-3 py-1 rounded-full border border-border bg-background hover:bg-muted hover:border-primary/50 text-xs font-medium text-foreground transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraftBrand(DEFAULT_BRAND_CONFIG)}
                className="h-7 text-xs text-muted-foreground gap-1 rounded-full"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </Button>
            </div>

            {/* Radial Mark Spinner Dial (same playful circular feel as the Share spinner!) */}
            <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Icon Mark Spinner
                </Label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">Show icon</span>
                  <Switch checked={draftBrand.showMark} onCheckedChange={(v) => updateDraftBrand({ showMark: v })} />
                </div>
              </div>
              <RadialMarkDial
                styles={MARK_STYLES}
                value={draftBrand.markStyle}
                brandName={draftBrand.name}
                disabled={!draftBrand.showMark}
                onChange={(markStyle) => updateDraftBrand({ markStyle })}
              />
            </div>

            {/* Wordmark & Tagline inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="studio-brand-name" className="text-xs font-semibold">Brand Name</Label>
                <Input
                  id="studio-brand-name"
                  value={draftBrand.name}
                  onChange={(e) => updateDraftBrand({ name: e.target.value })}
                  placeholder="ScriptMind"
                  maxLength={24}
                  className="h-9 text-sm bg-background border-border rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="studio-brand-tagline" className="text-xs font-semibold">Tagline</Label>
                  <Switch checked={draftBrand.showTagline} onCheckedChange={(v) => updateDraftBrand({ showTagline: v })} />
                </div>
                <Input
                  id="studio-brand-tagline"
                  value={draftBrand.tagline}
                  onChange={(e) => updateDraftBrand({ tagline: e.target.value })}
                  placeholder="STUDY STUDIO"
                  maxLength={24}
                  disabled={!draftBrand.showTagline}
                  className="h-9 text-xs font-mono uppercase bg-background border-border rounded-xl"
                />
              </div>
            </div>

            {/* Clean StretchTabs instead of 3 stacked button boxes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-border">
              <div className="space-y-2">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Shape</Label>
                <StretchTabs<BrandMarkShape>
                  fullWidth
                  size="xs"
                  value={draftBrand.markShape}
                  onValueChange={(markShape) => updateDraftBrand({ markShape })}
                  items={MARK_SHAPES.map((s) => ({ id: s.id, label: s.label }))}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Text Style</Label>
                <StretchTabs<BrandTextStyle>
                  fullWidth
                  size="xs"
                  value={draftBrand.textStyle}
                  onValueChange={(textStyle) => updateDraftBrand({ textStyle })}
                  items={TEXT_STYLES.map((t) => ({ id: t.id, label: t.label }))}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Color</Label>
                <StretchTabs<BrandColorMode>
                  fullWidth
                  size="xs"
                  value={draftBrand.colorMode}
                  onValueChange={(colorMode) => updateDraftBrand({ colorMode })}
                  items={COLOR_MODES.map((c) => ({ id: c.id, label: c.label }))}
                />
              </div>
            </div>
          </div>
        )}

        {tab === "saved" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-foreground">Saved Theme Collection</p>
                <p className="text-[11px] text-muted-foreground">
                  Preview any saved design or apply it across your workspace in one click.
                </p>
              </div>
              <span className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-0.5 rounded bg-muted border border-border tabular-nums">
                {savedThemes.length} saved
              </span>
            </div>

            {savedThemes.length === 0 ? (
              <div className="py-12 px-6 text-center rounded-xl border border-dashed border-border bg-muted/20 space-y-2.5">
                <div className="w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center mx-auto text-muted-foreground">
                  <Bookmark className="w-4 h-4" />
                </div>
                <p className="text-sm font-semibold text-foreground">No saved themes yet</p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Customize your colors, surface, pattern, layout, or logo — then click <strong>Save Theme</strong> and give it a name.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedThemes.map((t) => {
                  const td = { ...DEFAULT_DESIGN_CONFIG, ...t.design };
                  const tb = { ...DEFAULT_BRAND_CONFIG, ...t.brand };
                  const isDarkTheme =
                    t.mode === "dark" ||
                    (t.mode === "system" &&
                      typeof window !== "undefined" &&
                      window.matchMedia("(prefers-color-scheme: dark)").matches);
                  const bgColor = td.customBgHex || (isDarkTheme ? "#101216" : "#FAFAF8");
                  const cardColor = td.customCardHex || (isDarkTheme ? "#171A21" : "#FFFFFF");
                  const inkColor = td.customTextHex || (isDarkTheme ? "#F2F1EC" : "#161A24");
                  const patStyle = PATTERNS.find((p) => p.id === td.pattern)?.previewStyle || {};

                  return (
                    <div
                      key={t.id}
                      className={cn(
                        "rounded-xl border bg-background overflow-hidden flex flex-col transition-colors hover:border-primary/45",
                        editingThemeId === t.id ? "border-primary ring-1 ring-primary/30" : "border-border"
                      )}
                    >
                      {/* Compact Miniature Visual Preview */}
                      <div
                        className="relative h-20 p-2.5 overflow-hidden border-b border-border flex items-stretch gap-2"
                        style={{ backgroundColor: bgColor, color: inkColor }}
                      >
                        {td.pattern !== "none" && (
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{ ...patStyle, opacity: (td.patternOpacity / 100) * 0.65 }}
                          />
                        )}
                        {/* Mini sidebar */}
                        <div
                          className="relative z-10 w-14 p-1.5 flex flex-col justify-between border overflow-hidden"
                          style={{
                            backgroundColor: isDarkTheme ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)",
                            borderColor: isDarkTheme ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.09)",
                            borderRadius: `${Math.min(12, td.radiusPx)}px`,
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <span
                              className="w-2.5 h-2.5 rounded shrink-0"
                              style={{ backgroundColor: td.accentHex }}
                            />
                            <span className="h-1 flex-1 rounded-full" style={{ backgroundColor: inkColor, opacity: 0.7 }} />
                          </div>
                          <div
                            className="h-2.5 w-full"
                            style={{
                              backgroundColor: td.accentHex,
                              borderRadius: `${Math.max(2, Math.min(8, td.radiusPx - 2))}px`,
                            }}
                          />
                          <div className="h-1 w-4/5 rounded-full" style={{ backgroundColor: inkColor, opacity: 0.25 }} />
                        </div>

                        {/* Mini card */}
                        <div
                          className="relative z-10 flex-1 p-2 flex flex-col justify-between border overflow-hidden"
                          style={{
                            backgroundColor: cardColor,
                            borderColor: isDarkTheme ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                            borderRadius: `${Math.min(14, td.radiusPx)}px`,
                            boxShadow:
                              td.cardStyle === "brutalist"
                                ? `2px 2px 0 0 ${inkColor}`
                                : td.cardStyle === "elevated"
                                  ? "0 6px 14px -6px rgba(0,0,0,0.4)"
                                  : "none",
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-bold truncate" style={{ color: inkColor }}>
                              {tb.name || "ScriptMind"}
                            </span>
                            <span
                              className="px-1.5 py-0.5 text-[7.5px] font-mono uppercase text-white rounded shrink-0"
                              style={{ backgroundColor: td.accentHex }}
                            >
                              {td.cardStyle}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-1 w-full rounded-full" style={{ backgroundColor: inkColor, opacity: 0.2 }} />
                            <div className="h-1 w-3/4 rounded-full" style={{ backgroundColor: td.accentHex, opacity: 0.55 }} />
                          </div>
                        </div>
                      </div>

                      {/* Metadata & Actions */}
                      <div className="p-3.5 space-y-3 bg-card">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-foreground truncate">{t.name}</h4>
                            <p className="text-[10.5px] font-mono text-muted-foreground capitalize mt-0.5">
                              {t.mode} · {td.pattern} · {td.radiusPx}px · {td.font}
                            </p>
                          </div>
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0 mt-0.5"
                            style={{ backgroundColor: td.accentHex }}
                            title={td.accentHex}
                          />
                        </div>

                        <div className="flex items-center gap-1.5 pt-2 border-t border-border">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1 h-8 px-2 text-xs rounded-lg"
                            onClick={() => {
                              setDraftMode(t.mode);
                              setDraftDesign(td);
                              setDraftBrand(tb);
                              setHexDraft(td.accentHex);
                              setEditingThemeId(null);
                              setEditingThemeName("");
                              toast({ title: "Loaded into preview", description: `Previewing "${t.name}".` });
                            }}
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Preview
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1 h-8 px-2 text-xs rounded-lg"
                            onClick={() => {
                              setDraftMode(t.mode);
                              setDraftDesign(td);
                              setDraftBrand(tb);
                              setHexDraft(td.accentHex);
                              setEditingThemeId(t.id);
                              setEditingThemeName(t.name);
                              setNewThemeName(t.name);
                              changeTab("colors");
                              toast({
                                title: `Editing "${t.name}"`,
                                description: "Make your changes, then click Update Theme.",
                              });
                            }}
                          >
                            <Pencil className="w-3 h-3 mr-1" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            className="flex-1 h-8 px-2 text-xs rounded-lg"
                            onClick={() => {
                              setDraftMode(t.mode);
                              setDraftDesign(td);
                              setDraftBrand(tb);
                              setHexDraft(td.accentHex);
                              setEditingThemeId(null);
                              setEditingThemeName("");
                              setMode(t.mode);
                              setPendingTheme(t.mode);
                              updateDesign(td);
                              updateBrand(tb);
                              onSaveAppearance({
                                theme_mode: t.mode,
                                design_config: td,
                                brand_config: tb,
                              });
                              toast({ title: "Theme applied", description: `"${t.name}" is now active across the app.` });
                            }}
                          >
                            <Check className="w-3 h-3 mr-1" />
                            Apply
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${t.name}`}
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                            onClick={() => {
                              if (editingThemeId === t.id) {
                                setEditingThemeId(null);
                                setEditingThemeName("");
                              }
                              const next = deleteSavedTheme(t.id);
                              onSaveAppearance({ saved_themes: next });
                              toast({ title: "Theme deleted", description: `Removed "${t.name}" from your collection.` });
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
            </StretchTabPanel>
          </div>

          <div className="px-5 py-3 border-t border-border bg-muted/25 flex items-center justify-between gap-3 shrink-0">
            <span className="text-[11px] font-mono text-muted-foreground truncate">
              {isDirty ? "Draft changes ready — save from the Appearance page" : "Matches live theme"}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {isDirty && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setStudioModalOpen(false);
                    handleOpenSaveDialog();
                  }}
                  className="h-8 px-3.5 text-xs gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {editingThemeId ? "Update Theme" : "Save Theme"}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStudioModalOpen(false)}
                className="h-8 px-4 text-xs"
              >
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* STICKY COMMIT BAR — ONLY APPLIES TO WHOLE APP ON CLICK */}
      <div
        className={cn(
          "sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 px-5 py-3 rounded-xl border transition-all",
          isDirty || editingThemeId
            ? "bg-card border-primary/50 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.45)]"
            : "bg-card border-border"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={cn(
              "w-2 h-2 rounded-full shrink-0",
              editingThemeId ? "bg-primary" : isDirty ? "bg-amber-500" : "bg-emerald-500"
            )}
          />
          <p className="text-xs font-medium text-foreground truncate">
            {editingThemeId
              ? `Editing "${editingThemeName}" — click Update Theme to save your changes.`
              : isDirty
                ? "Previewing draft changes — click Save Theme to apply across the whole app."
                : "Live app matches your saved theme."}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(isDirty || editingThemeId) && (
            <Button type="button" variant="ghost" size="sm" className="h-8 text-xs" onClick={handleRevert}>
              {editingThemeId ? "Cancel" : "Discard"}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={handleOpenSaveDialog}
            disabled={savingAppearance || (!isDirty && !editingThemeId)}
            className="h-8 px-4 rounded-lg text-xs font-semibold gap-1.5"
          >
            {savingAppearance ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {editingThemeId ? "Update Theme" : "Save Theme"}
          </Button>
        </div>
      </div>

      {/* SAVE THEME POPUP DIALOG */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              {editingThemeId ? (
                <>
                  <Pencil className="w-4 h-4 text-primary" />
                  Update Saved Theme
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4 text-primary" />
                  Save &amp; Apply Theme
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {editingThemeId
                ? `Update "${editingThemeName}" with your new changes, or save it as a new copy.`
                : "Give your custom design a name to keep it in your library, or apply it right away."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Compact draft snapshot */}
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-muted/40 border border-border text-[11px] font-mono text-muted-foreground">
              <span
                className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                style={{ backgroundColor: draftDesign.accentHex }}
              />
              <span className="text-foreground font-semibold">{draftDesign.accentHex}</span>
              <span>·</span>
              <span className="capitalize">{draftMode}</span>
              <span>·</span>
              <span className="capitalize">{draftDesign.cardStyle}</span>
              <span>·</span>
              <span className="capitalize">{draftDesign.pattern}</span>
              <span>·</span>
              <span>{draftDesign.radiusPx}px</span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="popup-theme-name" className="text-xs font-semibold">
                Theme Name
              </Label>
              <Input
                id="popup-theme-name"
                value={newThemeName}
                onChange={(e) => setNewThemeName(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" &&
                  (editingThemeId ? handleUpdateExistingTheme() : handleApplyAndSaveToLibrary())
                }
                placeholder="e.g. Midnight Mint, Warm Study, Neon Desk"
                maxLength={32}
                autoFocus
                className="h-10 text-sm bg-background border-border rounded-lg"
              />
            </div>

            {editingThemeId ? (
              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleApplyAndSaveToLibrary}
                  disabled={!newThemeName.trim()}
                  className="flex-1 h-9 text-xs font-semibold rounded-lg gap-1.5"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Save as New
                </Button>
                <Button
                  type="button"
                  onClick={handleUpdateExistingTheme}
                  disabled={!newThemeName.trim()}
                  className="flex-1 h-9 text-xs font-semibold rounded-lg gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  Update &amp; Apply
                </Button>
              </div>
            ) : (
              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleApplyOnly}
                  className="flex-1 h-9 text-xs font-semibold rounded-lg"
                >
                  Apply Without Saving
                </Button>
                <Button
                  type="button"
                  onClick={handleApplyAndSaveToLibrary}
                  disabled={!newThemeName.trim()}
                  className="flex-1 h-9 text-xs font-semibold rounded-lg gap-1.5"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Save &amp; Apply
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
};
