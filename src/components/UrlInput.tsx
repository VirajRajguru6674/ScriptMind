import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link2, ArrowRight, Loader2, ClipboardPaste, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KineticButton } from "@/components/ui/kinetic-button";
import { YoutubeSearchDropdown, YoutubeSearchResult, looksLikeUrl } from "@/components/YoutubeSearchDropdown";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface UrlInputProps {
  onSubmit: (url: string, manualTranscript?: string) => void;
  isLoading: boolean;
}

export function UrlInput({ onSubmit, isLoading }: UrlInputProps) {
  const [url, setUrl] = useState("");
  const [manualTranscript, setManualTranscript] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim() && isValidYoutubeUrl(url)) {
      setIsSearchOpen(false);
      onSubmit(url.trim());
    }
  };

  const handleSelectSuggestion = (item: YoutubeSearchResult) => {
    setUrl(item.url);
    setIsSearchOpen(false);
    onSubmit(item.url);
  };

  const handleManualSubmit = () => {
    if (url.trim() && manualTranscript.trim()) {
      onSubmit(url.trim(), manualTranscript.trim());
      setIsDialogOpen(false);
      setManualTranscript("");
    }
  };

  const isValidYoutubeUrl = (url: string) => {
    const pattern = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/).+/;
    return pattern.test(url);
  };

  return (
    <div className="w-full space-y-3">
      <form onSubmit={handleSubmit} className="w-full relative">
        <div className="surface-card rounded-xl p-1.5 flex items-center gap-2 focus-within:border-foreground/30 focus-within:ring-2 focus-within:ring-primary/15 transition-all">
          <div className="pl-2.5 flex items-center shrink-0 text-muted-foreground">
            {url.trim() && !looksLikeUrl(url) ? (
              <Search className="h-4 w-4 text-primary" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
          </div>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search YouTube video or paste URL..."
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            onBlur={() => setTimeout(() => setIsSearchOpen(false), 120)}
            className="flex-1 h-10 bg-transparent border-0 text-sm font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none min-w-0"
            disabled={isLoading}
          />
          {url && !isLoading && (
            <button
              type="button"
              onClick={() => {
                setUrl("");
                setIsSearchOpen(false);
                inputRef.current?.focus();
              }}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
              aria-label="Clear input"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <KineticButton
            type="submit"
            isLoading={isLoading}
            className="h-10 min-w-[52px] sm:min-w-[162px] px-4 sm:px-5 shrink-0"
            disabled={isLoading || !url.trim() || !isValidYoutubeUrl(url)}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isLoading ? (
                <motion.span
                  key="loading"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-2"
                >
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">Generating...</span>
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-2"
                >
                  <span className="hidden sm:inline">Generate notes</span>
                  <span className="sm:hidden">Go</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </motion.span>
              )}
            </AnimatePresence>
          </KineticButton>
        </div>

        <YoutubeSearchDropdown
          query={url}
          type="video"
          isOpen={isSearchOpen && !isLoading}
          onSelect={handleSelectSuggestion}
          onClose={() => setIsSearchOpen(false)}
        />

        {url && looksLikeUrl(url) && !isValidYoutubeUrl(url) && (
          <p className="mt-1.5 text-xs font-medium text-destructive pl-1">
            Enter a valid YouTube watch, youtu.be, or embed URL.
          </p>
        )}
      </form>

      <div className="flex items-center justify-between flex-wrap gap-2 px-1">
        <span className="text-xs text-muted-foreground">
          Supports lectures, tutorials, podcasts, and essays.
        </span>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:text-primary transition-colors underline underline-offset-4 decoration-border hover:decoration-primary"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              Paste transcript manually
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl bg-card border-border">
            <DialogHeader>
              <DialogTitle>Paste Transcript Manually</DialogTitle>
              <DialogDescription>
                Open the video on YouTube, click "..." below the player, select "Show transcript", and paste it below.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  YouTube URL
                </label>
                <Input
                  type="url"
                  placeholder="https://youtube.com/watch?v=..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="h-10 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Transcript Text
                </label>
                <Textarea
                  placeholder="Paste the full transcript here..."
                  value={manualTranscript}
                  onChange={(e) => setManualTranscript(e.target.value)}
                  className="min-h-[200px] resize-none text-sm"
                />
              </div>
              <KineticButton
                onClick={handleManualSubmit}
                className="w-full h-10"
                disabled={!url.trim() || !manualTranscript.trim() || !isValidYoutubeUrl(url)}
              >
                Generate Notes from Transcript
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </KineticButton>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
