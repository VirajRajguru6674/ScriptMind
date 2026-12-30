import React, { useRef, useState } from "react";
import {
  Upload,
  Link2,
  Plus,
  Trash2,
  RotateCcw,
  Image as ImageIcon,
  Film,
  Layers,
  Frame,
  FileText,
  Sparkles,
  Maximize2,
  Monitor,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Check,
  Youtube,
} from "lucide-react";
import {
  useHeroShowcase,
  putMediaBlob,
  deleteMediaBlob,
  extractYouTubeId,
  getYouTubeThumbnail,
  type ShowcaseLayout,
  type ShowcaseScale,
  type ShowcaseAlign,
  type ShowcaseFinish,
  type ShowcaseAspect,
  type HeroMediaItem,
  type HeroMediaKind,
} from "@/lib/heroMediaStore";
import { HeroShowcase, HeroBackdrop } from "@/components/HeroShowcase";
import { StretchTabs, StretchTabPanel } from "@/components/ui/stretch-tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type EditorTab = "media" | "layout" | "light";

export const HeroShowcaseSettings: React.FC = () => {
  const { config, resolvedUrls, updateConfig, resetConfig } = useHeroShowcase();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<EditorTab>("media");
  const [tabDir, setTabDir] = useState(1);
  const [urlDraft, setUrlDraft] = useState("");
  const [urlKind, setUrlKind] = useState<HeroMediaKind>("image");
  const [uploading, setUploading] = useState(false);
  const [fullscreenPreviewOpen, setFullscreenPreviewOpen] = useState(false);

  const switchTab = (next: EditorTab) => {
    const order: EditorTab[] = ["media", "layout", "light"];
    setTabDir(order.indexOf(next) >= order.indexOf(tab) ? 1 : -1);
    setTab(next);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    if (valid.length === 0) {
      toast({
        variant: "destructive",
        title: "Unsupported file",
        description: "Upload PNG, JPG, WebP, GIF photos or MP4 / WebM / MOV videos.",
      });
      return;
    }

    setUploading(true);
    try {
      const added: HeroMediaItem[] = [];
      for (const file of valid) {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const kind: "image" | "video" = file.type.startsWith("video/") ? "video" : "image";
        await putMediaBlob(id, file);
        added.push({
          id,
          kind,
          label: file.name.replace(/\.[^.]+$/, ""),
          sourceType: "idb",
        });
      }

      updateConfig({
        items: [...config.items, ...added],
        activeItemId: config.activeItemId ?? added[0].id,
        layout: config.layout === "notes" ? "card3d" : config.layout,
      });

      toast({
        title: `Added ${added.length} item${added.length > 1 ? "s" : ""}`,
        description: "Stored locally in your browser and live on the home screen.",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Could not save media",
        description: err?.message || "IndexedDB storage error.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    const clean = urlDraft.trim();
    if (!clean) return;

    // Auto-detect any YouTube link (watch, youtu.be, shorts, embed, live)
    const ytId = extractYouTubeId(clean);
    if (ytId) {
      const item: HeroMediaItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: "youtube",
        label: `YouTube (${ytId})`,
        sourceType: "url",
        url: clean,
        youtubeId: ytId,
      };
      updateConfig({
        items: [...config.items, item],
        activeItemId: config.activeItemId ?? item.id,
        layout: config.layout === "notes" ? "card3d" : config.layout,
      });
      setUrlDraft("");
      toast({
        title: "YouTube video added",
        description: "Set to autoplay smoothly inside your Hero Stage.",
      });
      return;
    }

    if (urlKind === "youtube") {
      toast({
        variant: "destructive",
        title: "Invalid YouTube link",
        description: "Paste a valid youtube.com/watch?v=... or youtu.be/... URL.",
      });
      return;
    }

    if (!/^https?:\/\//i.test(clean) && !clean.startsWith("data:")) {
      toast({
        variant: "destructive",
        title: "Invalid URL",
        description: "Paste an https:// image, MP4 video, or YouTube link.",
      });
      return;
    }
    const inferredVideo =
      urlKind === "video" || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(clean);
    const item: HeroMediaItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: inferredVideo ? "video" : "image",
      label: inferredVideo ? "Video URL" : "Image URL",
      sourceType: "url",
      url: clean,
    };
    updateConfig({
      items: [...config.items, item],
      activeItemId: config.activeItemId ?? item.id,
      layout: config.layout === "notes" ? "card3d" : config.layout,
    });
    setUrlDraft("");
    toast({ title: `Added ${item.kind} URL` });
  };

  const handleRemove = async (item: HeroMediaItem) => {
    if (item.sourceType === "idb") {
      try {
        await deleteMediaBlob(item.id);
      } catch {
        // ignore
      }
    }
    const next = config.items.filter((i) => i.id !== item.id);
    updateConfig({
      items: next,
      activeItemId:
        config.activeItemId === item.id ? next[0]?.id ?? null : config.activeItemId,
      layout: next.length === 0 ? "notes" : config.layout,
    });
    toast({ title: "Removed media item" });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.items.length) return;
    const copy = [...config.items];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updateConfig({ items: copy });
  };

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Compact Live Preview Stage */}
      <div className="surface-card rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/35">
          <div className="flex items-center gap-2">
            <Monitor className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-foreground">
              Home Screen Preview
            </span>
            <span className="px-1.5 py-px rounded bg-muted border border-border text-[9.5px] font-mono uppercase text-muted-foreground">
              {config.scale} · {config.layout}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2.5 text-[11px] gap-1"
              onClick={() => setFullscreenPreviewOpen(true)}
            >
              <Maximize2 className="w-3 h-3" />
              Full preview
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] text-muted-foreground gap-1"
              onClick={async () => {
                await resetConfig();
                toast({ title: "Hero reset to default Notes preview" });
              }}
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </Button>
          </div>
        </div>

        <div className="relative min-h-[210px] max-h-[290px] bg-background overflow-hidden flex items-center justify-center p-4">
          {(config.scale === "fullscreen" || config.scale === "whole") && config.items.length > 0 ? (
            <>
              <HeroBackdrop config={config} resolvedUrls={resolvedUrls} />
              {config.scale === "whole" && (
                <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-sidebar-background/55 backdrop-blur-md border-r border-white/10 z-10 p-3 flex flex-col gap-2">
                  <div className="h-3 w-14 rounded bg-foreground/40" />
                  <div className="h-5 w-full rounded bg-foreground/80 mt-2" />
                  <div className="h-2.5 w-16 rounded bg-foreground/25" />
                  <div className="h-2.5 w-12 rounded bg-foreground/20" />
                </div>
              )}
              <div
                className={cn(
                  "relative z-10 w-full px-4 py-6",
                  config.scale === "whole" && "pl-28",
                  config.heroAlign === "center"
                    ? "text-center flex flex-col items-center"
                    : config.heroAlign === "right"
                      ? "text-right flex flex-col items-end"
                      : "text-left"
                )}
              >
                <div className="max-w-xs space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-card/80 border border-border text-[9.5px] font-mono uppercase text-muted-foreground backdrop-blur-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    {config.scale === "whole" ? "Whole Screen" : "Full Hero"}
                  </span>
                  <p className="text-xl font-bold tracking-tight text-foreground leading-tight">
                    Turn long videos into{" "}
                    <span className="font-serif italic font-normal text-primary">clear notes</span>
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full max-w-md scale-[0.86] origin-center">
              <HeroShowcase config={config} resolvedUrls={resolvedUrls} />
            </div>
          )}
        </div>
      </div>

      {/* Prominent One-Click Homepage Screen Placement Selector */}
      <div className="surface-card rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Homepage Screen Mode
          </Label>
          <span className="text-[10px] text-muted-foreground">
            Apply instantly across your home screen
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: "compact", label: "Side Card", desc: "Small right card" },
              { id: "large", label: "Large Side", desc: "Bigger right media" },
              { id: "fullscreen", label: "Full Hero", desc: "Covers main screen" },
              { id: "whole", label: "Whole Screen", desc: "Behind sidebar too" },
            ] as { id: ShowcaseScale; label: string; desc: string }[]
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() =>
                updateConfig({
                  scale: s.id,
                  layout: config.layout === "notes" && config.items.length > 0 ? "card3d" : config.layout,
                })
              }
              className={cn(
                "p-2.5 rounded-lg border text-left transition-colors cursor-pointer",
                config.scale === s.id
                  ? "bg-muted/80 border-primary text-foreground"
                  : "bg-background border-border text-muted-foreground hover:text-foreground"
              )}
            >
              <p className="text-xs font-semibold leading-tight">{s.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{s.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal Elastic Settings Tabs */}
      <StretchTabs<EditorTab>
        fullWidth
        size="md"
        showAccentBar
        value={tab}
        onValueChange={switchTab}
        ariaLabel="Hero stage settings"
        items={[
          {
            id: "media",
            label: "Media",
            icon: ImageIcon,
            badge:
              config.items.length > 0 ? (
                <span className="ml-0.5 px-1.5 py-px rounded-full bg-primary/15 text-primary text-[9.5px] font-mono tabular-nums">
                  {config.items.length}
                </span>
              ) : undefined,
          },
          { id: "layout", label: "Layout & Size", icon: Layers },
          { id: "light", label: "3D & Style", icon: SlidersHorizontal },
        ]}
      />

      <div className="surface-card rounded-xl p-5 sm:p-6 overflow-x-clip">
        <StretchTabPanel panelKey={tab} direction={tabDir}>
          {tab === "media" && (
            <div className="space-y-5">
              {/* Dropzone */}
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFiles(e.dataTransfer.files);
                }}
                className="w-full py-7 px-4 rounded-xl border border-dashed border-border hover:border-primary/60 bg-muted/25 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-primary">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {uploading ? "Saving media..." : "Upload photos or videos"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Drag &amp; drop one or multiple PNG, JPG, WebP, GIF, MP4, WebM, or MOV files.
                  </p>
                </div>
              </button>

              {/* URL Adder */}
              <div className="space-y-2">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Or Add by URL / YouTube Link
                </Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <StretchTabs<HeroMediaKind>
                    size="sm"
                    value={urlKind}
                    onValueChange={setUrlKind}
                    ariaLabel="URL media type"
                    className="shrink-0"
                    items={[
                      { id: "image", label: "Photo", icon: ImageIcon },
                      { id: "video", label: "Video", icon: Film },
                      { id: "youtube", label: "YouTube", icon: Youtube },
                    ]}
                  />
                  <div className="relative flex-1">
                    <Link2 className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddUrl()}
                      placeholder={
                        urlKind === "youtube"
                          ? "https://www.youtube.com/watch?v=... or youtu.be/..."
                          : "https://example.com/photo.jpg, clip.mp4, or YouTube link"
                      }
                      className="pl-8 h-9 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddUrl}
                    disabled={!urlDraft.trim()}
                    className="h-9 px-3.5 text-xs gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </Button>
                </div>
              </div>

              {/* Uploaded Items List */}
              {config.items.length > 0 && (
                <div className="space-y-2.5 pt-3 border-t border-border">
                  <div className="flex items-center justify-between">
                    <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Your Media Queue ({config.items.length})
                    </Label>
                    <span className="text-[10.5px] text-muted-foreground">
                      Click any item to set it active
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {config.items.map((item, idx) => {
                      const src = resolvedUrls[item.id];
                      const isActive =
                        config.activeItemId === item.id ||
                        (!config.activeItemId && idx === 0);
                      return (
                        <div
                          key={item.id}
                          onClick={() => updateConfig({ activeItemId: item.id })}
                          className={cn(
                            "rounded-xl border bg-background overflow-hidden flex items-center gap-3 p-2 transition-colors cursor-pointer",
                            isActive
                              ? "border-primary ring-1 ring-primary/30"
                              : "border-border hover:border-primary/40"
                          )}
                        >
                          <div className="relative w-20 h-14 rounded-lg overflow-hidden bg-muted shrink-0 border border-border">
                            {item.kind === "youtube" && item.youtubeId ? (
                              <img
                                src={getYouTubeThumbnail(item.youtubeId)}
                                alt={item.label}
                                className="w-full h-full object-cover"
                              />
                            ) : src && item.kind === "video" ? (
                              <video
                                src={src}
                                muted
                                loop
                                playsInline
                                controls={false}
                                disablePictureInPicture
                                disableRemotePlayback
                                className="w-full h-full object-cover pointer-events-none select-none"
                              />
                            ) : src ? (
                              <img
                                src={src}
                                alt={item.label}
                                className="w-full h-full object-cover"
                              />
                            ) : null}
                            <span
                              className={cn(
                                "absolute bottom-1 left-1 px-1 py-px rounded text-[8.5px] font-mono uppercase text-white",
                                item.kind === "youtube" ? "bg-red-600/90" : "bg-black/70"
                              )}
                            >
                              {item.kind === "youtube" ? "YT" : item.kind}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {item.label || `Item ${idx + 1}`}
                            </p>
                            <p className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 mt-0.5">
                              {isActive ? (
                                <>
                                  <Check className="w-3 h-3 text-primary" /> Active
                                </>
                              ) : (
                                `#${idx + 1} · ${item.sourceType === "idb" ? "Stored local" : "URL"}`
                              )}
                            </p>
                          </div>

                          <div
                            className="flex flex-col gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveItem(idx, -1)}
                              className="p-1 rounded hover:bg-muted disabled:opacity-30 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === config.items.length - 1}
                              onClick={() => moveItem(idx, 1)}
                              className="p-1 rounded hover:bg-muted disabled:opacity-30 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemove(item);
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Slideshow & Video Behavior */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-border">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-foreground">Auto-cycle slideshow</p>
                      <p className="text-[11px] text-muted-foreground">When multiple items are added</p>
                    </div>
                    <Switch
                      checked={config.slideshow}
                      onCheckedChange={(v) => updateConfig({ slideshow: v })}
                    />
                  </div>
                  {config.slideshow && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Switch every</span>
                        <span className="font-mono text-foreground">{config.slideshowSec}s</span>
                      </div>
                      <Slider
                        value={[config.slideshowSec]}
                        min={3}
                        max={15}
                        step={1}
                        onValueChange={([v]) => updateConfig({ slideshowSec: v })}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-foreground">Mute video by default</p>
                      <p className="text-[11px] text-muted-foreground">Required for smooth autoplay</p>
                    </div>
                    <Switch
                      checked={config.videoMuted}
                      onCheckedChange={(v) => updateConfig({ videoMuted: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-foreground">Loop videos</p>
                      <p className="text-[11px] text-muted-foreground">Continuous ambient playback</p>
                    </div>
                    <Switch
                      checked={config.videoLoop}
                      onCheckedChange={(v) => updateConfig({ videoLoop: v })}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "layout" && (
            <div className="space-y-5">
              {/* Layout Style */}
              {config.scale !== "fullscreen" && config.scale !== "whole" && (
                <>
                  <div className="space-y-2">
                    <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Layout Style
                    </Label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(
                        [
                          { id: "notes", label: "Notes Deck", icon: FileText },
                          { id: "card3d", label: "3D Surface", icon: Sparkles },
                          { id: "stack", label: "Gallery Stack", icon: Layers },
                          { id: "frame", label: "Studio Frame", icon: Frame },
                        ] as { id: ShowcaseLayout; label: string; icon: typeof Frame }[]
                      ).map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateConfig({ layout: id })}
                          className={cn(
                            "flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                            config.layout === id
                              ? "bg-muted/70 border-primary text-foreground"
                              : "bg-background border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Icon className={cn("w-4 h-4", config.layout === id && "text-primary")} />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aspect + Fit */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                        Aspect Ratio
                      </Label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {(
                          [
                            { id: "wide", label: "16:10" },
                            { id: "landscape", label: "4:3" },
                            { id: "square", label: "1:1" },
                            { id: "portrait", label: "3:4" },
                            { id: "auto", label: "Auto" },
                          ] as { id: ShowcaseAspect; label: string }[]
                        ).map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => updateConfig({ aspect: a.id })}
                            className={cn(
                              "px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors",
                              config.aspect === a.id
                                ? "bg-muted border-primary text-foreground"
                                : "bg-background border-border text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                        Image / Video Fit
                      </Label>
                      <StretchTabs<"cover" | "contain">
                        fullWidth
                        size="sm"
                        value={config.fit}
                        onValueChange={(v) => updateConfig({ fit: v })}
                        items={[
                          { id: "cover", label: "Fill (Crop)" },
                          { id: "contain", label: "Fit Whole" },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Optional Caption */}
                  <div className="space-y-3 pt-3 border-t border-border">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-foreground">Show caption</p>
                        <p className="text-[11px] text-muted-foreground">Optional title &amp; tag under your media</p>
                      </div>
                      <Switch
                        checked={config.showCaption}
                        onCheckedChange={(v) => updateConfig({ showCaption: v })}
                      />
                    </div>
                    {config.showCaption && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Input
                          value={config.captionTitle}
                          onChange={(e) => updateConfig({ captionTitle: e.target.value })}
                          placeholder="Title (optional)"
                          className="h-9 text-xs"
                        />
                        <Input
                          value={config.captionMeta}
                          onChange={(e) => updateConfig({ captionMeta: e.target.value })}
                          placeholder="Subtitle / Tag (optional)"
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Fullscreen / Whole Screen Backdrop Controls */}
              {(config.scale === "fullscreen" || config.scale === "whole") && (
                <div className="space-y-5 pt-1">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Homepage Text Position
                    </Label>
                    <StretchTabs<ShowcaseAlign>
                      fullWidth
                      size="md"
                      showAccentBar
                      value={config.heroAlign}
                      onValueChange={(v) => updateConfig({ heroAlign: v })}
                      items={[
                        { id: "left", label: "Left" },
                        { id: "center", label: "Center" },
                        { id: "right", label: "Right" },
                      ]}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-foreground">Overlay Dim (0% = full clarity)</span>
                        <span className="font-mono text-muted-foreground">{config.backdropDim}%</span>
                      </div>
                      <Slider
                        value={[config.backdropDim]}
                        min={0}
                        max={90}
                        step={2}
                        onValueChange={([v]) => updateConfig({ backdropDim: v })}
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-foreground">Background Blur</span>
                        <span className="font-mono text-muted-foreground">{config.backdropBlur}px</span>
                      </div>
                      <Slider
                        value={[config.backdropBlur]}
                        min={0}
                        max={20}
                        step={1}
                        onValueChange={([v]) => updateConfig({ backdropBlur: v })}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "light" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Surface Lighting Finish
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      { id: "metal", label: "Metal", desc: "Crisp diagonal sheen" },
                      { id: "holo", label: "Prism", desc: "Subtle foil light" },
                      { id: "obsidian", label: "Matte", desc: "Soft diffused rim" },
                      { id: "glass", label: "Glass", desc: "Frosted edge gleam" },
                    ] as { id: ShowcaseFinish; label: string; desc: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateConfig({ finish: f.id })}
                      className={cn(
                        "p-3 rounded-xl border text-left transition-colors cursor-pointer",
                        config.finish === f.id
                          ? "bg-muted/70 border-primary text-foreground"
                          : "bg-background border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <p className="text-xs font-semibold">{f.label}</p>
                      <p className="text-[10px] font-mono text-muted-foreground mt-0.5">{f.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground">Ambient Backlight</span>
                    <span className="font-mono text-muted-foreground">{config.ambient}%</span>
                  </div>
                  <Slider
                    value={[config.ambient]}
                    max={100}
                    step={2}
                    onValueChange={([v]) => updateConfig({ ambient: v })}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground">Specular Shine</span>
                    <span className="font-mono text-muted-foreground">{config.shine}%</span>
                  </div>
                  <Slider
                    value={[config.shine]}
                    max={100}
                    step={2}
                    onValueChange={([v]) => updateConfig({ shine: v })}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground">3D Tilt Depth</span>
                    <span className="font-mono text-muted-foreground">{config.tilt}%</span>
                  </div>
                  <Slider
                    value={[config.tilt]}
                    max={100}
                    step={2}
                    onValueChange={([v]) => updateConfig({ tilt: v })}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground">Corner Radius</span>
                    <span className="font-mono text-muted-foreground">{config.radius}px</span>
                  </div>
                  <Slider
                    value={[config.radius]}
                    max={28}
                    step={1}
                    onValueChange={([v]) => updateConfig({ radius: v })}
                  />
                </div>
              </div>
            </div>
          )}
        </StretchTabPanel>
      </div>

      {/* Fullscreen Preview Dialog */}
      <Dialog open={fullscreenPreviewOpen} onOpenChange={setFullscreenPreviewOpen}>
        <DialogContent className="max-w-5xl h-[80vh] p-0 overflow-hidden bg-background border-border flex flex-col">
          <DialogHeader className="px-5 py-3 border-b border-border shrink-0">
            <DialogTitle className="text-sm font-semibold">
              Full-Screen Home Hero Preview
            </DialogTitle>
          </DialogHeader>
          <div className="relative flex-1 overflow-hidden flex items-center justify-center p-8">
            {(config.scale === "fullscreen" || config.scale === "whole") && config.items.length > 0 ? (
              <>
                <HeroBackdrop config={config} resolvedUrls={resolvedUrls} />
                {config.scale === "whole" && (
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-52 bg-sidebar-background/55 backdrop-blur-xl border-r border-white/10 z-10 p-5 space-y-3">
                    <div className="h-4 w-24 rounded bg-foreground/50" />
                    <div className="h-8 w-full rounded-lg bg-foreground/85 mt-3" />
                    <div className="h-3.5 w-3/4 rounded bg-foreground/25" />
                    <div className="h-3.5 w-2/3 rounded bg-foreground/20" />
                  </div>
                )}
                <div
                  className={cn(
                    "relative z-10 w-full flex",
                    config.scale === "whole" && "pl-52",
                    config.heroAlign === "center"
                      ? "justify-center text-center"
                      : config.heroAlign === "right"
                        ? "justify-end text-right"
                        : "justify-start text-left"
                  )}
                >
                  <div className="max-w-xl space-y-4">
                    <h2 className="text-4xl font-bold tracking-tight text-foreground">
                      Turn long videos into{" "}
                      <span className="font-serif italic font-normal text-primary">clear notes</span>{" "}
                      you actually keep.
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {config.scale === "whole"
                        ? "Whole Screen mode fills behind both the frosted sidebar and homepage."
                        : "Full Hero mode fills the entire main homepage screen edge-to-edge."}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full max-w-2xl">
                <HeroShowcase config={config} resolvedUrls={resolvedUrls} />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
