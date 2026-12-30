import React from "react";
import {
  useTheme,
  type BrandConfig,
  type BrandMarkStyle,
} from "@/context/ThemeContext";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  /** Force light ink for always-dark surfaces like the auth showcase panel */
  forceDarkSurface?: boolean;
  /** Optional override for live previews inside Settings */
  configOverride?: Partial<BrandConfig>;
}

function splitWordmark(name: string): [string, string] {
  const clean = (name || "ScriptMind").trim();
  // Prefer splitting on CamelCase boundary (e.g. Script + Mind)
  const camelMatch = clean.match(/^([A-Z]?[a-z]+)([A-Z].*)$/);
  if (camelMatch) return [camelMatch[1], camelMatch[2]];

  // Or split on first space
  const spaceIdx = clean.indexOf(" ");
  if (spaceIdx > 0) return [clean.slice(0, spaceIdx), clean.slice(spaceIdx)];

  // Otherwise split roughly in half
  if (clean.length > 4) {
    const mid = Math.ceil(clean.length / 2);
    return [clean.slice(0, mid), clean.slice(mid)];
  }
  return [clean, ""];
}

export const BrandMarkSvg: React.FC<{
  style: BrandMarkStyle;
  name: string;
  className?: string;
}> = ({ style, name, className }) => {
  const initial = (name.trim()[0] || "S").toUpperCase();

  switch (style) {
    case "nib":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={cn("w-4 h-4", className)}
          aria-hidden="true"
        >
          <path
            d="M6.5 4.5H17.5V19.5L12 15.8L6.5 19.5V4.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M10.5 8.5L14.5 10.7L10.5 12.9V8.5Z" fill="currentColor" />
        </svg>
      );

    case "orbit":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={cn("w-4 h-4", className)}
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="7.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeDasharray="34 14"
            strokeLinecap="round"
          />
          <circle cx="17.8" cy="6.6" r="2" fill="currentColor" />
          <path d="M10.2 9.2L15 12L10.2 14.8V9.2Z" fill="currentColor" />
        </svg>
      );

    case "bars":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={cn("w-4 h-4", className)}
          aria-hidden="true"
        >
          <rect x="4" y="8" width="2.8" height="8" rx="1.4" fill="currentColor" />
          <rect x="9" y="4.5" width="2.8" height="15" rx="1.4" fill="currentColor" />
          <rect x="14" y="7" width="2.8" height="10" rx="1.4" fill="currentColor" opacity="0.72" />
          <rect x="19" y="10" width="2.2" height="4" rx="1.1" fill="currentColor" opacity="0.45" />
        </svg>
      );

    case "monogram":
      return (
        <span className="font-bold leading-none select-none tracking-tight">
          {initial}
        </span>
      );

    case "prism":
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={cn("w-4 h-4", className)}
          aria-hidden="true"
        >
          <rect
            x="4"
            y="4"
            width="16"
            height="16"
            rx="4"
            stroke="currentColor"
            strokeWidth="1.9"
            opacity="0.35"
          />
          <path d="M9.5 8.2L16.5 12L9.5 15.8V8.2Z" fill="currentColor" />
        </svg>
      );
  }
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className,
  size = "md",
  forceDarkSurface = false,
  configOverride,
}) => {
  const { brand } = useTheme();
  const cfg: BrandConfig = { ...brand, ...configOverride };

  const displayName = cfg.name.trim() || "ScriptMind";
  const [partA, partB] = splitWordmark(displayName);

  const sizeMap = {
    sm: {
      markBox: "w-7 h-7 text-xs",
      icon: "w-3.5 h-3.5",
      title: "text-[15px]",
      tagline: "text-[8.5px]",
      gap: "gap-2",
    },
    md: {
      markBox: "w-8 h-8 text-sm",
      icon: "w-4 h-4",
      title: "text-[17px]",
      tagline: "text-[9px]",
      gap: "gap-2.5",
    },
    lg: {
      markBox: "w-10 h-10 text-base",
      icon: "w-5 h-5",
      title: "text-xl",
      tagline: "text-[10px]",
      gap: "gap-3",
    },
  }[size];

  const shapeClass =
    cfg.markShape === "circle"
      ? "rounded-full"
      : cfg.markShape === "square"
        ? "rounded-[4px]"
        : cfg.markShape === "minimal"
          ? "rounded-none bg-transparent border-transparent shadow-none w-auto px-0"
          : "rounded-lg";

  const markColorClass =
    cfg.markShape === "minimal"
      ? cfg.colorMode === "monochrome"
        ? forceDarkSurface
          ? "text-white"
          : "text-foreground"
        : "text-primary"
      : cfg.colorMode === "monochrome"
        ? forceDarkSurface
          ? "bg-white text-[#101216] border border-white/20"
          : "bg-foreground text-background border border-foreground/15"
        : cfg.colorMode === "duotone"
          ? "bg-primary/12 text-primary border border-primary/30"
          : "bg-primary text-primary-foreground border border-primary/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]";

  const baseTextColor = forceDarkSurface ? "text-white" : "text-foreground";
  const mutedTextColor = forceDarkSurface
    ? "text-white/55"
    : "text-muted-foreground";
  const accentTextColor =
    cfg.colorMode === "monochrome" ? baseTextColor : "text-primary";

  return (
    <div className={cn("inline-flex items-center min-w-0 select-none", sizeMap.gap, className)}>
      {cfg.showMark && (
        <div
          className={cn(
            "flex items-center justify-center shrink-0 transition-all duration-200",
            sizeMap.markBox,
            shapeClass,
            markColorClass
          )}
        >
          <BrandMarkSvg
            style={cfg.markStyle}
            name={displayName}
            className={sizeMap.icon}
          />
        </div>
      )}

      <div className="flex flex-col leading-none min-w-0">
        <span
          className={cn(
            "truncate transition-colors duration-200",
            sizeMap.title,
            cfg.textStyle === "mono" &&
              "font-mono font-bold uppercase tracking-[0.06em] text-[0.9em]",
            cfg.textStyle === "clean" && "font-bold tracking-[-0.03em]",
            cfg.textStyle === "editorial" && "font-bold tracking-[-0.025em]",
            cfg.textStyle === "split" && "font-bold tracking-[-0.025em]",
            baseTextColor
          )}
        >
          {cfg.textStyle === "editorial" && partB ? (
            <>
              <span>{partA}</span>
              <span
                className={cn(
                  "font-serif italic font-normal text-[1.14em] ml-[0.5px]",
                  accentTextColor
                )}
              >
                {partB}
              </span>
            </>
          ) : cfg.textStyle === "split" && partB ? (
            <>
              <span>{partA}</span>
              <span
                className={cn(
                  "font-normal",
                  cfg.colorMode === "duotone" ? "text-primary" : mutedTextColor
                )}
              >
                {partB}
              </span>
            </>
          ) : cfg.colorMode === "duotone" && partB ? (
            <>
              <span>{partA}</span>
              <span className="text-primary">{partB}</span>
            </>
          ) : (
            displayName
          )}
        </span>

        {cfg.showTagline && cfg.tagline.trim() && (
          <span
            className={cn(
              "font-mono uppercase tracking-[0.16em] mt-1 truncate",
              sizeMap.tagline,
              mutedTextColor
            )}
          >
            {cfg.tagline}
          </span>
        )}
      </div>
    </div>
  );
};
