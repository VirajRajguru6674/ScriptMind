import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  motion,
  animate,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";

export interface StretchTabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  disabled?: boolean;
}

interface StretchTabsProps<T extends string> {
  items: StretchTabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** Visual look of the active elastic pill */
  variant?: "card" | "primary";
  /** Size preset */
  size?: "xs" | "sm" | "md" | "lg";
  /** Stretch items evenly to fill container width */
  fullWidth?: boolean;
  /** Optional wrapper classes */
  className?: string;
  /** Optional extra classes on the active pill */
  pillClassName?: string;
  /** Optional extra classes on each button */
  itemClassName?: string;
  /** Show the sleek theme-colored elastic stretch bar along the bottom */
  showAccentBar?: boolean;
  /** Accessible label for the tablist */
  ariaLabel?: string;
}

/**
 * Horizontal elastic tab bar — crisp editorial styling with a visible
 * theme-colored elastic indicator:
 * - Quiet recessed rail with an elevated neutral active surface (bg-card)
 * - Sharp primary bottom beam that stretches with asymmetric springs
 * - Subtle trailing color glint during travel (zero loud tinted box)
 * - Gentle velocity skewX lean, whileTap detent, and crisp icon pop
 */
export function StretchTabs<T extends string>({
  items,
  value,
  onValueChange,
  variant = "card",
  size = "sm",
  fullWidth = false,
  className,
  pillClassName,
  itemClassName,
  showAccentBar = false,
  ariaLabel,
}: StretchTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasInitializedRef = useRef(false);

  // Active pill edges
  const leftMV = useMotionValue(0);
  const endMV = useMotionValue(0);
  const widthMV = useTransform([leftMV, endMV], (vals: number[]) =>
    Math.max(12, vals[1] - vals[0])
  );

  // Colored elastic bottom beam edges (runs independently across the full rail!)
  const beamLeftMV = useMotionValue(0);
  const beamEndMV = useMotionValue(0);
  const beamWidthMV = useTransform([beamLeftMV, beamEndMV], (vals: number[]) =>
    Math.max(12, vals[1] - vals[0])
  );

  // Subtle trailing ribbon glint visible only while moving
  const trailOpacityMV = useMotionValue(0);
  const scaleYMV = useMotionValue(1);
  const skewXMV = useMotionValue(0);
  const [ready, setReady] = useState(false);

  const beamInset = size === "xs" ? 5 : size === "sm" ? 8 : 12;

  const measureAndMove = (instant = false) => {
    const activeBtn = btnRefs.current[value];
    if (!activeBtn) return;

    const targetLeft = activeBtn.offsetLeft;
    const targetEnd = targetLeft + activeBtn.offsetWidth;
    const beamTargetLeft = targetLeft + beamInset;
    const beamTargetEnd = Math.max(beamTargetLeft + 10, targetEnd - beamInset);

    const prefersReduced =
      typeof window !== "undefined" &&
      (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.classList.contains("reduce-motion"));

    if (!hasInitializedRef.current || instant || prefersReduced) {
      leftMV.set(targetLeft);
      endMV.set(targetEnd);
      beamLeftMV.set(beamTargetLeft);
      beamEndMV.set(beamTargetEnd);
      trailOpacityMV.set(0);
      scaleYMV.set(1);
      skewXMV.set(0);
      hasInitializedRef.current = true;
      setReady(true);
      return;
    }

    const currentLeft = leftMV.get();
    const movingRight = targetLeft >= currentLeft;
    const distance = Math.abs(targetLeft - currentLeft);
    const squashAmount = Math.min(0.11, 0.045 + distance / 2400);
    const leanDeg = Math.min(5, 2.2 + distance / 140);

    // 1. Elevated neutral pill: refined elastic glide
    const pillLead = {
      type: "spring" as const,
      stiffness: 560,
      damping: 32,
      mass: 0.6,
    };
    const pillTrail = {
      type: "spring" as const,
      stiffness: 260,
      damping: 22,
      mass: 0.85,
    };

    animate(leftMV, targetLeft, movingRight ? pillTrail : pillLead);
    animate(endMV, targetEnd, movingRight ? pillLead : pillTrail);

    // 2. Primary bottom beam: pronounced rubber-band stretch so theme color shines cleanly
    const beamLead = {
      type: "spring" as const,
      stiffness: 680,
      damping: 30,
      mass: 0.5,
    };
    const beamTrail = {
      type: "spring" as const,
      stiffness: 165,
      damping: 17,
      mass: 1.0,
    };

    animate(beamLeftMV, beamTargetLeft, movingRight ? beamTrail : beamLead);
    animate(beamEndMV, beamTargetEnd, movingRight ? beamLead : beamTrail);

    // 3. Soft primary wash trail strictly during travel (fades back to clean neutral card)
    animate(trailOpacityMV, [0.9, 0.65, 0], {
      duration: 0.44,
      times: [0, 0.4, 1],
      ease: "easeOut",
    });

    // 4. Subtle forward sprint lean + crisp upright settle
    animate(
      skewXMV,
      [0, movingRight ? -leanDeg : leanDeg, movingRight ? leanDeg * 0.2 : -leanDeg * 0.2, 0],
      {
        duration: 0.38,
        times: [0, 0.28, 0.68, 1],
        ease: "easeOut",
      }
    );

    // 5. Micro vertical squash for tactile weight
    animate(scaleYMV, [1, 1 - squashAmount, 1 + squashAmount * 0.35, 1], {
      duration: 0.34,
      times: [0, 0.3, 0.7, 1],
      ease: "easeOut",
    });
  };

  useLayoutEffect(() => {
    measureAndMove(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items.length]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measureAndMove(true));
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items.length]);

  const sizeStyles = {
    xs: "px-2 py-0.5 text-[9.5px] gap-1 rounded",
    sm: "px-2.5 py-1 text-[11px] gap-1.5 rounded-md",
    md: "px-3.5 py-1.5 text-xs gap-1.5 rounded-lg",
    lg: "px-4 py-2 text-sm gap-2 rounded-xl",
  }[size];

  const pillRadius = {
    xs: "rounded-[5px]",
    sm: "rounded-md",
    md: "rounded-lg",
    lg: "rounded-xl",
  }[size];

  const containerPadding = size === "xs" ? "p-0.5" : "p-1";
  const topInset = size === "xs" ? "top-0.5 bottom-0.5" : "top-1 bottom-1";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex items-center gap-0.5 rounded-xl bg-muted/45 border border-border/85 overflow-x-auto scrollbar-hide select-none",
        containerPadding,
        fullWidth && "flex w-full",
        className
      )}
    >
      {/* Motion-only theme-colored stretch trail (fades away once settled) */}
      <motion.div
        aria-hidden="true"
        style={{
          left: beamLeftMV,
          width: beamWidthMV,
          opacity: trailOpacityMV,
        }}
        className={cn(
          "pointer-events-none absolute z-0 will-change-transform",
          topInset,
          pillRadius,
          variant === "primary" ? "bg-primary/25" : "bg-primary/14"
        )}
      />

      {/* Crisp elevated active surface */}
      <motion.div
        aria-hidden="true"
        style={{
          left: leftMV,
          width: widthMV,
          scaleY: scaleYMV,
          skewX: skewXMV,
          opacity: ready ? 1 : 0,
        }}
        className={cn(
          "pointer-events-none absolute z-0 will-change-transform origin-center",
          topInset,
          pillRadius,
          variant === "primary"
            ? "bg-primary border border-primary/85 shadow-[0_6px_16px_-6px_hsl(var(--primary)/0.55),inset_0_1px_0_rgba(255,255,255,0.2)]"
            : "bg-card border border-border shadow-[0_1px_3px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.06)]",
          pillClassName
        )}
      />

      {/* Razor-sharp elastic bottom accent beam (clearly visible color stretch) */}
      {variant === "card" && (
        <motion.span
          aria-hidden="true"
          style={{
            left: beamLeftMV,
            width: beamWidthMV,
            opacity: ready ? (showAccentBar ? 1 : 0.85) : 0,
          }}
          className={cn(
            "pointer-events-none absolute z-10 rounded-full bg-primary will-change-transform",
            size === "xs" ? "bottom-[1px] h-[1.5px]" : "bottom-[3px] h-[2.5px]"
          )}
        />
      )}

      {items.map((item) => {
        const Icon = item.icon;
        const isActive = value === item.id;
        return (
          <motion.button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            whileTap={item.disabled ? undefined : { scale: 0.95 }}
            transition={{ type: "spring", stiffness: 650, damping: 28 }}
            onClick={() => {
              if (!item.disabled && item.id !== value) {
                onValueChange(item.id);
              }
            }}
            className={cn(
              "relative z-10 inline-flex items-center justify-center font-medium tracking-[-0.01em] whitespace-nowrap cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed",
              fullWidth && "flex-1",
              sizeStyles,
              isActive
                ? variant === "primary"
                  ? "text-primary-foreground font-semibold"
                  : "text-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground",
              itemClassName
            )}
          >
            {Icon && (
              <motion.span
                key={isActive ? "active" : "idle"}
                initial={
                  isActive && hasInitializedRef.current
                    ? { rotate: -14, scale: 0.84 }
                    : false
                }
                animate={
                  isActive
                    ? { rotate: [0, 9, -4, 0], scale: [1, 1.14, 0.97, 1] }
                    : { rotate: 0, scale: 1 }
                }
                transition={{
                  duration: 0.4,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="inline-flex shrink-0"
              >
                <Icon
                  className={cn(
                    size === "xs"
                      ? "w-2.5 h-2.5"
                      : size === "sm"
                        ? "w-3 h-3"
                        : size === "md"
                          ? "w-3.5 h-3.5"
                          : "w-4 h-4",
                    isActive && variant === "card" && "text-primary"
                  )}
                />
              </motion.span>
            )}
            <motion.span
              key={isActive ? "lbl-a" : "lbl-i"}
              initial={
                isActive && hasInitializedRef.current
                  ? { scaleX: 1.06, scaleY: 0.94 }
                  : false
              }
              animate={{ scaleX: 1, scaleY: 1 }}
              transition={{ type: "spring", stiffness: 460, damping: 22 }}
              className="inline-flex items-center gap-1 origin-center"
            >
              {item.label}
            </motion.span>
            {item.badge}
          </motion.button>
        );
      })}
    </div>
  );
}

interface StretchTabPanelProps {
  /** Changing this key triggers a subtle directional elastic reveal */
  panelKey: string;
  /** Positive = entering from right, negative = entering from left */
  direction?: number;
  className?: string;
  children: React.ReactNode;
}

/** Smooth elastic content panel reveal synced with horizontal tab switches */
export function StretchTabPanel({
  panelKey,
  direction = 1,
  className,
  children,
}: StretchTabPanelProps) {
  const prefersReduced =
    typeof window !== "undefined" &&
    (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduce-motion"));

  return (
    <motion.div
      key={panelKey}
      initial={
        prefersReduced
          ? false
          : {
              opacity: 0,
              x: direction >= 0 ? 16 : -16,
              scaleX: 1.018,
            }
      }
      animate={{ opacity: 1, x: 0, scaleX: 1 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : {
              type: "spring",
              stiffness: 380,
              damping: 26,
              mass: 0.72,
            }
      }
      className={cn("origin-center", className)}
    >
      {children}
    </motion.div>
  );
}
