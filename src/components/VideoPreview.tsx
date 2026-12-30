import { motion } from "framer-motion";
import { Play } from "lucide-react";

interface VideoInfo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  description: string;
  url?: string;
}

interface VideoPreviewProps {
  video: VideoInfo | null;
  isLoading: boolean;
}

export function VideoPreview({ video, isLoading }: VideoPreviewProps) {
  if (isLoading) {
    return (
      <div className="relative w-full aspect-video bg-muted/60 overflow-hidden flex flex-col items-center justify-center gap-2.5">
        <motion.div
          animate={{ x: ["-100%", "200%"] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-foreground/[0.05] to-transparent"
        />
        <div className="relative z-10 w-11 h-11 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground shadow-sm">
          <Play className="w-4 h-4 ml-0.5" />
        </div>
        <span className="relative z-10 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          Loading preview
        </span>
      </div>
    );
  }

  if (!video) return null;

  return (
    <div className="group relative w-full aspect-video bg-neutral-950 overflow-hidden">
      <img
        src={video.thumbnail}
        alt={video.title}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

      <a
        href={`https://www.youtube.com/watch?v=${video.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute inset-0 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/25"
      >
        <div className="flex items-center gap-2 px-4 py-2 bg-card text-foreground rounded-lg text-xs font-semibold border border-border shadow-md">
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-primary">
            <path d="M8 5v14l11-7z" />
          </svg>
          Watch on YouTube
        </div>
      </a>
    </div>
  );
}
