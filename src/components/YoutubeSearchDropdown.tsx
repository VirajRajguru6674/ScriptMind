import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Search, PlaySquare, Video, ArrowUpRight } from 'lucide-react';
import API_BASE_URL from '@/lib/api';
import { cn } from '@/lib/utils';

export interface YoutubeSearchResult {
    id: string;
    type: 'video' | 'playlist';
    title: string;
    channelTitle: string;
    thumbnail: string;
    url: string;
}

export function looksLikeUrl(value: string): boolean {
    const v = value.trim().toLowerCase();
    if (!v) return false;
    return (
        v.startsWith('http://') ||
        v.startsWith('https://') ||
        v.includes('youtube.com') ||
        v.includes('youtu.be') ||
        v.includes('list=')
    );
}

interface YoutubeSearchDropdownProps {
    query: string;
    type: 'video' | 'playlist';
    isOpen: boolean;
    onSelect: (item: YoutubeSearchResult) => void;
    onClose: () => void;
    className?: string;
}

export function YoutubeSearchDropdown({
    query,
    type,
    isOpen,
    onSelect,
    onClose,
    className,
}: YoutubeSearchDropdownProps) {
    const [results, setResults] = useState<YoutubeSearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [error, setError] = useState<string | null>(null);

    const trimmed = query.trim();
    const shouldSearch = isOpen && trimmed.length >= 2 && !looksLikeUrl(trimmed);

    useEffect(() => {
        if (!shouldSearch) {
            setResults([]);
            setIsSearching(false);
            setActiveIndex(-1);
            setError(null);
            return;
        }

        const controller = new AbortController();
        setIsSearching(true);
        setError(null);

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `${API_BASE_URL}/youtube-search?q=${encodeURIComponent(trimmed)}&type=${type}&maxResults=6`,
                    { signal: controller.signal }
                );
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.error || 'Search failed');
                }
                setResults(Array.isArray(data.results) ? data.results : []);
                setActiveIndex(-1);
            } catch (err: any) {
                if (err.name !== 'AbortError') {
                    setError('Could not load YouTube suggestions');
                    setResults([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsSearching(false);
                }
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [trimmed, type, shouldSearch]);

    useEffect(() => {
        if (!shouldSearch) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowDown') {
                if (results.length === 0) return;
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % results.length);
            } else if (e.key === 'ArrowUp') {
                if (results.length === 0) return;
                e.preventDefault();
                setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
            } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
                e.preventDefault();
                onSelect(results[activeIndex]);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [shouldSearch, results, activeIndex, onSelect, onClose]);

    return (
        <AnimatePresence>
            {shouldSearch && (
                <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.99 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                        'absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl overflow-hidden',
                        className
                    )}
                >
                    <div className="px-3 py-2 border-b border-border/70 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-muted-foreground bg-muted/40">
                        <span className="inline-flex items-center gap-1.5">
                            <Search className="w-3 h-3" />
                            YouTube {type === 'playlist' ? 'Playlists' : 'Videos'}
                        </span>
                        <span>{isSearching ? 'Searching...' : `${results.length} results`}</span>
                    </div>

                    {isSearching ? (
                        <div className="py-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            Searching YouTube for "{trimmed}"...
                        </div>
                    ) : error ? (
                        <div className="py-5 px-4 text-center text-xs text-muted-foreground">
                            {error}
                        </div>
                    ) : results.length === 0 ? (
                        <div className="py-5 px-4 text-center text-xs text-muted-foreground">
                            No {type === 'playlist' ? 'playlists' : 'videos'} found for "{trimmed}".
                        </div>
                    ) : (
                        <ul className="max-h-[320px] overflow-y-auto divide-y divide-border/50">
                            {results.map((item, idx) => {
                                const isActive = idx === activeIndex;
                                return (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            onMouseDown={(e) => {
                                                // Prevent input blur before selection fires
                                                e.preventDefault();
                                                onSelect(item);
                                            }}
                                            onMouseEnter={() => setActiveIndex(idx)}
                                            className={cn(
                                                'w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors',
                                                isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                                            )}
                                        >
                                            <div className="relative w-20 h-11 rounded-md overflow-hidden bg-muted border border-border shrink-0">
                                                {item.thumbnail ? (
                                                    <img
                                                        src={item.thumbnail}
                                                        alt={item.title}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                                        {type === 'playlist' ? (
                                                            <PlaySquare className="w-4 h-4" />
                                                        ) : (
                                                            <Video className="w-4 h-4" />
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="text-[13px] font-medium text-foreground truncate leading-snug">
                                                    {item.title}
                                                </p>
                                                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                                    {item.channelTitle}
                                                </p>
                                            </div>

                                            <ArrowUpRight
                                                className={cn(
                                                    'w-4 h-4 shrink-0 transition-all',
                                                    isActive
                                                        ? 'text-primary translate-x-0.5 -translate-y-0.5 opacity-100'
                                                        : 'text-muted-foreground opacity-0'
                                                )}
                                            />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    );
}
