import React, { useState, useEffect } from 'react';
import API_BASE_URL from "@/lib/api";
import { Helmet } from "react-helmet-async";
import { Sidebar } from "@/components/Sidebar";
import { PageHeader } from "@/components/PageHeader";
import {
    Bell,
    Check,
    Trash2,
    Search,
    Mail,
    MessageSquare,
    Send,
    Filter,
    Calendar,
    MoreVertical,
    Clock
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatDistanceToNow, format } from 'date-fns';

interface Notification {
    id: number;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    platform: string;
    status: 'unread' | 'read';
    created_at: string;
}

const Notifications = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterPlatform, setFilterPlatform] = useState<string | null>(null);

    const fetchNotifications = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/alerts`);
            const data = await response.json();
            if (Array.isArray(data)) {
                setNotifications(data);
            }
        } catch (error) {
            console.error('Failed to fetch notifications', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const markAsRead = async (id?: number) => {
        try {
            if (id) {
                await fetch(`${API_BASE_URL}/alerts/read`, { method: 'POST' });
            } else {
                await fetch(`${API_BASE_URL}/alerts/read`, { method: 'POST' });
            }
            fetchNotifications();
        } catch (error) {
            console.error('Failed to mark as read', error);
        }
    };

    const clearAll = async () => {
        try {
            await fetch(`${API_BASE_URL}/alerts`, { method: 'DELETE' });
            fetchNotifications();
        } catch (error) {
            console.error('Failed to clear notifications', error);
        }
    };

    const getPlatformIcon = (platform: string) => {
        const p = (platform || 'system').toLowerCase();
        if (p.includes('teams')) return <MessageSquare className="w-3.5 h-3.5 text-blue-500" />;
        if (p.includes('telegram')) return <Send className="w-3.5 h-3.5 text-sky-500" />;
        if (p.includes('email')) return <Mail className="w-3.5 h-3.5 text-amber-500" />;
        return <Bell className="w-3.5 h-3.5 text-primary" />;
    };

    const filteredNotifications = notifications.filter(n => {
        const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            n.message.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesPlatform = filterPlatform ? n.platform === filterPlatform : true;
        return matchesSearch && matchesPlatform;
    });

    const unreadCount = notifications.filter(n => n.status === 'unread').length;
    const platforms = Array.from(new Set(notifications.map(n => n.platform || 'system')));

    return (
        <>
            <Helmet>
                <title>Notifications - ScriptMind</title>
            </Helmet>

            <div className="flex h-screen bg-background overflow-hidden">
                <Sidebar />

                <main className="flex-1 flex flex-col min-w-0 lg:ml-[280px]">
                    <PageHeader
                        title="Notifications"
                        section="Workspace"
                        subtitle="System updates, notes alerts & activity"
                        icon={Bell}
                        badge={
                            unreadCount > 0 ? (
                                <span className="px-2 py-0.5 rounded-full bg-primary/15 border border-primary/25 text-primary text-[10px] font-mono font-semibold tabular-nums">
                                    {unreadCount} unread
                                </span>
                            ) : undefined
                        }
                        actions={
                            unreadCount > 0 ? (
                                <Button
                                    onClick={() => markAsRead()}
                                    variant="outline"
                                    size="sm"
                                    className="rounded-lg border-border text-xs font-semibold gap-1.5 h-8 px-3"
                                >
                                    <Check className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Mark all read</span>
                                </Button>
                            ) : undefined
                        }
                    />

                    {/* Page content */}
                    <div className="flex-1 overflow-y-auto p-5 md:p-8">
                        <div className="max-w-5xl mx-auto space-y-6">
                            {/* Search & Filters Card */}
                            <div className="surface-card rounded-xl p-3.5 flex flex-col sm:flex-row gap-2.5 w-full">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search notifications..."
                                        className="pl-10 h-10 bg-background border-border rounded-lg focus-visible:ring-1 focus-visible:ring-primary/30 text-sm"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="outline"
                                                className="h-10 px-3.5 rounded-lg border-border bg-background font-medium text-xs gap-2"
                                            >
                                                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                                                {filterPlatform || "All Platforms"}
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-44">
                                            <DropdownMenuItem onClick={() => setFilterPlatform(null)} className="text-xs cursor-pointer">
                                                All Platforms
                                            </DropdownMenuItem>
                                            {platforms.map(p => (
                                                <DropdownMenuItem key={p} onClick={() => setFilterPlatform(p)} className="text-xs cursor-pointer">
                                                    {p}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="h-10 w-10 rounded-lg border-border bg-background shrink-0"
                                        onClick={fetchNotifications}
                                        title="Refresh"
                                    >
                                        <Clock className="w-4 h-4" />
                                    </Button>
                                    {notifications.length > 0 && (
                                        <Button
                                            onClick={clearAll}
                                            variant="outline"
                                            className="h-10 px-3.5 rounded-lg border-destructive/25 text-destructive hover:bg-destructive/10 text-xs font-semibold gap-1.5 shrink-0"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            Clear all
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Notifications List Card */}
                            <div className="surface-card rounded-xl overflow-hidden">
                                <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/35">
                                    <h2 className="text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-wider">
                                        Activity Log
                                    </h2>
                                    <Badge variant="outline" className="font-mono text-[10px] tabular-nums bg-card border-border text-foreground">
                                        {filteredNotifications.length} total
                                    </Badge>
                                </div>

                                {isLoading ? (
                                    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                                        <Clock className="w-6 h-6 animate-spin opacity-50 mb-3" />
                                        <p className="text-xs font-medium">Loading notifications...</p>
                                    </div>
                                ) : filteredNotifications.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
                                        <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center mb-3 text-muted-foreground">
                                            <Bell className="w-4 h-4" />
                                        </div>
                                        <p className="text-sm font-semibold text-foreground">No notifications found</p>
                                        <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or platform filter.</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-border">
                                        {filteredNotifications.map((n) => (
                                            <div
                                                key={n.id}
                                                className={cn(
                                                    "group flex gap-3.5 items-start px-5 py-4 transition-colors hover:bg-muted/40",
                                                    n.status === 'unread' && "bg-primary/[0.025]"
                                                )}
                                            >
                                                <div className={cn(
                                                    "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5",
                                                    n.type === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" :
                                                        n.type === 'warning' ? "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400" :
                                                            n.type === 'error' ? "bg-destructive/10 border-destructive/20 text-destructive" :
                                                                "bg-muted border-border text-muted-foreground"
                                                )}>
                                                    {n.type === 'success' ? <Check className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                                                </div>

                                                <div className="flex-1 min-w-0 space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        {n.status === 'unread' && (
                                                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                                        )}
                                                        <span className="font-semibold text-sm text-foreground line-clamp-1">
                                                            {n.title}
                                                        </span>
                                                        <span className="text-[11px] font-mono text-muted-foreground shrink-0 ml-auto tabular-nums">
                                                            {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                                                        </span>
                                                    </div>

                                                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                                                        {n.message}
                                                    </p>

                                                    <div className="flex items-center gap-2 pt-1">
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-border bg-muted/60 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                                                            {getPlatformIcon(n.platform)}
                                                            {n.platform || 'system'}
                                                        </span>
                                                        <span className={cn(
                                                            "inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-mono uppercase tracking-wider",
                                                            n.type === 'success' ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20" :
                                                                n.type === 'warning' ? "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20" :
                                                                    n.type === 'error' ? "text-destructive bg-destructive/10 border-destructive/20" :
                                                                        "text-muted-foreground bg-muted/60 border-border"
                                                        )}>
                                                            {n.type}
                                                        </span>
                                                    </div>
                                                </div>

                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity rounded-md shrink-0"
                                                        >
                                                            <MoreVertical className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-40">
                                                        <DropdownMenuItem onClick={() => markAsRead(n.id)} className="text-xs cursor-pointer gap-2">
                                                            <Check className="w-3.5 h-3.5" />
                                                            Mark as read
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem className="text-xs cursor-pointer gap-2 text-destructive focus:text-destructive">
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
};

export default Notifications;
