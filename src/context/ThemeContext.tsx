import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeVariant = "default" | "forest" | "sunset" | "ocean" | "golden";
export type ThemeMode = "light" | "dark" | "system";

export type BrandMarkStyle = "prism" | "nib" | "orbit" | "monogram" | "bars";
export type BrandTextStyle = "clean" | "editorial" | "mono" | "split";
export type BrandColorMode = "theme" | "monochrome" | "duotone";
export type BrandMarkShape = "rounded" | "circle" | "square" | "minimal";

export type BgPattern = "none" | "dots" | "grid" | "lines" | "cross" | "glow";
export type SurfaceStyle = "neutral" | "warm" | "cool" | "obsidian" | "tinted";
export type FontStyle = "jakarta" | "editorial" | "mono" | "system";
export type UiDensity = "compact" | "comfortable" | "airy";
export type CardStyle = "bordered" | "flat" | "elevated" | "glass" | "brutalist";

export interface BrandConfig {
    name: string;
    tagline: string;
    showMark: boolean;
    showTagline: boolean;
    markStyle: BrandMarkStyle;
    markShape: BrandMarkShape;
    textStyle: BrandTextStyle;
    colorMode: BrandColorMode;
}

export interface DesignConfig {
    accentHex: string;
    useCustomAccent: boolean;
    /** Optional full manual palette overrides (empty string = auto) */
    customBgHex: string;
    customCardHex: string;
    customTextHex: string;
    pattern: BgPattern;
    patternOpacity: number;
    radiusPx: number;
    surface: SurfaceStyle;
    font: FontStyle;
    density: UiDensity;
    cardStyle: CardStyle;
    /** Optional live custom CSS injected safely into a dedicated style tag */
    customCss: string;
}

export interface SavedCustomTheme {
    id: string;
    name: string;
    createdAt: string;
    mode: ThemeMode;
    design: DesignConfig;
    brand: BrandConfig;
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
    name: "ScriptMind",
    tagline: "STUDY STUDIO",
    showMark: true,
    showTagline: false,
    markStyle: "prism",
    markShape: "rounded",
    textStyle: "editorial",
    colorMode: "theme",
};

export const DEFAULT_DESIGN_CONFIG: DesignConfig = {
    accentHex: "#DC2626",
    useCustomAccent: false,
    customBgHex: "",
    customCardHex: "",
    customTextHex: "",
    pattern: "none",
    patternOpacity: 40,
    radiusPx: 12,
    surface: "warm",
    font: "jakarta",
    density: "comfortable",
    cardStyle: "bordered",
    customCss: "",
};

const HARMONY_ACCENTS = [
    "#DC2626", "#E11D48", "#EA580C", "#D97706", "#16A34A",
    "#0D9488", "#0284C7", "#2563EB", "#4F46E5", "#7C3AED",
    "#C026D3", "#EC4899",
];

function hexToRgb(hex: string): [number, number, number] | null {
    const cleaned = (hex || "").trim().replace("#", "");
    if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
    return [
        parseInt(cleaned.slice(0, 2), 16),
        parseInt(cleaned.slice(2, 4), 16),
        parseInt(cleaned.slice(4, 6), 16),
    ];
}

function rgbToHslString(r: number, g: number, b: number): { hsl: string; h: number; s: number; l: number } {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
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

    const hd = Math.round(h * 360);
    const sd = Math.round(s * 100);
    const ld = Math.round(l * 100);
    return { hsl: `${hd} ${sd}% ${ld}%`, h: hd, s: sd, l: ld };
}

function getContrastForeground(r: number, g: number, b: number): string {
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? "222 28% 10%" : "0 0% 100%";
}

interface ThemeContextType {
    variant: ThemeVariant;
    setVariant: (variant: ThemeVariant) => void;
    mode: ThemeMode;
    setMode: (mode: ThemeMode) => void;
    brand: BrandConfig;
    updateBrand: (partial: Partial<BrandConfig>) => void;
    resetBrand: () => void;
    design: DesignConfig;
    updateDesign: (partial: Partial<DesignConfig>) => void;
    resetDesign: () => void;
    randomizeDesign: () => void;
    savedThemes: SavedCustomTheme[];
    saveCustomTheme: (name: string, snapshot?: { mode: ThemeMode; design: DesignConfig; brand: BrandConfig }) => SavedCustomTheme[];
    updateSavedTheme: (id: string, name: string, snapshot?: { mode: ThemeMode; design: DesignConfig; brand: BrandConfig }) => SavedCustomTheme[];
    applySavedTheme: (id: string) => void;
    deleteSavedTheme: (id: string) => SavedCustomTheme[];
    setSavedThemesDirect: (themes: SavedCustomTheme[]) => void;
    importThemeJson: (raw: string) => boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const BRAND_STORAGE_KEY = "scriptmind-brand-config";
const DESIGN_STORAGE_KEY = "scriptmind-design-config";
const SAVED_THEMES_KEY = "scriptmind-saved-themes";

function loadJson<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        return { ...fallback, ...JSON.parse(raw) };
    } catch {
        return fallback;
    }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [variant, setVariant] = useState<ThemeVariant>(() => {
        return (localStorage.getItem("theme-variant") as ThemeVariant) || "default";
    });

    const [mode, setMode] = useState<ThemeMode>(() => {
        return (localStorage.getItem("theme-mode") as ThemeMode) || "system";
    });

    const [brand, setBrand] = useState<BrandConfig>(() =>
        loadJson(BRAND_STORAGE_KEY, DEFAULT_BRAND_CONFIG)
    );

    const [design, setDesign] = useState<DesignConfig>(() =>
        loadJson(DESIGN_STORAGE_KEY, DEFAULT_DESIGN_CONFIG)
    );

    const [savedThemes, setSavedThemes] = useState<SavedCustomTheme[]>(() => {
        try {
            const raw = localStorage.getItem(SAVED_THEMES_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        const root = window.document.documentElement;

        root.classList.remove("theme-forest", "theme-sunset", "theme-ocean", "theme-golden", "light", "dark");

        let resolvedMode = mode;
        if (mode === "system") {
            resolvedMode = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        }
        root.classList.add(resolvedMode);

        if (variant !== "default") {
            root.classList.add(`theme-${variant}`);
        }

        root.style.setProperty("--radius", `${Math.max(0, Math.min(24, design.radiusPx))}px`);
        root.style.setProperty("--pattern-opacity", `${(design.patternOpacity / 100) * 0.65}`);

        root.dataset.pattern = design.pattern;
        root.dataset.surface = design.surface;
        root.dataset.font = design.font;
        root.dataset.density = design.density;
        root.dataset.cardStyle = design.cardStyle || "bordered";

        // Clear manual overrides first so switching back cleanly restores defaults
        const clearVars = [
            "--primary", "--ring", "--primary-foreground",
            "--sidebar-primary", "--sidebar-primary-foreground", "--sidebar-ring",
            "--background", "--card", "--popover", "--sidebar-background",
            "--foreground", "--card-foreground", "--popover-foreground", "--sidebar-foreground",
            "--border", "--sidebar-border",
        ];
        clearVars.forEach((v) => root.style.removeProperty(v));

        // 1. Custom Accent
        const accentRgb = hexToRgb(design.accentHex);
        if (design.useCustomAccent && accentRgb) {
            const { hsl, h, s } = rgbToHslString(...accentRgb);
            const fg = getContrastForeground(...accentRgb);
            root.style.setProperty("--primary", hsl);
            root.style.setProperty("--ring", hsl);
            root.style.setProperty("--primary-foreground", fg);
            root.style.setProperty("--sidebar-primary", hsl);
            root.style.setProperty("--sidebar-primary-foreground", fg);
            root.style.setProperty("--sidebar-ring", hsl);

            if (design.surface === "tinted") {
                const tintSat = Math.min(22, Math.max(8, Math.round(s * 0.25)));
                if (resolvedMode === "dark") {
                    root.style.setProperty("--background", `${h} ${tintSat}% 7%`);
                    root.style.setProperty("--card", `${h} ${tintSat}% 10.5%`);
                    root.style.setProperty("--popover", `${h} ${tintSat}% 11.5%`);
                    root.style.setProperty("--sidebar-background", `${h} ${tintSat}% 8.5%`);
                    root.style.setProperty("--border", `${h} ${Math.max(6, tintSat - 4)}% 19%`);
                    root.style.setProperty("--sidebar-border", `${h} ${Math.max(6, tintSat - 4)}% 17%`);
                } else {
                    root.style.setProperty("--background", `${h} ${tintSat + 10}% 97%`);
                    root.style.setProperty("--card", `0 0% 100%`);
                    root.style.setProperty("--sidebar-background", `${h} ${tintSat + 8}% 95%`);
                    root.style.setProperty("--border", `${h} ${Math.max(8, tintSat)}% 86%`);
                    root.style.setProperty("--sidebar-border", `${h} ${Math.max(8, tintSat)}% 86%`);
                }
            }
        }

        // 2. Full manual Background / Card / Text overrides
        const bgRgb = hexToRgb(design.customBgHex);
        if (bgRgb) {
            const { hsl, h, s, l } = rgbToHslString(...bgRgb);
            root.style.setProperty("--background", hsl);
            root.style.setProperty("--sidebar-background", `${h} ${s}% ${Math.max(0, l > 50 ? l - 3 : l + 1.5)}%`);
            root.style.setProperty("--border", `${h} ${Math.max(4, s - 4)}% ${l > 50 ? Math.max(70, l - 12) : Math.min(35, l + 12)}%`);
            root.style.setProperty("--sidebar-border", `${h} ${Math.max(4, s - 4)}% ${l > 50 ? Math.max(70, l - 12) : Math.min(35, l + 10)}%`);
        }

        const cardRgb = hexToRgb(design.customCardHex);
        if (cardRgb) {
            const { hsl } = rgbToHslString(...cardRgb);
            root.style.setProperty("--card", hsl);
            root.style.setProperty("--popover", hsl);
        }

        const textRgb = hexToRgb(design.customTextHex);
        if (textRgb) {
            const { hsl } = rgbToHslString(...textRgb);
            root.style.setProperty("--foreground", hsl);
            root.style.setProperty("--card-foreground", hsl);
            root.style.setProperty("--popover-foreground", hsl);
            root.style.setProperty("--sidebar-foreground", hsl);
        }

        // 3. Live Custom CSS injection
        const styleId = "scriptmind-custom-css";
        let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
        if (design.customCss && design.customCss.trim()) {
            if (!styleEl) {
                styleEl = document.createElement("style");
                styleEl.id = styleId;
                document.head.appendChild(styleEl);
            }
            styleEl.textContent = design.customCss;
        } else if (styleEl) {
            styleEl.textContent = "";
        }

        localStorage.setItem("theme-variant", variant);
        localStorage.setItem("theme-mode", mode);
    }, [variant, mode, design]);

    useEffect(() => {
        try {
            localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(brand));
        } catch {
            // ignore
        }
    }, [brand]);

    useEffect(() => {
        try {
            localStorage.setItem(DESIGN_STORAGE_KEY, JSON.stringify(design));
        } catch {
            // ignore
        }
    }, [design]);

    useEffect(() => {
        try {
            localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(savedThemes));
        } catch {
            // ignore
        }
    }, [savedThemes]);

    const updateBrand = (partial: Partial<BrandConfig>) => {
        setBrand((prev) => ({ ...prev, ...partial }));
    };

    const resetBrand = () => setBrand(DEFAULT_BRAND_CONFIG);

    const updateDesign = (partial: Partial<DesignConfig>) => {
        setDesign((prev) => ({ ...prev, ...partial }));
    };

    const resetDesign = () => {
        setDesign(DEFAULT_DESIGN_CONFIG);
        setVariant("default");
    };

    const randomizeDesign = () => {
        const patterns: BgPattern[] = ["dots", "grid", "lines", "cross", "glow", "none"];
        const surfaces: SurfaceStyle[] = ["neutral", "warm", "cool", "obsidian", "tinted"];
        const cardStyles: CardStyle[] = ["bordered", "flat", "elevated", "glass", "brutalist"];
        const accentHex = HARMONY_ACCENTS[Math.floor(Math.random() * HARMONY_ACCENTS.length)];
        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        const surface = surfaces[Math.floor(Math.random() * surfaces.length)];
        const cardStyle = cardStyles[Math.floor(Math.random() * cardStyles.length)];
        const radiusChoices = [2, 6, 12, 16, 20];
        const radiusPx = radiusChoices[Math.floor(Math.random() * radiusChoices.length)];
        setDesign((prev) => ({
            ...prev,
            accentHex,
            useCustomAccent: true,
            customBgHex: "",
            customCardHex: "",
            customTextHex: "",
            pattern,
            surface,
            cardStyle,
            radiusPx,
            patternOpacity: pattern === "none" ? prev.patternOpacity : 30 + Math.floor(Math.random() * 35),
        }));
    };

    const saveCustomTheme = (name: string, snapshot?: { mode: ThemeMode; design: DesignConfig; brand: BrandConfig }): SavedCustomTheme[] => {
        const clean = name.trim();
        if (!clean) return savedThemes;
        const entry: SavedCustomTheme = {
            id: `${Date.now()}`,
            name: clean,
            createdAt: new Date().toISOString(),
            mode: snapshot?.mode ?? mode,
            design: { ...(snapshot?.design ?? design) },
            brand: { ...(snapshot?.brand ?? brand) },
        };
        const next = [entry, ...savedThemes];
        setSavedThemes(next);
        try { localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(next)); } catch {}
        return next;
    };

    const updateSavedTheme = (id: string, name: string, snapshot?: { mode: ThemeMode; design: DesignConfig; brand: BrandConfig }): SavedCustomTheme[] => {
        const clean = name.trim();
        if (!clean) return savedThemes;
        const next = savedThemes.map((t) =>
            t.id === id
                ? {
                      ...t,
                      name: clean,
                      mode: snapshot?.mode ?? mode,
                      design: { ...(snapshot?.design ?? design) },
                      brand: { ...(snapshot?.brand ?? brand) },
                  }
                : t
        );
        setSavedThemes(next);
        try { localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(next)); } catch {}
        return next;
    };

    const applySavedTheme = (id: string) => {
        const found = savedThemes.find((t) => t.id === id);
        if (!found) return;
        setMode(found.mode);
        setDesign({ ...DEFAULT_DESIGN_CONFIG, ...found.design });
        setBrand({ ...DEFAULT_BRAND_CONFIG, ...found.brand });
    };

    const deleteSavedTheme = (id: string): SavedCustomTheme[] => {
        const next = savedThemes.filter((t) => t.id !== id);
        setSavedThemes(next);
        try { localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(next)); } catch {}
        return next;
    };

    const setSavedThemesDirect = (themes: SavedCustomTheme[]) => {
        if (!Array.isArray(themes)) return;
        setSavedThemes(themes);
        try { localStorage.setItem(SAVED_THEMES_KEY, JSON.stringify(themes)); } catch {}
    };

    const importThemeJson = (raw: string): boolean => {
        try {
            const parsed = JSON.parse(raw);
            if (parsed.design && typeof parsed.design === "object") {
                setDesign((prev) => ({ ...prev, ...parsed.design }));
            }
            if (parsed.brand && typeof parsed.brand === "object") {
                setBrand((prev) => ({ ...prev, ...parsed.brand }));
            }
            if (parsed.mode === "light" || parsed.mode === "dark" || parsed.mode === "system") {
                setMode(parsed.mode);
            }
            return true;
        } catch {
            return false;
        }
    };

    return (
        <ThemeContext.Provider
            value={{
                variant,
                setVariant,
                mode,
                setMode,
                brand,
                updateBrand,
                resetBrand,
                design,
                updateDesign,
                resetDesign,
                randomizeDesign,
                savedThemes,
                saveCustomTheme,
                updateSavedTheme,
                applySavedTheme,
                deleteSavedTheme,
                setSavedThemesDirect,
                importThemeJson,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
};
