import { useEffect, useState, useCallback } from "react";

export type ShowcaseLayout = "notes" | "card3d" | "stack" | "frame";
export type ShowcaseFinish = "metal" | "holo" | "obsidian" | "glass";
export type ShowcaseAspect = "wide" | "landscape" | "square" | "portrait" | "auto";
export type ShowcaseScale = "compact" | "large" | "fullscreen" | "whole";
export type ShowcaseAlign = "left" | "center" | "right";
export type ShowcaseFit = "cover" | "contain";

export type HeroMediaKind = "image" | "video" | "youtube";

export interface HeroMediaItem {
  id: string;
  kind: HeroMediaKind;
  label: string;
  sourceType: "idb" | "url";
  /** Only populated for external URL items; IDB items store Blobs in IndexedDB */
  url?: string;
  /** Extracted 11-char video ID for YouTube items */
  youtubeId?: string;
}

/** Extract an 11-character YouTube video ID from any standard YouTube link */
export function extractYouTubeId(input: string): string | null {
  const clean = (input || "").trim();
  if (!clean) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;
  try {
    const u = new URL(clean);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const markerIdx = parts.findIndex((p) => ["embed", "shorts", "live", "v"].includes(p));
      if (markerIdx >= 0 && parts[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[markerIdx + 1])) {
        return parts[markerIdx + 1];
      }
    }
  } catch {
    const m = clean.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
    if (m) return m[1];
  }
  return null;
}

export function getYouTubeEmbedUrl(
  videoId: string,
  opts: { muted?: boolean; loop?: boolean } = {}
): string {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: opts.muted === false ? "0" : "1",
    controls: "0",
    fs: "0",
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
    iv_load_policy: "3",
    cc_load_policy: "0",
    disablekb: "1",
    autohide: "1",
  });
  if (opts.loop !== false) {
    params.set("loop", "1");
    params.set("playlist", videoId);
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function getYouTubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export interface HeroShowcaseConfig {
  layout: ShowcaseLayout;
  scale: ShowcaseScale;
  finish: ShowcaseFinish;
  aspect: ShowcaseAspect;
  fit: ShowcaseFit;
  ambient: number; // 0..100
  shine: number; // 0..100
  tilt: number; // 0..100
  radius: number; // 0..28
  /** Fullscreen backdrop overlay dim (0..90%) */
  backdropDim: number;
  /** Fullscreen backdrop blur (0..24px) */
  backdropBlur: number;
  /** Headline alignment when in Full Hero or Whole Screen mode */
  heroAlign: ShowcaseAlign;
  /** Slideshow auto-cycle when multiple media items exist */
  slideshow: boolean;
  slideshowSec: number; // 3..15
  /** Video behavior */
  videoMuted: boolean;
  videoLoop: boolean;
  /** Optional caption */
  showCaption: boolean;
  captionTitle: string;
  captionMeta: string;
  /** Ordered media library */
  items: HeroMediaItem[];
  activeItemId: string | null;
}

export const HERO_CONFIG_KEY = "scriptmind-hero-showcase-v2";
const HERO_EVENT = "scriptmind-hero-updated";
const IDB_NAME = "scriptmind-hero-media";
const IDB_STORE = "media";

export const DEFAULT_HERO_CONFIG: HeroShowcaseConfig = {
  layout: "notes",
  scale: "compact",
  finish: "metal",
  aspect: "wide",
  fit: "cover",
  ambient: 60,
  shine: 65,
  tilt: 60,
  radius: 18,
  backdropDim: 34,
  backdropBlur: 0,
  heroAlign: "left",
  slideshow: true,
  slideshowSec: 6,
  videoMuted: true,
  videoLoop: true,
  showCaption: false,
  captionTitle: "",
  captionMeta: "",
  items: [],
  activeItemId: null,
};

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putMediaBlob(id: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(id);
    req.onsuccess = () => resolve((req.result as Blob) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllMediaBlobs(): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadHeroConfig(): HeroShowcaseConfig {
  try {
    const raw = localStorage.getItem(HERO_CONFIG_KEY);
    if (!raw) return DEFAULT_HERO_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_HERO_CONFIG,
      ...parsed,
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return DEFAULT_HERO_CONFIG;
  }
}

export function saveHeroConfig(next: HeroShowcaseConfig): void {
  try {
    localStorage.setItem(HERO_CONFIG_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(HERO_EVENT));
  } catch {
    // ignore storage failures
  }
}

/**
 * Shared React hook that keeps HeroShowcaseConfig AND resolved ObjectURLs
 * synced live across Settings and Home screen.
 */
export function useHeroShowcase() {
  const [config, setConfigState] = useState<HeroShowcaseConfig>(loadHeroConfig);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});

  // Listen for updates saved from Settings or another tab
  useEffect(() => {
    const onUpdate = () => setConfigState(loadHeroConfig());
    window.addEventListener(HERO_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener(HERO_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  // Resolve IDB blobs into live ObjectURLs and clean up revoked URLs
  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];

    (async () => {
      const next: Record<string, string> = {};
      for (const item of config.items) {
        if (item.kind === "youtube" && item.youtubeId) {
          next[item.id] = getYouTubeEmbedUrl(item.youtubeId, {
            muted: config.videoMuted,
            loop: config.videoLoop,
          });
        } else if (item.sourceType === "url" && item.url) {
          next[item.id] = item.url;
        } else if (item.sourceType === "idb") {
          try {
            const blob = await getMediaBlob(item.id);
            if (blob && !cancelled) {
              const objUrl = URL.createObjectURL(blob);
              created.push(objUrl);
              next[item.id] = objUrl;
            }
          } catch {
            // skip missing blob
          }
        }
      }
      if (!cancelled) {
        setResolvedUrls(next);
      }
    })();

    return () => {
      cancelled = true;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [config.items, config.videoMuted, config.videoLoop]);

  const updateConfig = useCallback((partial: Partial<HeroShowcaseConfig>) => {
    setConfigState((prev) => {
      const next = { ...prev, ...partial };
      saveHeroConfig(next);
      return next;
    });
  }, []);

  const resetConfig = useCallback(async () => {
    try {
      await clearAllMediaBlobs();
    } catch {
      // ignore
    }
    setConfigState(DEFAULT_HERO_CONFIG);
    saveHeroConfig(DEFAULT_HERO_CONFIG);
  }, []);

  return { config, resolvedUrls, updateConfig, resetConfig };
}
