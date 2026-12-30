import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Download, Printer, Check, Share2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface NotesActionSpinnerProps {
  onCopy: () => void;
  onExport: () => void;
  onPrint: () => void;
}

export function NotesActionSpinner({
  onCopy,
  onExport,
  onPrint,
}: NotesActionSpinnerProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
  };

  const handleMouseLeave = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 240);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  // Unified sleek capsules arranged cleanly on a compact left-side arc
  const actions = [
    {
      id: "copy",
      label: copied ? "Copied" : "Copy",
      icon: copied ? Check : Copy,
      isSuccess: copied,
      x: -54,
      y: 1,
      onClick: () => {
        onCopy();
        setCopied(true);
        setTimeout(() => {
          setCopied(false);
          setOpen(false);
        }, 700);
      },
    },
    {
      id: "export",
      label: "Export",
      icon: Download,
      isSuccess: false,
      x: -36,
      y: 48,
      onClick: () => {
        onExport();
        setOpen(false);
      },
    },
    {
      id: "print",
      label: "Print",
      icon: Printer,
      isSuccess: false,
      x: 0,
      y: 94,
      onClick: () => {
        onPrint();
        setOpen(false);
      },
    },
  ];

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative z-40 flex items-center justify-end"
    >
      {/* Soft feathered frosted-blur spotlight so nearby note text melts cleanly behind the menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.78 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.78 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{
              width: "260px",
              height: "196px",
              maskImage:
                "radial-gradient(ellipse 80% 82% at 80% 22%, #000 42%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 80% 82% at 80% 22%, #000 42%, transparent 100%)",
            }}
            className="pointer-events-none absolute -right-5 -top-3 bg-background/80 backdrop-blur-lg"
          />
        )}
      </AnimatePresence>

      {/* Delicate dashed red arc connecting the icon hubs */}
      <AnimatePresence>
        {open && (
          <motion.svg
            width="80"
            height="116"
            viewBox="0 0 80 116"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "62px 18px" }}
            className="pointer-events-none absolute right-0 top-0 overflow-visible"
          >
            <path
              d="M 8 18 Q 52 24 62 110"
              fill="none"
              stroke="hsl(var(--primary) / 0.5)"
              strokeWidth="1.5"
              strokeDasharray="3.5 4.5"
              strokeLinecap="round"
            />
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Orbiting unified glass capsules (Label + Circular Icon together as ONE crisp button) */}
      <AnimatePresence>
        {open &&
          actions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <motion.button
                key={action.id}
                type="button"
                onClick={action.onClick}
                aria-label={action.label}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.45, rotate: -18 }}
                animate={{
                  opacity: 1,
                  x: action.x,
                  y: action.y,
                  scale: 1,
                  rotate: 0,
                }}
                exit={{ opacity: 0, x: 0, y: 0, scale: 0.45, rotate: 14 }}
                transition={{
                  type: "spring",
                  stiffness: 400,
                  damping: 25,
                  delay: idx * 0.05,
                }}
                whileHover={{ x: action.x - 4, scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                className={cn(
                  "group absolute right-0 top-0 inline-flex items-center gap-2 h-9 pl-3 pr-1 rounded-full border cursor-pointer whitespace-nowrap transition-colors",
                  action.isSuccess
                    ? "bg-emerald-500/15 border-emerald-500/45 text-emerald-500 dark:text-emerald-400 shadow-[0_8px_20px_-8px_rgba(16,185,129,0.5)] backdrop-blur-md"
                    : "bg-card/95 border-border text-foreground hover:border-primary/50 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md"
                )}
              >
                <span className="text-xs font-semibold tracking-tight leading-none">
                  {action.label}
                </span>
                <span
                  className={cn(
                    "w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors",
                    action.isSuccess
                      ? "bg-emerald-500 text-white"
                      : "bg-muted border border-border/80 text-foreground/85 group-hover:bg-primary group-hover:border-primary group-hover:text-primary-foreground"
                  )}
                >
                  <Icon className="w-3.5 h-3.5 stroke-[2.2]" />
                </span>
              </motion.button>
            );
          })}
      </AnimatePresence>

      {/* Stylish Main Trigger Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Close share menu" : "Open share menu"}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.93 }}
        className={cn(
          "relative z-10 inline-flex items-center justify-center h-9 rounded-full overflow-hidden cursor-pointer shrink-0 transition-all duration-200",
          open
            ? "w-9 bg-gradient-to-b from-primary to-primary/85 border border-primary/80 text-primary-foreground shadow-[0_0_0_4px_hsl(var(--primary)/0.16),0_8px_20px_-6px_hsl(var(--primary)/0.55),inset_0_1px_0_rgba(255,255,255,0.28)]"
            : "pl-1.5 pr-3.5 gap-2 bg-card text-foreground border border-border hover:border-primary/50 hover:bg-muted/70 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]"
        )}
      >
        {/* Subtle gleam sweep on closed pill */}
        {!open && (
          <motion.span
            initial={false}
            animate={{ x: ["-130%", "230%"] }}
            transition={{
              duration: 3.4,
              repeat: Infinity,
              repeatDelay: 2.5,
              ease: "easeInOut",
            }}
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-foreground/10 to-transparent -skew-x-12"
          />
        )}

        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 22 }}
          className={cn(
            "relative z-10 w-6 h-6 rounded-full flex items-center justify-center shrink-0",
            open
              ? "bg-transparent text-primary-foreground"
              : "bg-primary text-primary-foreground shadow-sm"
          )}
        >
          {open ? (
            <X className="w-3.5 h-3.5 stroke-[2.5]" />
          ) : (
            <Share2 className="w-3 h-3 stroke-[2.3]" />
          )}
        </motion.span>

        {!open && (
          <span className="relative z-10 text-xs font-bold tracking-tight leading-none">
            Share
          </span>
        )}
      </motion.button>
    </div>
  );
}
