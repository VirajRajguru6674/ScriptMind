import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from '@/components/Sidebar';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { KineticButton, DrawnCheck } from '@/components/ui/kinetic-button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import {
    Youtube,
    Download,
    Loader2,
    Check,
    CheckSquare,
    Square,
    DownloadCloud,
    Link2,
    ClipboardPaste,
    LayoutGrid,
    List,
    Search,
    X,
    ListVideo,
    Settings2,
    Eye,
    ArrowRight,
    CheckCircle2,
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import API_BASE_URL from '@/lib/api';
import { YoutubeSearchDropdown, YoutubeSearchResult, looksLikeUrl } from '@/components/YoutubeSearchDropdown';

interface PlaylistVideo {
    id: string;
    title: string;
    thumbnail: string;
    channelTitle: string;
    duration?: string;
}

const FALLBACK_RESOLUTIONS = [
    { value: '360p', label: '360p' },
    { value: '720p', label: '720p' },
    { value: '1080p', label: '1080p' },
    { value: 'mp3', label: 'Audio Only (MP3)' },
];

const SAMPLE_PLAYLIST: PlaylistVideo[] = [
    {
        id: 'sample-1',
        title: '01. System Design Fundamentals — Scaling Read & Write Paths',
        thumbnail: 'https://i.ytimg.com/vi/i53Gi_K3o7I/hqdefault.jpg',
        channelTitle: 'Engineering Lectures',
        duration: '18:42',
    },
    {
        id: 'sample-2',
        title: '02. Database Indexing Explained Visually (B-Trees & Hash)',
        thumbnail: 'https://i.ytimg.com/vi/HubezKbFL7E/hqdefault.jpg',
        channelTitle: 'Engineering Lectures',
        duration: '14:15',
    },
    {
        id: 'sample-3',
        title: '03. Caching Strategies — Redis Patterns in Production',
        thumbnail: 'https://i.ytimg.com/vi/U3RkDLtS7uY/hqdefault.jpg',
        channelTitle: 'Engineering Lectures',
        duration: '22:08',
    },
    {
        id: 'sample-4',
        title: '04. Message Queues & Async Workers Deep Dive',
        thumbnail: 'https://i.ytimg.com/vi/oUJbuFMyBDk/hqdefault.jpg',
        channelTitle: 'Engineering Lectures',
        duration: '16:54',
    },
];

const BUTTON_SPRING = { type: 'spring', stiffness: 450, damping: 28 } as const;

export default function PlaylistDownloader() {
    const [url, setUrl] = useState('');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [fetchSuccess, setFetchSuccess] = useState(false);
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [pasteSuccess, setPasteSuccess] = useState(false);
    const [videos, setVideos] = useState<PlaylistVideo[]>([]);
    const [selectedVideos, setSelectedVideos] = useState<string[]>([]);
    const [quality, setQuality] = useState('1080p');
    const [isDownloading, setIsDownloading] = useState<string | null>(null);
    const [isBulkActive, setIsBulkActive] = useState(false);
    const [bulkIndex, setBulkIndex] = useState(0);
    const [bulkTotal, setBulkTotal] = useState(0);
    const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
    const [downloadedVideos, setDownloadedVideos] = useState<Set<string>>(new Set());
    const [allowedQualities, setAllowedQualities] = useState<{ value: string; label: string }[]>(FALLBACK_RESOLUTIONS);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        const fetchAllowedQualities = async () => {
            try {
                const token = localStorage.getItem('token');
                const headers: Record<string, string> = {
                    'Content-Type': 'application/json',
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
                console.error('Failed to load allowed qualities', err);
            }
        };
        fetchAllowedQualities();
    }, []);

    const filteredVideos = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return videos;
        return videos.filter(
            (v) =>
                v.title.toLowerCase().includes(q) ||
                v.channelTitle.toLowerCase().includes(q)
        );
    }, [videos, searchQuery]);

    const handlePasteFromClipboard = async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (text?.trim()) {
                setUrl(text.trim());
                setPasteSuccess(true);
                setTimeout(() => setPasteSuccess(false), 1400);
            }
        } catch {
            toast({
                variant: 'destructive',
                title: 'Clipboard blocked',
                description: 'Press Ctrl+V to paste the playlist URL manually.',
            });
        }
    };

    const handleLoadPreview = () => {
        setIsPreviewMode(true);
        setVideos(SAMPLE_PLAYLIST);
        setSelectedVideos(['sample-1', 'sample-2']);
        setDownloadedVideos(new Set());
        setSearchQuery('');
        setFetchSuccess(true);
        setTimeout(() => setFetchSuccess(false), 1800);
        toast({
            title: 'Preview loaded',
            description: 'Showing a sample playlist. Paste a real YouTube link to download.',
        });
    };

    const handleExitPreview = () => {
        setIsPreviewMode(false);
        setVideos([]);
        setSelectedVideos([]);
        setDownloadedVideos(new Set());
        setSearchQuery('');
    };

    const handleFetchPlaylist = async (overrideUrl?: string) => {
        const targetUrl = (overrideUrl ?? url).trim();
        if (!targetUrl) return;

        const playlistId = targetUrl.split('list=')[1]?.split('&')[0];
        if (!playlistId) {
            toast({
                variant: 'destructive',
                title: 'Invalid URL',
                description: 'Pick a YouTube playlist suggestion or paste a valid link containing list=.',
            });
            return;
        }

        setIsSearchOpen(false);
        setIsLoading(true);
        setFetchSuccess(false);
        try {
            const response = await fetch(`${API_BASE_URL}/playlist-info?playlistId=${playlistId}`);
            const data = await response.json();
            if (data.videos) {
                setIsPreviewMode(false);
                setVideos(data.videos);
                setSelectedVideos([]);
                setDownloadedVideos(new Set());
                setSearchQuery('');
                setFetchSuccess(true);
                setTimeout(() => setFetchSuccess(false), 1800);
                toast({ title: 'Playlist Loaded', description: `Found ${data.videos.length} videos.` });
            } else {
                throw new Error(data.error);
            }
        } catch {
            toast({
                variant: 'destructive',
                title: 'Fetch Failed',
                description: 'Could not retrieve playlist contents.',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSelectPlaylistSuggestion = (item: YoutubeSearchResult) => {
        setUrl(item.url);
        setIsSearchOpen(false);
        handleFetchPlaylist(item.url);
    };

    const handleDownload = async (videoId: string, title: string, selectedQuality?: string) => {
        if (isPreviewMode || videoId.startsWith('sample-')) {
            toast({
                title: 'Sample preview',
                description: 'Paste a real YouTube playlist URL above to download actual files.',
            });
            return;
        }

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
                            reject(new Error(errorData.error || 'Download failed'));
                        } catch {
                            reject(new Error('Download failed'));
                        }
                    }
                };
                xhr.onerror = () => reject(new Error('Download failed'));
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
            toast({ title: 'Download complete', description: title });
            setDownloadedVideos((prev) => new Set(prev).add(videoId));
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Download Error',
                description: error.message || `Failed to download ${title}`,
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
        if (isPreviewMode) {
            toast({
                title: 'Sample preview',
                description: `${selectedVideos.length} videos would be queued in ${activeQualityLabel}. Paste a real playlist URL to start.`,
            });
            return;
        }
        setIsBulkActive(true);
        setBulkTotal(selectedVideos.length);
        setBulkIndex(0);
        toast({ title: 'Bulk Download', description: `Queued ${selectedVideos.length} downloads.` });

        try {
            let count = 0;
            for (const id of selectedVideos) {
                count += 1;
                setBulkIndex(count);
                const video = videos.find((v) => v.id === id);
                if (video) {
                    await handleDownload(id, video.title, quality);
                }
            }
        } finally {
            setIsBulkActive(false);
            setBulkIndex(0);
            setBulkTotal(0);
        }
    };

    const toggleSelectAll = () => {
        if (selectedVideos.length === filteredVideos.length && filteredVideos.length > 0) {
            setSelectedVideos([]);
        } else {
            setSelectedVideos(filteredVideos.map((v) => v.id));
        }
    };

    const toggleVideoSelection = (id: string) => {
        setSelectedVideos((prev) =>
            prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
        );
    };

    const activeQualityLabel =
        allowedQualities.find((q) => q.value === quality)?.label ?? quality;
    const doneCount = downloadedVideos.size;
    const allFilteredSelected =
        filteredVideos.length > 0 && selectedVideos.length === filteredVideos.length;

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
                    <div className="max-w-6xl mx-auto w-full space-y-6 pb-16">
                        {/* Clean Import Card */}
                        <motion.section
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                            className="surface-card rounded-xl p-5 md:p-6 space-y-4"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                                <div>
                                    <h2 className="text-base font-semibold tracking-tight text-foreground">
                                        Import a playlist
                                    </h2>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Paste a YouTube playlist URL to browse, filter, and download videos or audio.
                                    </p>
                                </div>

                                <AnimatePresence mode="wait">
                                    {videos.length > 0 && (
                                        <motion.div
                                            key="stats"
                                            initial={{ opacity: 0, y: 4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -4 }}
                                            className="flex items-center gap-2.5 text-xs font-mono text-muted-foreground tabular-nums"
                                        >
                                            {isPreviewMode && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-[10px] font-semibold">
                                                    Preview
                                                </span>
                                            )}
                                            <span>{videos.length} videos</span>
                                            <span className="text-border">·</span>
                                            <span>{doneCount} saved</span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2.5">
                                <div className="relative flex-1 group">
                                    {url.trim() && !looksLikeUrl(url) ? (
                                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary transition-colors pointer-events-none" />
                                    ) : (
                                        <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
                                    )}
                                    <Input
                                        placeholder="Search YouTube playlist or paste URL..."
                                        value={url}
                                        onChange={(e) => {
                                            setUrl(e.target.value);
                                            setIsSearchOpen(true);
                                        }}
                                        onFocus={() => setIsSearchOpen(true)}
                                        onBlur={() => setTimeout(() => setIsSearchOpen(false), 120)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && url.trim() && looksLikeUrl(url) && !isLoading) {
                                                handleFetchPlaylist();
                                            }
                                        }}
                                        className="h-10 pl-10 pr-20 rounded-lg bg-background border-border focus-visible:ring-1 focus-visible:ring-primary/35 focus-visible:border-primary/50 text-sm font-mono transition-colors"
                                    />
                                    <YoutubeSearchDropdown
                                        query={url}
                                        type="playlist"
                                        isOpen={isSearchOpen && !isLoading}
                                        onSelect={handleSelectPlaylistSuggestion}
                                        onClose={() => setIsSearchOpen(false)}
                                    />
                                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
                                        <AnimatePresence mode="wait" initial={false}>
                                            {url ? (
                                                <motion.button
                                                    key="clear"
                                                    type="button"
                                                    initial={{ opacity: 0, scale: 0.85 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    exit={{ opacity: 0, scale: 0.85 }}
                                                    whileHover={{ scale: 1.08 }}
                                                    whileTap={{ scale: 0.9 }}
                                                    transition={BUTTON_SPRING}
                                                    onClick={() => setUrl('')}
                                                    className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                                    aria-label="Clear URL"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </motion.button>
                                            ) : (
                                                <motion.button
                                                    key="paste"
                                                    type="button"
                                                    initial={{ opacity: 0, scale: 0.9 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    exit={{ opacity: 0, scale: 0.9 }}
                                                    whileHover={{ scale: 1.03 }}
                                                    whileTap={{ scale: 0.94 }}
                                                    transition={BUTTON_SPRING}
                                                    onClick={handlePasteFromClipboard}
                                                    className={cn(
                                                        'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors',
                                                        pasteSuccess
                                                            ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                                                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                                    )}
                                                >
                                                    {pasteSuccess ? (
                                                        <Check className="w-3.5 h-3.5" />
                                                    ) : (
                                                        <ClipboardPaste className="w-3.5 h-3.5" />
                                                    )}
                                                    {pasteSuccess ? 'Pasted' : 'Paste'}
                                                </motion.button>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>

                                <Select value={quality} onValueChange={setQuality}>
                                    <SelectTrigger className="w-full sm:w-[165px] h-10 rounded-lg bg-background border-border text-xs font-medium shrink-0 transition-colors hover:border-foreground/30">
                                        <Settings2 className="w-3.5 h-3.5 mr-2 text-muted-foreground shrink-0" />
                                        <SelectValue placeholder="Format" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {allowedQualities.map((res) => (
                                            <SelectItem key={res.value} value={res.value} className="text-xs font-medium">
                                                {res.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <KineticButton
                                    onClick={() => handleFetchPlaylist()}
                                    isLoading={isLoading}
                                    isSuccess={fetchSuccess}
                                    disabled={isLoading || !url.trim()}
                                    className="h-10 w-full sm:w-auto min-w-[154px] px-5 shrink-0"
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
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Loading...
                                            </motion.span>
                                        ) : fetchSuccess ? (
                                            <motion.span
                                                key="done"
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -8 }}
                                                transition={{ duration: 0.16 }}
                                                className="inline-flex items-center gap-1.5"
                                            >
                                                <DrawnCheck />
                                                Loaded
                                            </motion.span>
                                        ) : (
                                            <motion.span
                                                key="idle"
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -8 }}
                                                transition={{ duration: 0.16 }}
                                                className="inline-flex items-center gap-1.5"
                                            >
                                                Fetch Playlist
                                                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                                            </motion.span>
                                        )}
                                    </AnimatePresence>
                                </KineticButton>
                            </div>
                        </motion.section>

                        {/* Preview Banner */}
                        <AnimatePresence>
                            {isPreviewMode && videos.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.2 }}
                                    className="rounded-xl border border-primary/25 bg-primary/[0.06] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                    <div className="flex items-center gap-2 text-xs text-foreground">
                                        <Eye className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span>
                                            Viewing a sample playlist preview. Paste any real YouTube playlist URL above to download.
                                        </span>
                                    </div>
                                    <motion.button
                                        type="button"
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={handleExitPreview}
                                        className="text-xs font-medium text-primary hover:underline self-start sm:self-auto shrink-0"
                                    >
                                        Exit preview
                                    </motion.button>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Bulk Download Progress */}
                        <AnimatePresence>
                            {isBulkActive && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="surface-card rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 overflow-hidden"
                                >
                                    <div className="flex items-center gap-2 shrink-0 text-xs font-medium text-foreground">
                                        <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                                        Downloading {bulkIndex} of {bulkTotal}
                                    </div>
                                    <Progress
                                        value={bulkTotal > 0 ? Math.round(((bulkIndex - 1) / bulkTotal) * 100) : 0}
                                        className="h-1.5 flex-1"
                                    />
                                    <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                                        {activeQualityLabel}
                                    </span>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Main Area: Loading / Loaded / Empty Preview */}
                        <AnimatePresence mode="wait">
                            {isLoading ? (
                                <motion.div
                                    key="skeleton"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                                >
                                    {Array.from({ length: 8 }).map((_, i) => (
                                        <motion.div
                                            key={i}
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.04, duration: 0.25 }}
                                            className="surface-card rounded-xl overflow-hidden animate-pulse"
                                        >
                                            <div className="aspect-video bg-muted" />
                                            <div className="p-3.5 space-y-2">
                                                <div className="h-3.5 bg-muted rounded w-4/5" />
                                                <div className="h-3 bg-muted rounded w-1/2" />
                                            </div>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            ) : videos.length > 0 ? (
                                <motion.div
                                    key="loaded"
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.25 }}
                                    className="space-y-4"
                                >
                                    {/* Toolbar */}
                                    <div className="surface-card rounded-xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sticky top-3 z-10">
                                        <div className="flex items-center gap-3">
                                            <motion.div whileTap={{ scale: 0.96 }} transition={BUTTON_SPRING}>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={toggleSelectAll}
                                                    className="h-8 gap-1.5 text-xs font-medium rounded-lg"
                                                >
                                                    {allFilteredSelected ? (
                                                        <CheckSquare className="w-3.5 h-3.5 text-primary" />
                                                    ) : (
                                                        <Square className="w-3.5 h-3.5 text-muted-foreground" />
                                                    )}
                                                    {allFilteredSelected ? 'Deselect all' : 'Select all'}
                                                </Button>
                                            </motion.div>
                                            <span className="text-xs font-mono text-muted-foreground tabular-nums">
                                                <motion.span
                                                    key={selectedVideos.length}
                                                    initial={{ opacity: 0, y: -4 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="inline-block text-foreground font-semibold"
                                                >
                                                    {selectedVideos.length}
                                                </motion.span>{' '}
                                                / {filteredVideos.length} selected
                                            </span>
                                        </div>

                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                            <div className="relative sm:w-52">
                                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                                                <Input
                                                    placeholder="Search videos..."
                                                    value={searchQuery}
                                                    onChange={(e) => setSearchQuery(e.target.value)}
                                                    className="h-8 pl-8 pr-7 rounded-lg bg-background border-border text-xs"
                                                />
                                                {searchQuery && (
                                                    <motion.button
                                                        type="button"
                                                        whileTap={{ scale: 0.85 }}
                                                        onClick={() => setSearchQuery('')}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </motion.button>
                                                )}
                                            </div>

                                            <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5 h-8 self-start sm:self-auto">
                                                {(['grid', 'list'] as const).map((mode) => {
                                                    const active = viewMode === mode;
                                                    return (
                                                        <motion.button
                                                            key={mode}
                                                            type="button"
                                                            whileTap={{ scale: 0.92 }}
                                                            onClick={() => setViewMode(mode)}
                                                            className={cn(
                                                                'relative h-full px-2.5 rounded-md inline-flex items-center text-muted-foreground transition-colors',
                                                                active && 'text-foreground'
                                                            )}
                                                            title={mode === 'grid' ? 'Grid view' : 'List view'}
                                                        >
                                                            {active && (
                                                                <motion.span
                                                                    layoutId="playlist-view-toggle"
                                                                    transition={BUTTON_SPRING}
                                                                    className="absolute inset-0 rounded-md bg-muted"
                                                                />
                                                            )}
                                                            <span className="relative z-10">
                                                                {mode === 'grid' ? (
                                                                    <LayoutGrid className="w-3.5 h-3.5" />
                                                                ) : (
                                                                    <List className="w-3.5 h-3.5" />
                                                                )}
                                                            </span>
                                                        </motion.button>
                                                    );
                                                })}
                                            </div>

                                            <KineticButton
                                                variant="dark"
                                                disabled={selectedVideos.length === 0 || !!isDownloading}
                                                onClick={handleBulkDownload}
                                                className="h-8 w-full sm:w-auto px-3.5 gap-1.5 rounded-lg font-medium text-xs shrink-0"
                                            >
                                                <DownloadCloud className="w-3.5 h-3.5" />
                                                Download selected
                                                {selectedVideos.length > 0 ? ` (${selectedVideos.length})` : ''}
                                            </KineticButton>
                                        </div>
                                    </div>

                                    {filteredVideos.length === 0 ? (
                                        <div className="surface-card rounded-xl py-12 text-center space-y-2">
                                            <p className="text-sm font-medium text-foreground">
                                                No videos match "{searchQuery}"
                                            </p>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setSearchQuery('')}
                                                className="text-xs"
                                            >
                                                Clear search
                                            </Button>
                                        </div>
                                    ) : (
                                        <AnimatePresence mode="wait">
                                            {viewMode === 'grid' ? (
                                                <motion.div
                                                    key="grid-view"
                                                    initial={{ opacity: 0, y: 6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -6 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                                                >
                                                    {filteredVideos.map((v, idx) => {
                                                        const originalIdx = videos.findIndex((item) => item.id === v.id);
                                                        const isSelected = selectedVideos.includes(v.id);
                                                        const isDone = downloadedVideos.has(v.id);
                                                        const isBusy = isDownloading === v.id;

                                                        return (
                                                            <motion.div
                                                                key={v.id}
                                                                initial={{ opacity: 0, y: 12 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                transition={{
                                                                    delay: Math.min(idx * 0.04, 0.28),
                                                                    duration: 0.26,
                                                                    ease: [0.22, 1, 0.36, 1],
                                                                }}
                                                                className={cn(
                                                                    'surface-card group flex flex-col overflow-hidden rounded-xl transition-all duration-200',
                                                                    isSelected
                                                                        ? 'border-primary ring-1 ring-primary/20'
                                                                        : 'hover:border-foreground/20'
                                                                )}
                                                            >
                                                                <div
                                                                    onClick={() => toggleVideoSelection(v.id)}
                                                                    className="relative aspect-video w-full overflow-hidden bg-muted border-b border-border cursor-pointer"
                                                                >
                                                                    <img
                                                                        src={v.thumbnail}
                                                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                                        alt={v.title}
                                                                    />

                                                                    <div
                                                                        className="absolute top-2.5 left-2.5 z-20"
                                                                        onClick={(e) => e.stopPropagation()}
                                                                    >
                                                                        <Checkbox
                                                                            checked={isSelected}
                                                                            onCheckedChange={() => toggleVideoSelection(v.id)}
                                                                            className="w-4.5 h-4.5 rounded border-white/80 bg-black/55 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                                                        />
                                                                    </div>

                                                                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono tabular-nums">
                                                                        {v.duration ?? String(originalIdx + 1).padStart(2, '0')}
                                                                    </div>

                                                                    {isBusy && (
                                                                        <div
                                                                            className="absolute inset-0 z-30 bg-black/75 flex flex-col items-center justify-center gap-2 p-4"
                                                                            onClick={(e) => e.stopPropagation()}
                                                                        >
                                                                            <Loader2 className="w-5 h-5 animate-spin text-white" />
                                                                            <div className="w-full max-w-[130px] space-y-1 text-center">
                                                                                <Progress
                                                                                    value={downloadProgress[v.id] ?? 0}
                                                                                    className="h-1 bg-white/25"
                                                                                />
                                                                                <p className="text-[11px] font-mono text-white tabular-nums">
                                                                                    {downloadProgress[v.id] ?? 0}%
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    )}

                                                                    {isDone && !isBusy && (
                                                                        <div className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-mono font-medium">
                                                                            <Check className="w-3 h-3" />
                                                                            Saved
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                <div className="p-3.5 flex flex-col justify-between flex-1 gap-3">
                                                                    <div className="space-y-1">
                                                                        <h4 className="font-medium text-[13px] line-clamp-2 leading-snug text-card-foreground">
                                                                            {v.title}
                                                                        </h4>
                                                                        <p className="text-xs text-muted-foreground truncate">
                                                                            {v.channelTitle}
                                                                        </p>
                                                                    </div>

                                                                    <div className="flex items-center justify-between pt-2.5 border-t border-border mt-auto">
                                                                        <span
                                                                            className={cn(
                                                                                'text-[11px] font-medium',
                                                                                isDone
                                                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                                                    : isSelected
                                                                                        ? 'text-primary'
                                                                                        : 'text-muted-foreground'
                                                                            )}
                                                                        >
                                                                            {isDone
                                                                                ? 'Downloaded'
                                                                                : isSelected
                                                                                    ? 'Selected'
                                                                                    : 'Ready'}
                                                                        </span>

                                                                        <DropdownMenu>
                                                                            <DropdownMenuTrigger asChild>
                                                                                <motion.div whileTap={{ scale: 0.94 }} transition={BUTTON_SPRING}>
                                                                                    <Button
                                                                                        variant="outline"
                                                                                        size="sm"
                                                                                        className="h-7 gap-1.5 px-2.5 rounded-md text-xs font-medium hover:bg-foreground hover:text-background hover:border-foreground transition-colors"
                                                                                        disabled={!!isDownloading}
                                                                                    >
                                                                                        <Download className="w-3 h-3" />
                                                                                        Download
                                                                                    </Button>
                                                                                </motion.div>
                                                                            </DropdownMenuTrigger>
                                                                            <DropdownMenuContent align="end" className="w-44">
                                                                                {allowedQualities.map((res) => (
                                                                                    <DropdownMenuItem
                                                                                        key={res.value}
                                                                                        onClick={() =>
                                                                                            handleDownload(v.id, v.title, res.value)
                                                                                        }
                                                                                        className="text-xs cursor-pointer"
                                                                                    >
                                                                                        {res.label}
                                                                                    </DropdownMenuItem>
                                                                                ))}
                                                                            </DropdownMenuContent>
                                                                        </DropdownMenu>
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        );
                                                    })}
                                                </motion.div>
                                            ) : (
                                                <motion.div
                                                    key="list-view"
                                                    initial={{ opacity: 0, y: 6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -6 }}
                                                    transition={{ duration: 0.2 }}
                                                    className="surface-card rounded-xl overflow-hidden divide-y divide-border"
                                                >
                                                    {filteredVideos.map((v, idx) => {
                                                        const originalIdx = videos.findIndex((item) => item.id === v.id);
                                                        const isSelected = selectedVideos.includes(v.id);
                                                        const isDone = downloadedVideos.has(v.id);
                                                        const isBusy = isDownloading === v.id;

                                                        return (
                                                            <motion.div
                                                                key={v.id}
                                                                initial={{ opacity: 0, x: -6 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                transition={{ delay: Math.min(idx * 0.03, 0.24), duration: 0.2 }}
                                                                className={cn(
                                                                    'flex items-center gap-3 p-3 sm:px-4 transition-colors',
                                                                    isSelected ? 'bg-primary/[0.04]' : 'hover:bg-muted/40'
                                                                )}
                                                            >
                                                                <Checkbox
                                                                    checked={isSelected}
                                                                    onCheckedChange={() => toggleVideoSelection(v.id)}
                                                                    className="w-4 h-4 rounded shrink-0"
                                                                />
                                                                <span className="hidden sm:inline-block w-7 text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                                                                    {String(originalIdx + 1).padStart(2, '0')}
                                                                </span>
                                                                <img
                                                                    src={v.thumbnail}
                                                                    alt={v.title}
                                                                    onClick={() => toggleVideoSelection(v.id)}
                                                                    className="w-16 h-9 rounded-md object-cover border border-border shrink-0 cursor-pointer"
                                                                />
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="text-[13px] font-medium text-foreground truncate">
                                                                        {v.title}
                                                                    </p>
                                                                    <p className="text-xs text-muted-foreground truncate">
                                                                        {v.channelTitle}
                                                                        {v.duration ? ` · ${v.duration}` : ''}
                                                                    </p>
                                                                    {isBusy && (
                                                                        <div className="mt-1 flex items-center gap-2 max-w-xs">
                                                                            <Progress
                                                                                value={downloadProgress[v.id] ?? 0}
                                                                                className="h-1 flex-1"
                                                                            />
                                                                            <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
                                                                                {downloadProgress[v.id] ?? 0}%
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                <span
                                                                    className={cn(
                                                                        'hidden md:inline-block text-[11px] font-medium shrink-0',
                                                                        isDone
                                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                                            : isSelected
                                                                                ? 'text-primary'
                                                                                : 'text-muted-foreground'
                                                                    )}
                                                                >
                                                                    {isDone
                                                                        ? 'Saved'
                                                                        : isBusy
                                                                            ? 'Downloading...'
                                                                            : isSelected
                                                                                ? 'Selected'
                                                                                : 'Ready'}
                                                                </span>

                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <motion.div whileTap={{ scale: 0.94 }} transition={BUTTON_SPRING}>
                                                                            <Button
                                                                                variant="outline"
                                                                                size="sm"
                                                                                className="h-7 gap-1.5 px-2.5 rounded-md text-xs font-medium shrink-0 hover:bg-foreground hover:text-background hover:border-foreground transition-colors"
                                                                                disabled={!!isDownloading}
                                                                            >
                                                                                {isBusy ? (
                                                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                                                ) : (
                                                                                    <Download className="w-3 h-3" />
                                                                                )}
                                                                                <span className="hidden sm:inline">Download</span>
                                                                            </Button>
                                                                        </motion.div>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent align="end" className="w-44">
                                                                        {allowedQualities.map((res) => (
                                                                            <DropdownMenuItem
                                                                                key={res.value}
                                                                                onClick={() =>
                                                                                    handleDownload(v.id, v.title, res.value)
                                                                                }
                                                                                className="text-xs cursor-pointer"
                                                                            >
                                                                                {res.label}
                                                                            </DropdownMenuItem>
                                                                        ))}
                                                                    </DropdownMenuContent>
                                                                </DropdownMenu>
                                                            </motion.div>
                                                        );
                                                    })}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    )}
                                </motion.div>
                            ) : (
                                /* Clean Empty State + Sample Preview Action */
                                <motion.div
                                    key="empty"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.25 }}
                                    className="surface-card rounded-xl py-16 px-6 flex flex-col items-center justify-center text-center space-y-5"
                                >
                                    <div className="w-11 h-11 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
                                        <ListVideo className="w-5 h-5" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <h3 className="font-semibold text-sm text-foreground">
                                            No playlist loaded
                                        </h3>
                                        <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                                            Paste a YouTube playlist URL above and click Fetch Playlist to view and download videos, or explore how it works with a sample preview.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }} transition={BUTTON_SPRING}>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={handleLoadPreview}
                                                className="h-9 gap-2 px-4 rounded-lg text-xs font-medium hover:border-foreground/30 transition-colors"
                                            >
                                                <Eye className="w-3.5 h-3.5 text-primary" />
                                                Preview sample playlist
                                            </Button>
                                        </motion.div>
                                        <span className="text-[11px] font-mono text-muted-foreground/80 bg-muted/60 border border-border px-2.5 py-1.5 rounded-lg">
                                            youtube.com/playlist?list=PL...
                                        </span>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </main>
        </div>
    );
}
