import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Video, Plus, CreditCard, Search, Star, Menu, ExternalLink, Trash2, Bell, Users, BookOpen } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useNotesHistory } from "@/hooks/useNotesHistory";
import { useTheme } from "@/hooks/useTheme";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";
import { useNotes } from "@/context/NotesContext";
import { StretchTabs } from "@/components/ui/stretch-tabs";

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
    onHistorySelect?: (item: any) => void;
    refreshTrigger?: number;
    onNewNote?: () => void;
    onCloseMobile?: () => void;
    /** Frosted glass sidebar when homepage uses Whole Screen backdrop */
    glassBackdrop?: boolean;
}

const navItems = [
    { to: "/", label: "Workspace", icon: BookOpen },
    { to: "/playlist", label: "Playlists", icon: Video },
    { to: "/pricing", label: "Pricing", icon: CreditCard },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/organization", label: "Organization", icon: Users },
];

export function Sidebar({ className, onHistorySelect, refreshTrigger, onNewNote, onCloseMobile, glassBackdrop }: SidebarProps) {
    const {
        history,
        filteredHistory,
        searchQuery,
        setSearchQuery,
        favoritesOnly,
        setFavoritesOnly,
        clearHistory,
        fetchHistory,
        toggleFavorite,
        deleteHistoryItem,
    } = useNotesHistory();
    const { loadHistoryItem, reset } = useNotes();
    const location = useLocation();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        fetchHistory();
    }, [refreshTrigger]);

    const handleHistorySelect = (item: any) => {
        onHistorySelect ? onHistorySelect(item) : loadHistoryItem(item);
        setOpen(false);
        onCloseMobile?.();
    };

    const SidebarContent = () => (
        <div
            className={cn(
                "flex h-full flex-col text-sidebar-foreground",
                glassBackdrop ? "bg-transparent" : "bg-sidebar-background"
            )}
        >
            {/* Brand Header */}
            <div className="flex h-16 items-center justify-between px-5 border-b border-sidebar-border shrink-0">
                <Link to="/" className="flex items-center min-w-0">
                    <BrandLogo size="md" />
                </Link>
            </div>

            <div className="flex-1 py-4 flex flex-col gap-5 overflow-hidden min-h-0">
                {/* Primary Action */}
                <div className="px-3 shrink-0 space-y-3">
                    <Button
                        className="w-full justify-start gap-2.5 h-9 px-3 text-sm font-semibold rounded-lg bg-foreground text-background hover:bg-foreground/90 shadow-sm transition-colors"
                        onClick={() => { (onNewNote || reset)(); setOpen(false); onCloseMobile?.(); }}
                    >
                        <Plus className="h-4 w-4" />
                        New Note
                    </Button>

                    {/* Navigation */}
                    <nav className="space-y-0.5">
                        {navItems.map(({ to, label, icon: Icon }) => {
                            const isActive = location.pathname === to;
                            return (
                                <Link
                                    key={to}
                                    to={to}
                                    onClick={() => { setOpen(false); onCloseMobile?.(); }}
                                    className={cn(
                                        "group relative flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13px] font-medium transition-colors",
                                        isActive
                                            ? "bg-card text-foreground border border-border shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                                            : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70 border border-transparent"
                                    )}
                                >
                                    {isActive && (
                                        <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-primary" />
                                    )}
                                    <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                                    <span className="truncate">{label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="mx-3 border-t border-sidebar-border shrink-0" />

                {/* History Section */}
                <div className="px-3 flex-1 flex flex-col min-h-0">
                    <div className="flex items-center justify-between px-2 mb-2 shrink-0">
                        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                            Library
                        </h2>
                        {history.length > 0 && (
                            <button
                                onClick={clearHistory}
                                className="text-[11px] font-medium text-muted-foreground hover:text-destructive transition-colors"
                            >
                                Clear
                            </button>
                        )}
                    </div>

                    {/* Search */}
                    {history.length > 0 && (
                        <div className="mb-2 shrink-0 relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <Input
                                placeholder="Filter notes..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-8 pl-8 text-xs bg-background border-sidebar-border rounded-lg focus-visible:ring-1 focus-visible:ring-primary/30"
                            />
                        </div>
                    )}

                    {/* All / Favorites */}
                    {history.length > 0 && (
                        <StretchTabs
                            fullWidth
                            size="sm"
                            value={favoritesOnly ? "saved" : "all"}
                            onValueChange={(v) => setFavoritesOnly(v === "saved")}
                            ariaLabel="Filter notes library"
                            className="bg-sidebar-accent/60 border-sidebar-border rounded-lg p-0.5 mb-2 shrink-0"
                            pillClassName="top-0.5 bottom-0.5 rounded-md"
                            items={[
                                { id: "all", label: "All" },
                                { id: "saved", label: "Saved", icon: Star },
                            ]}
                        />
                    )}

                    <ScrollArea className="flex-1 -mx-1 px-1">
                        <div className="space-y-1 pb-4">
                            {filteredHistory.length === 0 ? (
                                <div className="px-3 py-6 text-center rounded-lg border border-dashed border-sidebar-border bg-background/40">
                                    <p className="text-xs text-muted-foreground">
                                        {history.length === 0 ? "Your generated notes appear here." : "No matching notes."}
                                    </p>
                                </div>
                            ) : (
                                filteredHistory.map((item) => (
                                    <ContextMenu key={item.id}>
                                        <ContextMenuTrigger asChild>
                                            <div className="group flex items-center gap-1 rounded-lg hover:bg-card hover:border-border border border-transparent transition-colors">
                                                <button
                                                    className="flex-1 flex items-center gap-2.5 text-left py-2 px-2 min-w-0"
                                                    onClick={() => handleHistorySelect(item)}
                                                >
                                                    <div className="relative shrink-0 overflow-hidden rounded-md w-11 h-7 bg-muted border border-border/60">
                                                        <img
                                                            src={item.thumbnail}
                                                            alt={item.title}
                                                            className="w-full h-full object-cover"
                                                            loading="lazy"
                                                        />
                                                    </div>
                                                    <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                                                        <span className="truncate text-xs font-medium text-foreground/90 group-hover:text-foreground">
                                                            {item.title}
                                                        </span>
                                                        <span className="text-[10px] font-mono text-muted-foreground truncate tabular-nums">
                                                            {new Date(item.createdAt).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </button>
                                                <div className="flex items-center shrink-0 pr-1">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); toggleFavorite(item); }}
                                                        className={cn(
                                                            "p-1 rounded-md text-muted-foreground hover:text-amber-500 transition-colors",
                                                            !item.is_favorite && "opacity-0 group-hover:opacity-100"
                                                        )}
                                                        title={item.is_favorite ? "Remove from saved" : "Save note"}
                                                    >
                                                        <Star className={cn("w-3.5 h-3.5", item.is_favorite && "fill-amber-500 text-amber-500")} />
                                                    </button>
                                                </div>
                                            </div>
                                        </ContextMenuTrigger>
                                        <ContextMenuContent className="w-48">
                                            <ContextMenuItem onClick={() => handleHistorySelect(item)}>
                                                <ExternalLink className="w-4 h-4 mr-2" />
                                                Open
                                            </ContextMenuItem>
                                            <ContextMenuItem onClick={() => toggleFavorite(item)}>
                                                <Star className={cn("w-4 h-4 mr-2", item.is_favorite && "fill-amber-500 text-amber-500")} />
                                                {item.is_favorite ? "Remove from saved" : "Save note"}
                                            </ContextMenuItem>
                                            <ContextMenuItem
                                                onClick={() => deleteHistoryItem(item)}
                                                className="text-destructive focus:text-destructive"
                                            >
                                                <Trash2 className="w-4 h-4 mr-2" />
                                                Delete
                                            </ContextMenuItem>
                                        </ContextMenuContent>
                                    </ContextMenu>
                                ))
                            )}
                        </div>
                    </ScrollArea>
                </div>

                {/* Footer */}
                <div className="mt-auto px-3 pt-3 border-t border-sidebar-border shrink-0">
                    <div className="flex items-center justify-between gap-2">
                        <UserMenu />
                        <ThemeToggle />
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <>
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                    <Button
                        variant="outline"
                        size="icon"
                        className={cn(
                            "shrink-0 lg:hidden fixed left-3.5 top-3 z-[60] h-9 w-9 bg-card border-border shadow-sm transition-opacity duration-150",
                            open ? "opacity-0 pointer-events-none" : "opacity-100"
                        )}
                    >
                        <Menu className="h-4 w-4" />
                        <span className="sr-only">Toggle navigation menu</span>
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="flex flex-col p-0 w-[280px] border-r border-sidebar-border">
                    <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                    <SidebarContent />
                </SheetContent>
            </Sheet>

            <aside className={cn("hidden lg:block w-[280px] fixed inset-y-0 left-0 z-40", className)}>
                <div
                    className={cn(
                        "h-full w-full border-r flex flex-col overflow-hidden transition-colors duration-300",
                        glassBackdrop
                            ? "bg-sidebar-background/55 backdrop-blur-xl border-white/10"
                            : "bg-sidebar-background border-sidebar-border"
                    )}
                >
                    <SidebarContent />
                </div>
            </aside>
        </>
    );
}
