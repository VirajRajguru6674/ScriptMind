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

const VARIANT_ACCENTS: Record<ThemeVariant, string> = {
    default: "#DC2626",
    forest: "#16A34A",
    sunset: "#EA580C",
    ocean: "#0284C7",
    golden: "#D97706",
};

function hslStringToHex(raw: string): string | null {
    const m = (raw || "").trim().match(/^(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/);
    if (!m) return null;
    const h = ((parseFloat(m[1]) % 360) + 360) % 360;
    const s = parseFloat(m[2]) / 100;
    const l = parseFloat(m[3]) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m0 = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    const toHex = (v: number) => Math.round((v + m0) * 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function buildFaviconSvgDataUrl(brand: BrandConfig, primaryHex: string, resolvedMode: "light" | "dark"): string {
    const rgb = hexToRgb(primaryHex) || [13, 148, 136];
    const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    const contrastFg = luminance > 0.62 ? "#111827" : "#FFFFFF";
    const isMinimal = brand.markShape === "minimal";
    const isMono = brand.colorMode === "monochrome";

    const bgFill = isMinimal
        ? "none"
        : isMono
            ? resolvedMode === "dark" ? "#F8FAFC" : "#111827"
            : primaryHex;
    const glyphColor = isMinimal
        ? isMono
            ? resolvedMode === "dark" ? "#F8FAFC" : "#111827"
            : primaryHex
        : isMono
            ? resolvedMode === "dark" ? "#111827" : "#FFFFFF"
            : contrastFg;

    const rx = brand.markShape === "circle" ? 32 : brand.markShape === "square" ? 6 : 16;
    const initial = ((brand.name || "S").trim()[0] || "S").toUpperCase();

    let glyph = "";
    switch (brand.markStyle) {
        case "nib":
            glyph = `<path d="M18 14H46V50L32 41L18 50V14Z" fill="none" stroke="${glyphColor}" stroke-width="4.6" stroke-linejoin="round"/><path d="M27.5 23L38.5 29L27.5 35V23Z" fill="${glyphColor}"/>`;
            break;
        case "orbit":
            glyph = `<circle cx="32" cy="32" r="19" fill="none" stroke="${glyphColor}" stroke-width="4.4" stroke-dasharray="84 36" stroke-linecap="round"/><circle cx="46" cy="18" r="4.8" fill="${glyphColor}"/><path d="M27.5 25L40 32L27.5 39V25Z" fill="${glyphColor}"/>`;
            break;
        case "bars":
            glyph = `<rect x="13" y="22" width="6.8" height="20" rx="3.4" fill="${glyphColor}"/><rect x="24.5" y="13" width="6.8" height="38" rx="3.4" fill="${glyphColor}"/><rect x="36" y="19" width="6.8" height="26" rx="3.4" fill="${glyphColor}" opacity="0.78"/><rect x="47.5" y="27" width="5.5" height="10" rx="2.75" fill="${glyphColor}" opacity="0.5"/>`;
            break;
        case "monogram":
            glyph = `<text x="32" y="43" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="36" font-weight="800" fill="${glyphColor}">${initial}</text>`;
            break;
        case "prism":
        default:
            glyph = `<rect x="13" y="13" width="38" height="38" rx="9" fill="none" stroke="${glyphColor}" stroke-width="4" opacity="0.38"/><path d="M26 22L43 32L26 42V22Z" fill="${glyphColor}"/>`;
            break;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${
        isMinimal ? "" : `<rect width="64" height="64" rx="${rx}" fill="${bgFill}"/>`
    }${glyph}</svg>`;

    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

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

    // Sync browser tab favicon & title with active theme + brand logo settings
    useEffect(() => {
        const resolvedMode: "light" | "dark" =
            mode === "system"
                ? window.matchMedia("(prefers-color-scheme: dark)").matches
                    ? "dark"
                    : "light"
                : mode;

        const computedPrimary = hslStringToHex(
            getComputedStyle(document.documentElement).getPropertyValue("--primary")
        );
        const primaryHex =
            (design.useCustomAccent && hexToRgb(design.accentHex) ? design.accentHex : null) ||
            computedPrimary ||
            VARIANT_ACCENTS[variant] ||
            "#0D9488";

        const href = buildFaviconSvgDataUrl(brand, primaryHex, resolvedMode);

        // Update all icon links cleanly so Chrome refreshes the tab logo immediately
        document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach((el) => {
            el.remove();
        });
        const iconLink = document.createElement("link");
        iconLink.rel = "icon";
        iconLink.type = "image/svg+xml";
        iconLink.href = href;
        document.head.appendChild(iconLink);

        const brandTitle = (brand.name || "ScriptMind").trim() || "ScriptMind";
        if (document.title.includes(" - ")) {
            const prefix = document.title.split(" - ")[0].trim();
            if (prefix && prefix !== brandTitle) {
                document.title = `${prefix} - ${brandTitle}`;
            }
        } else {
            document.title = `${brandTitle} - AI Video Intelligence`;
        }
    }, [variant, mode, design, brand]);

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
