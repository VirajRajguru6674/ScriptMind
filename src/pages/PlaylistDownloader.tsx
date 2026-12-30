import React, { useState, useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Youtube, Download, Loader2, ListVideo, Check, CheckSquare, Square, Settings2, DownloadCloud, Link2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import API_BASE_URL from "@/lib/api";

interface PlaylistVideo {
    id: string;
    title: string;
    thumbnail: string;
    channelTitle: string;
}

const FALLBACK_RESOLUTIONS = [
    { value: '360p', label: '360p' },
    { value: '720p', label: '720p' },
    { value: '1080p', label: '1080p' },
    { value: 'mp3', label: 'Audio Only (MP3)' },
];

export default function PlaylistDownloader() {
    const [url, setUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [videos, setVideos] = useState<PlaylistVideo[]>([]);
    const [selectedVideos, setSelectedVideos] = useState<string[]>([]);
    const [quality, setQuality] = useState('1080p');
    const [isDownloading, setIsDownloading] = useState<string | null>(null);
    const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
    const [downloadedVideos, setDownloadedVideos] = useState<Set<string>>(new Set());
    const [allowedQualities, setAllowedQualities] = useState<{ value: string; label: string }[]>(FALLBACK_RESOLUTIONS);
    const { toast } = useToast();

    useEffect(() => {
        const fetchAllowedQualities = async () => {
            try {
                const token = localStorage.getItem('token');
                const headers: Record<string, string> = {
                    'Content-Type': 'application/json'
                };
                if (token) {
                    headers['Authorization'] = `Bearer ${token}`;
                }
                const res = await fetch(`${API_BASE_URL}/allowed-qualities`, { headers });
                const data = await res.json();
                if (data.qualities?.length) {
                    setAllowedQualities(data.qualities);
                }
            } catch (err) {
                console.error("Failed to load allowed qualities", err);
            }
        };
        fetchAllowedQualities();
    }, []);

    const handleFetchPlaylist = async () => {
        if (!url) return;

        const playlistId = url.split('list=')[1]?.split('&')[0];
        if (!playlistId) {
            toast({ variant: "destructive", title: "Invalid URL", description: "Please provide a valid YouTube playlist link." });
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/playlist-info?playlistId=${playlistId}`);
            const data = await response.json();
            if (data.videos) {
                setVideos(data.videos);
                setSelectedVideos([]);
                setDownloadedVideos(new Set());
                toast({ title: "Playlist Loaded", description: `Found ${data.videos.length} videos.` });
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            toast({ variant: "destructive", title: "Fetch Failed", description: "Could not retrieve playlist contents." });
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownload = async (videoId: string, title: string, selectedQuality?: string) => {
        const qualityToUse = selectedQuality ?? quality;
        setIsDownloading(videoId);
        setDownloadProgress((p) => ({ ...p, [videoId]: 0 }));
        try {
            const token = localStorage.getItem('token');
            const blob = await new Promise<Blob>((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', `${API_BASE_URL}/download`);
                xhr.setRequestHeader('Content-Type', 'application/json');
                xhr.setRequestHeader('x-action-type', 'download');
                if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
                xhr.responseType = 'blob';
                xhr.onprogress = (e) => {
                    if (e.lengthComputable) {
                        const pct = Math.round((e.loaded / e.total) * 100);
                        setDownloadProgress((prev) => ({ ...prev, [videoId]: pct }));
                    } else {
                        setDownloadProgress((prev) => ({ ...prev, [videoId]: prev[videoId] ?? 0 }));
                    }
                };
                xhr.onload = async () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        resolve(xhr.response as Blob);
                    } else {
                        try {
                            const text = await xhr.response.text();
                            const errorData = JSON.parse(text);
                            reject(new Error(errorData.error || "Download failed"));
                        } catch (e) {
                            reject(new Error("Download failed"));
                        }
                    }
                };
                xhr.onerror = () => reject(new Error("Download failed"));
                xhr.send(JSON.stringify({ videoId, quality: qualityToUse, title }));
            });
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = `${title}.${qualityToUse === 'mp3' ? 'mp3' : 'mp4'}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);
            toast({ title: "Download complete", description: title });
            setDownloadedVideos(prev => new Set(prev).add(videoId));
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Download Error",
                description: error.message || `Failed to download ${title}`
            });
        } finally {
            setIsDownloading(null);
            setDownloadProgress((p) => {
                const next = { ...p };
                delete next[videoId];
                return next;
            });
        }
    };

    const handleBulkDownload = async () => {
        if (selectedVideos.length === 0) return;
        toast({ title: "Bulk Download", description: `Queued ${selectedVideos.length} downloads.` });

        for (const id of selectedVideos) {
            const video = videos.find(v => v.id === id);
            if (video) {
                await handleDownload(id, video.title, quality);
            }
        }
    };

    const toggleSelectAll = () => {
        if (selectedVideos.length === videos.length) {
            setSelectedVideos([]);
        } else {
            setSelectedVideos(videos.map(v => v.id));
        }
    };

    const toggleVideoSelection = (id: string) => {
        setSelectedVideos(prev =>
            prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]
        );
    };

    return (
        <div className="flex h-screen bg-background overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col min-w-0 lg:ml-[280px]">
                <PageHeader
                    title="Playlist Downloader"
                    section="Tools"
                    subtitle="Fetch & download videos from any YouTube playlist"
                    icon={Youtube}
                />

                <div className="flex-1 overflow-y-auto p-5 md:p-8">
                    <div className="max-w-7xl mx-auto w-full space-y-6 pb-12">
                        {/* Fetch Card */}
                        <div className="surface-card rounded-xl p-5 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1">
                                <div>
                                    <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Batch Export</p>
                                    <h2 className="text-lg font-bold tracking-tight text-foreground">Load a YouTube playlist</h2>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    Download individual videos or queue the full list.
                                </span>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                                <div className="relative flex-1">
                                    <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                    <Input
                                        placeholder="https://youtube.com/playlist?list=..."
                                        value={url}
                                        onChange={(e) => setUrl(e.target.value)}
                                        className="h-10 pl-10 pr-4 rounded-lg bg-background border-border focus-visible:ring-1 focus-visible:ring-primary/30 text-sm font-mono"
                                    />
                                </div>
                                <Button
                                    onClick={handleFetchPlaylist}
                                    disabled={isLoading || !url.trim()}
                                    className="h-10 px-5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm shrink-0"
                                >
                                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    {isLoading ? "Loading..." : "Fetch Playlist"}
                                </Button>
                            </div>
                        </div>

                        {videos.length > 0 && (
                            <div className="space-y-5 animate-fade-in">
                                {/* Control Toolbar */}
                                <div className="surface-card rounded-xl p-3.5 sm:px-4 flex flex-col md:flex-row md:items-center justify-between gap-3 sticky top-3 z-10">
                                    <div className="flex items-center justify-between sm:justify-start gap-3">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={toggleSelectAll}
                                            className="h-9 gap-2 text-xs font-semibold rounded-lg"
                                        >
                                            {selectedVideos.length === videos.length
                                                ? <CheckSquare className="w-3.5 h-3.5 text-primary" />
                                                : <Square className="w-3.5 h-3.5 text-muted-foreground" />}
                                            {selectedVideos.length === videos.length ? "Deselect all" : "Select all"}
                                        </Button>
                                        <div className="hidden sm:block h-5 w-px bg-border" />
                                        <span className="text-xs font-mono font-semibold text-muted-foreground tabular-nums">
                                            <span className="text-foreground">{selectedVideos.length}</span> / {videos.length} selected
                                        </span>
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                                        <Select value={quality} onValueChange={setQuality}>
                                            <SelectTrigger className="w-full sm:w-[190px] h-9 rounded-lg bg-background border-border text-xs font-medium">
                                                <Settings2 className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                                                <SelectValue placeholder="Resolution" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {allowedQualities.map((res) => (
                                                    <SelectItem key={res.value} value={res.value} className="text-xs font-medium">
                                                        {res.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>

                                        <Button
                                            size="sm"
                                            disabled={selectedVideos.length === 0 || !!isDownloading}
                                            onClick={handleBulkDownload}
                                            className="h-9 px-4 gap-2 bg-foreground text-background hover:bg-foreground/90 rounded-lg font-semibold text-xs"
                                        >
                                            <DownloadCloud className="w-3.5 h-3.5" />
                                            Download selected
                                        </Button>
                                    </div>
                                </div>

                                {/* Video Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {videos.map((v, idx) => {
                                        const isSelected = selectedVideos.includes(v.id);
                                        const isDone = downloadedVideos.has(v.id);
                                        const isBusy = isDownloading === v.id;

                                        return (
                                            <div
                                                key={v.id}
                                                className={cn(
                                                    "surface-card surface-card-hover group flex flex-col overflow-hidden rounded-xl",
                                                    isSelected && "border-primary ring-1 ring-primary/25"
                                                )}
                                            >
                                                {/* Thumbnail */}
                                                <div className="relative aspect-video w-full overflow-hidden bg-muted border-b border-border">
                                                    <img
                                                        src={v.thumbnail}
                                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                        alt={v.title}
                                                    />

                                                    <div className="absolute top-2.5 left-2.5 z-20">
                                                        <Checkbox
                                                            checked={isSelected}
                                                            onCheckedChange={() => toggleVideoSelection(v.id)}
                                                            className="w-5 h-5 rounded-md border-white/70 bg-black/55 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                                        />
                                                    </div>

                                                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono tabular-nums">
                                                        #{String(idx + 1).padStart(2, '0')}
                                                    </div>

                                                    {isBusy && (
                                                        <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center gap-2.5 p-4">
                                                            <Loader2 className="w-6 h-6 animate-spin text-white" />
                                                            <div className="w-full max-w-[140px] space-y-1 text-center">
                                                                <Progress value={downloadProgress[v.id] ?? 0} className="h-1.5 bg-white/20" />
                                                                <p className="text-[11px] font-mono font-semibold text-white tabular-nums">
                                                                    {downloadProgress[v.id] ?? 0}%
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {isDone && !isBusy && (
                                                        <div className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-mono font-semibold shadow-sm">
                                                            <Check className="w-3 h-3" />
                                                            SAVED
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Details */}
                                                <div className="p-4 flex flex-col justify-between flex-1 gap-4">
                                                    <div className="space-y-1">
                                                        <h4 className="font-semibold text-[13px] line-clamp-2 leading-snug text-card-foreground">
                                                            {v.title}
                                                        </h4>
                                                        <p className="text-xs text-muted-foreground truncate">{v.channelTitle}</p>
                                                    </div>

                                                    <div className="flex items-center justify-between pt-3 border-t border-border mt-auto">
                                                        <span className={cn(
                                                            "text-[10px] font-mono uppercase tracking-wider font-semibold",
                                                            isDone ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                                                        )}>
                                                            {isDone ? "Downloaded" : "Ready"}
                                                        </span>

                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="h-8 gap-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-foreground hover:text-background hover:border-foreground transition-colors"
                                                                    disabled={!!isDownloading}
                                                                >
                                                                    <Download className="w-3.5 h-3.5" />
                                                                    Download
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-44">
                                                                {allowedQualities.map((res) => (
                                                                    <DropdownMenuItem
                                                                        key={res.value}
                                                                        onClick={() => handleDownload(v.id, v.title, res.value)}
                                                                        className="text-xs font-medium cursor-pointer"
                                                                    >
                                                                        {res.label}
                                                                    </DropdownMenuItem>
                                                                ))}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {!videos.length && !isLoading && (
                            <div className="surface-card border-dashed rounded-xl py-20 px-6 flex flex-col items-center justify-center text-center space-y-3">
                                <div className="w-11 h-11 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground">
                                    <ListVideo className="w-5 h-5" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-semibold text-sm text-foreground">No playlist loaded</h3>
                                    <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
                                        Paste a YouTube playlist URL above and select Fetch Playlist to view downloadable videos.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
