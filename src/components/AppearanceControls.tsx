import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon, Monitor, Pipette, Check, RotateCw } from "lucide-react";
import type {
  ThemeMode,
  CardStyle,
  SurfaceStyle,
  UiDensity,
  BrandMarkStyle,
} from "@/context/ThemeContext";
import { BrandMarkSvg } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* 1. THEME MODE — Live miniature horizon windows (Sun / Moon / Half-Split)   */
/* -------------------------------------------------------------------------- */
export const SolarModeSwitcher: React.FC<{
  value: ThemeMode;
  onChange: (mode: ThemeMode) => void;
}> = ({ value, onChange }) => {
  const options: {
    id: ThemeMode;
    label: string;
    desc: string;
    icon: typeof Sun;
  }[] = [
    { id: "light", label: "Light Paper", desc: "Warm daylight canvas", icon: Sun },
    { id: "dark", label: "Graphite Dark", desc: "Focused low-glare desk", icon: Moon },
    { id: "system", label: "System Auto", desc: "Follows OS schedule", icon: Monitor },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
      {options.map(({ id, label, desc, icon: Icon }) => {
        const active = value === id;
        return (
          <motion.button
            key={id}
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 450, damping: 26 }}
            onClick={() => onChange(id)}
            className={cn(
              "group relative rounded-2xl overflow-hidden border text-left transition-colors cursor-pointer",
              active
                ? "border-primary ring-2 ring-primary/25"
                : "border-border hover:border-primary/40"
            )}
          >
            {/* Miniature sky / studio horizon scene */}
            <div className="relative h-20 w-full overflow-hidden border-b border-border/60">
              {id === "light" && (
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, #faf8f4 0%, #f1ece2 68%, #e6dfd2 100%)",
                  }}
                >
                  <motion.div
                    animate={active ? { rotate: 360 } : { rotate: 0 }}
                    transition={{ duration: 18, repeat: active ? Infinity : 0, ease: "linear" }}
                    className="absolute top-3 right-4 w-7 h-7 rounded-full bg-amber-400/90 shadow-[0_0_24px_rgba(251,191,36,0.65)]"
                  />
                  <div className="absolute bottom-2 left-3 right-3 h-5 rounded-t-md bg-white border border-black/10 shadow-sm flex items-center px-2 gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="h-1.5 w-12 rounded-full bg-neutral-800/30" />
                  </div>
                </div>
              )}

              {id === "dark" && (
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, #161920 0%, #0f1116 68%, #090b0e 100%)",
                  }}
                >
                  <span className="absolute top-3.5 left-6 w-1 h-1 rounded-full bg-white/40" />
                  <span className="absolute top-6 left-14 w-0.5 h-0.5 rounded-full bg-white/30" />
                  <motion.div
                    animate={active ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                    transition={{ duration: 3.6, repeat: active ? Infinity : 0, ease: "easeInOut" }}
                    className="absolute top-3 right-4 w-6 h-6 rounded-full bg-slate-200/90 shadow-[0_0_18px_rgba(226,232,240,0.35)]"
                  >
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#13161c]" />
                  </motion.div>
                  <div className="absolute bottom-2 left-3 right-3 h-5 rounded-t-md bg-[#1d2129] border border-white/10 flex items-center px-2 gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="h-1.5 w-12 rounded-full bg-white/25" />
                  </div>
                </div>
              )}

              {id === "system" && (
                <div className="absolute inset-0 flex">
                  <div className="w-1/2 h-full bg-[#f4efe6] relative overflow-hidden">
                    <span className="absolute top-3 left-3 w-5 h-5 rounded-full bg-amber-400/90" />
                    <div className="absolute bottom-2 left-2.5 right-0 h-5 rounded-tl-md bg-white border-t border-l border-black/10" />
                  </div>
                  <div className="w-1/2 h-full bg-[#111318] relative overflow-hidden">
                    <span className="absolute top-3 right-3 w-4.5 h-4.5 rounded-full bg-slate-200/90" />
                    <div className="absolute bottom-2 left-0 right-2.5 h-5 rounded-tr-md bg-[#1d2129] border-t border-r border-white/10" />
                  </div>
                  <span className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-primary/80" />
                </div>
              )}

              {active && (
                <motion.span
                  layoutId="active-mode-check"
                  className="absolute top-2 left-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md"
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </motion.span>
              )}
            </div>

            <div className="px-3.5 py-2.5 bg-card flex items-center gap-2.5">
              <Icon className={cn("w-4 h-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground leading-tight">{label}</p>
                <p className="text-[10.5px] text-muted-foreground leading-tight mt-0.5 truncate">{desc}</p>
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. COLORS — Orbiting Color Wheel (12 jewel swatches around a live orb)     */
/* -------------------------------------------------------------------------- */
export const RadialColorOrbit: React.FC<{
  colors: string[];
  activeHex: string;
  hexDraft: string;
  onSelectHex: (hex: string) => void;
}> = ({ colors, activeHex, hexDraft, onSelectHex }) => {
  const [spinOffset, setSpinOffset] = useState(0);
  const radius = 84;

  const pickColor = (hex: string, idx: number) => {
    onSelectHex(hex);
    setSpinOffset((idx * -30) % 360);
  };

  return (
    <div className="flex flex-col md:flex-row items-center gap-6 py-2">
      {/* Interactive Radial Orbit Wheel */}
      <div className="relative w-[224px] h-[224px] shrink-0 flex items-center justify-center">
        {/* Hairline orbit track */}
        <div
          aria-hidden="true"
          className="absolute w-[168px] h-[168px] rounded-full border border-dashed border-border/80"
        />
        <div
          aria-hidden="true"
          className="absolute w-[124px] h-[124px] rounded-full border border-border/40"
          style={{
            background: `radial-gradient(circle, ${activeHex}24 0%, transparent 70%)`,
          }}
        />

        {/* Rotating ring of color pearls */}
        <motion.div
          animate={{ rotate: spinOffset }}
          transition={{ type: "spring", stiffness: 120, damping: 18, mass: 0.9 }}
          className="absolute inset-0"
        >
          {colors.map((hex, idx) => {
            const angleDeg = (idx * 360) / colors.length - 90;
            const rad = (angleDeg * Math.PI) / 180;
            const x = Math.cos(rad) * radius;
            const y = Math.sin(rad) * radius;
            const active = activeHex.toUpperCase() === hex.toUpperCase();

            return (
              <motion.button
                key={hex}
                type="button"
                aria-label={`Select color ${hex}`}
                title={hex}
                onClick={() => pickColor(hex, idx)}
                whileHover={{ scale: 1.24 }}
                whileTap={{ scale: 0.9 }}
                style={{
                  left: `calc(50% + ${x}px)`,
                  top: `calc(50% + ${y}px)`,
                  backgroundColor: hex,
                  boxShadow: active
                    ? `0 0 0 3px hsl(var(--card)), 0 0 0 5px ${hex}, 0 8px 20px -4px ${hex}`
                    : `0 2px 8px -2px ${hex}80`,
                }}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer transition-all",
                  active ? "w-8 h-8 z-20" : "w-6 h-6 hover:z-10"
                )}
              />
            );
          })}
        </motion.div>

        {/* Central live color orb (click for unlimited native picker) */}
        <label
          title="Click for unlimited custom color"
          className="relative z-10 w-[86px] h-[86px] rounded-full cursor-pointer flex flex-col items-center justify-center border-2 border-white/25 shadow-[0_14px_30px_-8px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,255,255,0.35)] transition-transform hover:scale-105 active:scale-95 overflow-hidden"
          style={{ backgroundColor: activeHex }}
        >
          <input
            type="color"
            value={activeHex}
            onChange={(e) => onSelectHex(e.target.value.toUpperCase())}
            className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
          />
          <Pipette className="w-4 h-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]" />
          <span className="mt-1 text-[9.5px] font-mono font-bold tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {hexDraft.toUpperCase()}
          </span>
        </label>
      </div>

      {/* Tactile right-side readout & custom hex input */}
      <div className="flex-1 w-full space-y-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Orbit Color Wheel</p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            Spin a pearl to the crown, or click the center orb to pick <strong>any color in the spectrum</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-background">
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
              style={{ backgroundColor: activeHex }}
            />
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => onSelectHex(e.target.value)}
              maxLength={7}
              placeholder="#0D9488"
              className="w-[74px] bg-transparent text-xs font-mono uppercase text-foreground focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              const rand = colors[Math.floor(Math.random() * colors.length)];
              pickColor(rand, colors.indexOf(rand));
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-muted/40 hover:bg-muted text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            <RotateCw className="w-3 h-3 text-primary" />
            Spin
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. SURFACE — Live miniature physical card specimens (show, don't tell!)    */
/* -------------------------------------------------------------------------- */
export const SpecimenCardStylePicker: React.FC<{
  value: CardStyle;
  onChange: (style: CardStyle) => void;
}> = ({ value, onChange }) => {
  const styles: { id: CardStyle; label: string; sample: React.CSSProperties; cls: string }[] = [
    {
      id: "bordered",
      label: "Bordered",
      cls: "bg-card border border-border",
      sample: {},
    },
    {
      id: "flat",
      label: "Flat",
      cls: "bg-muted/70 border border-transparent",
      sample: {},
    },
    {
      id: "elevated",
      label: "Elevated",
      cls: "bg-card border border-border/60",
      sample: { boxShadow: "0 12px 22px -10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12)" },
    },
    {
      id: "glass",
      label: "Glass",
      cls: "border border-white/25 backdrop-blur-md",
      sample: { background: "linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04))" },
    },
    {
      id: "brutalist",
      label: "Brutalist",
      cls: "bg-card border-2 border-foreground",
      sample: { boxShadow: "3.5px 3.5px 0 0 hsl(var(--foreground))" },
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {styles.map((cs) => {
        const active = value === cs.id;
        return (
          <motion.button
            key={cs.id}
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onChange(cs.id)}
            className="flex flex-col items-center gap-2 cursor-pointer group focus:outline-none"
          >
            {/* Actual miniature rendered card specimen */}
            <div
              className={cn(
                "relative w-full h-16 rounded-xl p-2.5 flex flex-col justify-between transition-all",
                cs.cls,
                active && "ring-2 ring-primary ring-offset-2 ring-offset-card"
              )}
              style={cs.sample}
            >
              <div className="flex items-center justify-between">
                <span className={cn("w-2.5 h-2.5 rounded-full", active ? "bg-primary" : "bg-foreground/30")} />
                <span className="h-1.5 w-6 rounded-full bg-foreground/20" />
              </div>
              <div className="space-y-1">
                <span className="block h-1.5 w-full rounded-full bg-foreground/20" />
                <span className="block h-1.5 w-2/3 rounded-full bg-primary/55" />
              </div>
            </div>
            <span
              className={cn(
                "text-[11px] font-semibold leading-none transition-colors",
                active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
              )}
            >
              {cs.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};

/* Pantone architectural tonal paint strips for Surface Mood */
export const PantoneMoodStrip: React.FC<{
  value: SurfaceStyle;
  accentHex: string;
  onChange: (surface: SurfaceStyle) => void;
}> = ({ value, accentHex, onChange }) => {
  const moods: { id: SurfaceStyle; label: string; swatches: [string, string, string] }[] = [
    { id: "warm", label: "Warm", swatches: ["#191614", "#241f1b", "#e8ded2"] },
    { id: "neutral", label: "Neutral", swatches: ["#141414", "#1f1f1f", "#e5e5e5"] },
    { id: "cool", label: "Cool", swatches: ["#0e1218", "#161c26", "#dce4f0"] },
    { id: "obsidian", label: "Obsidian", swatches: ["#050505", "#0f0f0f", "#d4d4d8"] },
    { id: "tinted", label: "Tinted", swatches: [`${accentHex}38`, `${accentHex}70`, accentHex] },
  ];

  return (
    <div className="grid grid-cols-5 gap-2.5">
      {moods.map((m) => {
        const active = value === m.id;
        return (
          <motion.button
            key={m.id}
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onChange(m.id)}
            className={cn(
              "rounded-xl overflow-hidden border transition-all cursor-pointer flex flex-col",
              active ? "border-primary ring-2 ring-primary/25" : "border-border hover:border-primary/40"
            )}
          >
            <div className="h-10 w-full flex flex-col">
              <div className="flex-1" style={{ backgroundColor: m.swatches[0] }} />
              <div className="h-2.5" style={{ backgroundColor: m.swatches[1] }} />
              <div className="h-1.5" style={{ backgroundColor: m.swatches[2] }} />
            </div>
            <span
              className={cn(
                "py-1.5 text-[10.5px] font-semibold bg-card w-full text-center leading-none",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              {m.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. LAYOUT — Live Morphing Corner Radius Scrubber + Density Skeleton Bars   */
/* -------------------------------------------------------------------------- */
export const RadiusMorphScrubber: React.FC<{
  radiusPx: number;
  onChange: (px: number) => void;
}> = ({ radiusPx, onChange }) => (
  <div className="flex items-center gap-4 p-4 rounded-2xl border border-border bg-muted/20">
    {/* Live physical morphing corner box */}
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <div className="absolute inset-0 border border-dashed border-muted-foreground/30 rounded-none" />
      <motion.div
        animate={{ borderRadius: radiusPx }}
        transition={{ type: "spring", stiffness: 380, damping: 24 }}
        className="w-full h-full bg-primary/15 border-2 border-primary flex items-center justify-center"
      >
        <span className="text-xs font-mono font-bold text-primary tabular-nums">
          {radiusPx}
        </span>
      </motion.div>
    </div>

    <div className="flex-1 space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground">Corner Curvature</span>
        <span className="font-mono text-muted-foreground">
          {radiusPx === 0 ? "Architectural Sharp" : radiusPx >= 16 ? "Soft Pebble" : "Balanced"}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={20}
        step={2}
        value={radiusPx}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary cursor-pointer"
      />
      <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
        <span>0px</span>
        <span>6px</span>
        <span>12px</span>
        <span>20px</span>
      </div>
    </div>
  </div>
);

export const DensitySkeletonPicker: React.FC<{
  value: UiDensity;
  onChange: (d: UiDensity) => void;
}> = ({ value, onChange }) => {
  const presets: { id: UiDensity; label: string; gap: string; barH: string; count: number }[] = [
    { id: "compact", label: "Compact", gap: "gap-1", barH: "h-1.5", count: 4 },
    { id: "comfortable", label: "Normal", gap: "gap-1.5", barH: "h-2", count: 3 },
    { id: "airy", label: "Airy", gap: "gap-2.5", barH: "h-2.5", count: 2 },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {presets.map((d) => {
        const active = value === d.id;
        return (
          <motion.button
            key={d.id}
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onChange(d.id)}
            className={cn(
              "p-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-stretch gap-2.5",
              active
                ? "border-primary bg-primary/[0.06] ring-1 ring-primary/20"
                : "border-border bg-background hover:border-primary/40"
            )}
          >
            <div className={cn("h-11 flex flex-col justify-center", d.gap)}>
              {Array.from({ length: d.count }).map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-full",
                    d.barH,
                    i === 0 ? "w-full bg-primary/70" : i === 1 ? "w-4/5 bg-foreground/25" : "w-3/5 bg-foreground/15"
                  )}
                />
              ))}
            </div>
            <span className={cn("text-xs font-semibold text-center", active ? "text-primary" : "text-foreground")}>
              {d.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. LOGO — Radial Orbit Spinner Dial (inspired by the Share arc spinner!)   */
/* -------------------------------------------------------------------------- */
export const RadialMarkDial: React.FC<{
  styles: { id: BrandMarkStyle; label: string }[];
  value: BrandMarkStyle;
  brandName: string;
  disabled?: boolean;
  onChange: (style: BrandMarkStyle) => void;
}> = ({ styles, value, brandName, disabled = false, onChange }) => {
  const [expanded, setExpanded] = useState(true);
  const activeIdx = Math.max(0, styles.findIndex((s) => s.id === value));
  const rotation = expanded ? 0 : activeIdx * -72;
  const radius = 66;

  return (
    <div className={cn("flex flex-col sm:flex-row items-center gap-6 py-2", disabled && "opacity-40 pointer-events-none")}>
      <div className="relative w-[176px] h-[176px] shrink-0 flex items-center justify-center">
        {/* Hairline orbit guide */}
        <motion.div
          animate={{ scale: expanded ? 1 : 0.72, opacity: expanded ? 1 : 0.45 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          className="absolute w-[132px] h-[132px] rounded-full border border-dashed border-primary/40"
        />

        {/* Orbiting mark capsules */}
        <AnimatePresence>
          {expanded &&
            styles.map((m, idx) => {
              const angle = (idx * 360) / styles.length - 90 + rotation;
              const rad = (angle * Math.PI) / 180;
              const x = Math.cos(rad) * radius;
              const y = Math.sin(rad) * radius;
              const isActive = m.id === value;

              return (
                <motion.button
                  key={m.id}
                  type="button"
                  title={m.label}
                  onClick={() => onChange(m.id)}
                  initial={{ scale: 0, x: 0, y: 0, opacity: 0 }}
                  animate={{ scale: 1, x, y, opacity: 1 }}
                  exit={{ scale: 0, x: 0, y: 0, opacity: 0 }}
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{
                    type: "spring",
                    stiffness: 380,
                    damping: 22,
                    delay: idx * 0.03,
                  }}
                  className={cn(
                    "absolute w-10 h-10 -translate-x-1/2 -translate-y-1/2 left-1/2 top-1/2 rounded-full border flex items-center justify-center cursor-pointer transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-[0_8px_20px_-4px_hsl(var(--primary)/0.65)] z-20"
                      : "bg-card text-foreground border-border hover:border-primary/60 shadow-sm z-10"
                  )}
                >
                  <BrandMarkSvg style={m.id} name={brandName || "S"} className="w-4 h-4" />
                </motion.button>
              );
            })}
        </AnimatePresence>

        {/* Center trigger orb — click to toggle the radial spin open/shut */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => setExpanded((e) => !e)}
          title={expanded ? "Collapse mark wheel" : "Open mark wheel"}
          className="relative z-30 w-14 h-14 rounded-full bg-card border-2 border-primary/70 text-primary flex items-center justify-center shadow-[0_10px_28px_-8px_rgba(0,0,0,0.55)] cursor-pointer"
        >
          <motion.div
            key={value}
            initial={{ rotate: -90, scale: 0.7 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 20 }}
          >
            <BrandMarkSvg style={value} name={brandName || "S"} className="w-6 h-6" />
          </motion.div>
        </motion.button>
      </div>

      <div className="flex-1 text-center sm:text-left space-y-2">
        <div>
          <p className="text-sm font-semibold text-foreground">
            {styles.find((s) => s.id === value)?.label} Mark
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            Click any orbiting icon to swap your logo mark, or tap the center orb to spin it shut.
          </p>
        </div>
        <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
          {styles.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange(m.id)}
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer",
                value === m.id
                  ? "bg-primary/10 border-primary text-primary font-semibold"
                  : "bg-background border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
