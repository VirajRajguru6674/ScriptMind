import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Primary page heading */
  title: string;
  /** Optional parent section crumb (e.g. "Settings" or "Workspace") */
  section?: string;
  /** Optional concise descriptor — kept subtle inline on wide screens instead of a heavy 2nd row */
  subtitle?: string;
  /** Leading Lucide icon */
  icon: React.ComponentType<{ className?: string }>;
  /** Optional back arrow destination */
  backTo?: string;
  /** Optional inline status badge right beside the title */
  badge?: React.ReactNode;
  /** Optional contextual page actions */
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Effortless, airy, single-line editorial header (Linear / Vercel / Raycast feel).
 * Clean translucent glass bar, single crisp icon + typographic breadcrumb,
 * subtle divider line, zero heavy boxes or stacked subtitle clutter.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  section,
  icon: Icon,
  backTo,
  badge,
  actions,
  className,
}) => {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 w-full min-w-0 shrink-0 h-14 bg-background/75 backdrop-blur-xl border-b border-border/60",
        className
      )}
    >
      <div className="flex h-full items-center justify-between gap-4 px-5 sm:px-7">
        {/* Left: Calm Single-Line Breadcrumb */}
        <div className="flex items-center gap-2.5 pl-11 lg:pl-0 min-w-0">
          {backTo && (
            <>
              <Link
                to={backTo}
                aria-label="Go back"
                className="w-7 h-7 -ml-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 flex items-center justify-center transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
              <span className="h-3.5 w-px bg-border/80 shrink-0 hidden sm:block" />
            </>
          )}

          <Icon className="w-4 h-4 text-primary/90 shrink-0" />

          <div className="flex items-center gap-2 min-w-0">
            {section && (
              <>
                <span className="hidden sm:inline text-[13px] font-medium text-muted-foreground/75 truncate">
                  {section}
                </span>
                <span className="hidden sm:inline text-muted-foreground/40 text-xs select-none">
                  /
                </span>
              </>
            )}
            <h1 className="text-[14.5px] font-semibold tracking-[-0.02em] text-foreground truncate leading-none">
              {title}
            </h1>
            {badge && (
              <div className="hidden sm:flex items-center shrink-0 ml-1">
                {badge}
              </div>
            )}
          </div>
        </div>

        {/* Right: Clean Contextual Actions */}
        {actions && (
          <div className="flex items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
};
