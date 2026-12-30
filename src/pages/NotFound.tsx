import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileQuestion } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6 relative">
      <Helmet>
        <title>Page not found — ScriptMind</title>
      </Helmet>

      <div
        className="pointer-events-none absolute inset-0 bg-grid-paper opacity-45 dark:opacity-25"
        style={{
          maskImage: "radial-gradient(ellipse 65% 60% at 50% 50%, #000 30%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 65% 60% at 50% 50%, #000 30%, transparent 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md surface-card rounded-2xl p-8 text-center space-y-5">
        <div className="w-11 h-11 rounded-lg bg-muted border border-border flex items-center justify-center mx-auto text-muted-foreground">
          <FileQuestion className="w-5 h-5" />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-primary font-semibold">
            Error 404
          </p>
          <h1 className="text-2xl font-bold tracking-[-0.03em] text-foreground">
            This page isn’t in the syllabus.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            No route matches{" "}
            <code className="px-1.5 py-0.5 rounded bg-muted border border-border text-xs font-mono text-foreground">
              {location.pathname}
            </code>
            . Head back to your workspace to keep studying.
          </p>
        </div>

        <Button asChild className="h-10 px-5 rounded-lg font-semibold gap-2">
          <Link to="/">
            <ArrowLeft className="w-4 h-4" />
            Return to workspace
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
