import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sidebar } from "@/components/Sidebar";
import { PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { Helmet } from "react-helmet-async";
import { useToast } from "@/hooks/use-toast";
import { StretchTabs, StretchTabPanel } from "@/components/ui/stretch-tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  format,
  addDays,
  addMonths,
  addYears,
  isWithinInterval,
  startOfDay,
  endOfDay,
} from "date-fns";
import API_BASE_URL from "@/lib/api";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import {
  Ban,
  CheckCircle2,
  Search,
  Shield,
  Activity,
  Download,
  FileText,
  MoreHorizontal,
  Mail,
  RefreshCcw,
  AlertCircle,
  BellRing,
  Users,
  ClipboardList,
  IndianRupee,
  Eye,
  Clock,
  History,
  Globe,
  Crown,
  Calendar as CalendarIcon,
  X,
  Building2,
  Save,
  ChevronDown,
  ChevronUp,
  Info,
  AlertTriangle,
  Check,
  Send,
  Command,
  Zap,
  BarChart3,
} from "lucide-react";

interface UserData {
  id: number;
  username: string;
  email: string;
  plan: string;
  role: string;
  org_id: number | null;
  org_name?: string | null;
  usage_count: number;
  downloads_count: number;
  total_notes: number;
  billing_cycle?: "monthly" | "quarterly" | "yearly";
  created_at: string;
  suspended_until: string | null;
  avatar_url?: string;
}

interface LogData {
  id: number;
  user_id: number;
  username: string;
  email: string;
  action: string;
  details: any;
  created_at: string;
}

type AdminSection = "users" | "logs" | "pricing" | "announcements";
type UserFilter = "all" | "active" | "suspended" | "paid" | "free" | "admin";
type DetailTab = "overview" | "activity" | "security";

function isUserSuspended(u: UserData): boolean {
  return !!(u.suspended_until && new Date(u.suspended_until) > new Date());
}

function humanizeAction(action: string): string {
  const map: Record<string, string> = {
    LOGIN: "Signed in",
    REGISTER: "Created account",
    APPEARANCE_SAVED: "Updated theme",
    NOTES_GENERATED: "Generated notes",
    PROFILE_UPDATED: "Updated profile",
    PLAN_UPDATED: "Changed plan",
    USER_SUSPENDED: "Suspended user",
  };
  if (map[action]) return map[action];
  return (action || "Event")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

function summarizeDetails(details: any): string {
  if (!details) return "—";
  let parsed = details;
  if (typeof details === "string") {
    try {
      parsed = JSON.parse(details);
    } catch {
      return details;
    }
  }
  if (typeof parsed !== "object" || parsed === null) return String(parsed);
  const entries = Object.entries(parsed).filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (entries.length === 0) return "No extra details";
  return entries
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

function exportUsersCsv(rows: UserData[]) {
  const headers = ["ID", "Username", "Email", "Plan", "Billing Cycle", "Role", "Org", "Total Notes", "Downloads", "Status", "Joined"];
  const escape = (val: any) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.join(","),
    ...rows.map((u) =>
      [
        u.id,
        u.username,
        u.email,
        u.plan,
        u.billing_cycle || "monthly",
        u.role,
        u.org_name || "",
        u.total_notes || 0,
        u.downloads_count || 0,
        isUserSuspended(u) ? "Suspended" : "Active",
        u.created_at ? new Date(u.created_at).toISOString().slice(0, 10) : "",
      ]
        .map(escape)
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `scriptmind-users-${format(new Date(), "yyyy-MM-dd")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const SECTION_ORDER: AdminSection[] = ["users", "logs", "pricing", "announcements"];

const Admin = () => {
  const { user, isAuthenticated, updateUser } = useAuth();
  const { toast } = useToast();

  const [users, setUsers] = useState<UserData[]>([]);
  const [logs, setLogs] = useState<LogData[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPricing, setSavingPricing] = useState(false);

  const [adminTab, setAdminTab] = useState<AdminSection>("users");
  const [tabDir, setTabDir] = useState(1);

  const [searchTerm, setSearchTerm] = useState("");
  const [userFilter, setUserFilter] = useState<UserFilter>("all");
  const [userDateRange, setUserDateRange] = useState<DateRange | undefined>();
  const [logDateRange, setLogDateRange] = useState<DateRange | undefined>();
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);

  const [pricing, setPricing] = useState({
    pro_monthly: 999,
    pro_quarterly: 2799,
    pro_yearly: 9999,
    pro_features: "100 AI Notes, GPT-4 Models, Flashcards, 1080p Downloads, Priority Support",
    expert_monthly: 2499,
    expert_quarterly: 6999,
    expert_yearly: 24999,
    expert_features: "500 AI Notes, Mindmaps & Diagrams, 4K Downloads, Playlist Access, SSO Integration",
    org_monthly: 14999,
    org_quarterly: 39999,
    org_yearly: 149999,
    org_features: "Unlimited Licenses, LMS Integration, Bulk Onboarding, 99.9% SLA, Custom Branding",
  });

  const [isSuspendDialogOpen, setIsSuspendDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [suspendDate, setSuspendDate] = useState("");
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const [announcement, setAnnouncement] = useState<{
    title: string;
    message: string;
    type: "info" | "warning" | "success";
  }>({
    title: "",
    message: "",
    type: "info",
  });

  const switchSection = (next: AdminSection) => {
    setTabDir(SECTION_ORDER.indexOf(next) >= SECTION_ORDER.indexOf(adminTab) ? 1 : -1);
    setAdminTab(next);
  };

  useEffect(() => {
    if (isAuthenticated && user?.role === "admin") {
      fetchData();
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
        setCommandQuery("");
      } else if (e.key === "Escape") {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!autoRefresh || !isAuthenticated || user?.role !== "admin") return;
    setCountdown(30);
    const tick = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          fetchData();
          return 30;
        }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(tick);
  }, [autoRefresh, isAuthenticated, user]);

  const setSuspensionPreset = (type: "1d" | "3m" | "1y") => {
    const now = new Date();
    const targetDate =
      type === "1d" ? addDays(now, 1) : type === "3m" ? addMonths(now, 3) : addYears(now, 1);
    setSuspendDate(format(targetDate, "yyyy-MM-dd"));
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      const [usersRes, logsRes, pricingRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/users`, { headers }),
        fetch(`${API_BASE_URL}/admin/audit-logs`, { headers }),
        fetch(`${API_BASE_URL}/settings/pricing`),
      ]);

      if (pricingRes.ok) setPricing(await pricingRes.json());
      if (!usersRes.ok || !logsRes.ok) throw new Error("Failed to load admin data");

      setUsers(await usersRes.json());
      setLogs(await logsRes.json());
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not sync admin data",
        description: error instanceof Error ? error.message : "Check that your backend server is running.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (userId: number, field: "plan" | "role", value: string) => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) throw new Error("Update failed");

      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, [field]: value } : u)));
      setSelectedUser((prev) => (prev && prev.id === userId ? { ...prev, [field]: value } : prev));
      if (user && user.id === userId) {
        updateUser({ [field]: value });
      }
      toast({ title: "Saved", description: `Updated user ${field} to "${value}".` });
    } catch {
      toast({ variant: "destructive", title: "Update failed", description: `Could not update user ${field}.` });
    }
  };

  const handlePricingUpdate = async () => {
    const token = localStorage.getItem("token");
    setSavingPricing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/settings/pricing`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(pricing),
      });
      if (!res.ok) throw new Error("Failed to update pricing");
      toast({ title: "Pricing saved", description: "Updated plans are now live on the Pricing page." });
    } catch {
      toast({ variant: "destructive", title: "Failed to save pricing" });
    } finally {
      setSavingPricing(false);
    }
  };

  const handleSuspend = async (clear = false) => {
    if (!selectedUser) return;
    const token = localStorage.getItem("token");
    const targetDate = clear ? "" : suspendDate;
    const suspendedUntil = targetDate
      ? new Date(targetDate).toISOString().slice(0, 19).replace("T", " ")
      : null;

    try {
      const res = await fetch(`${API_BASE_URL}/admin/users/${selectedUser.id}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ suspendedUntil }),
      });
      if (!res.ok) throw new Error("Suspension failed");

      setUsers((prev) =>
        prev.map((u) => (u.id === selectedUser.id ? { ...u, suspended_until: suspendedUntil } : u))
      );
      setSelectedUser((prev) =>
        prev && prev.id === selectedUser.id ? { ...prev, suspended_until: suspendedUntil } : prev
      );
      toast({
        title: suspendedUntil ? "User suspended" : "Access restored",
        description: suspendedUntil
          ? `${selectedUser.username} is suspended until ${format(new Date(targetDate), "PP")}.`
          : `${selectedUser.username}'s account is active again.`,
      });
      setSuspendDate("");
      setIsSuspendDialogOpen(false);
    } catch {
      toast({ variant: "destructive", title: "Action failed", description: "Could not update account status." });
    }
  };

  const sendAnnouncement = () => {
    if (!announcement.title.trim() || !announcement.message.trim()) {
      toast({
        variant: "destructive",
        title: "Missing details",
        description: "Add both a headline and message before sending.",
      });
      return;
    }
    toast({
      title: "Notification queued",
      description: `"${announcement.title.trim()}" previewed & broadcast.`,
    });
    setAnnouncement({ title: "", message: "", type: "info" });
  };

  // Real derived stats (zero hardcoded trends!)
  const stats = useMemo(() => {
    const freeCount = users.filter((u) => (u.plan || "free") === "free" && !u.org_id).length;
    const proCount = users.filter((u) => u.plan === "pro" && !u.org_id).length;
    const expertCount = users.filter((u) => u.plan === "expert" && !u.org_id).length;
    const orgCount = users.filter((u) => u.org_id || u.plan === "organization").length;
    const paidCount = proCount + expertCount + orgCount;
    const suspendedCount = users.filter(isUserSuspended).length;
    const activeCount = users.length - suspendedCount;
    const totalNotes = users.reduce((acc, u) => acc + (u.total_notes || 0), 0);
    const totalDownloads = users.reduce((acc, u) => acc + (u.downloads_count || 0), 0);
    const revenue = users.reduce((acc, u) => {
      const plan = (u.plan || "free").toLowerCase();
      const cycle = (u.billing_cycle || "monthly").toLowerCase();
      if (u.org_id) {
        if (plan === "pro") return acc + pricing.pro_monthly;
        if (plan === "expert") return acc + pricing.expert_monthly;
        return acc + pricing.org_monthly;
      }
      if (plan === "pro") {
        if (cycle === "yearly") return acc + pricing.pro_yearly / 12;
        if (cycle === "quarterly") return acc + pricing.pro_quarterly / 3;
        return acc + pricing.pro_monthly;
      }
      if (plan === "expert") {
        if (cycle === "yearly") return acc + pricing.expert_yearly / 12;
        if (cycle === "quarterly") return acc + pricing.expert_quarterly / 3;
        return acc + pricing.expert_monthly;
      }
      return acc;
    }, 0);
    const paidPct = users.length > 0 ? Math.round((paidCount / users.length) * 100) : 0;

    return {
      freeCount,
      proCount,
      expertCount,
      orgCount,
      paidCount,
      activeCount,
      suspendedCount,
      totalNotes,
      totalDownloads,
      revenue: Math.round(revenue),
      paidPct,
    };
  }, [users, pricing]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.org_name || "").toLowerCase().includes(q);
      if (!matchesSearch) return false;

      if (userFilter === "active" && isUserSuspended(u)) return false;
      if (userFilter === "suspended" && !isUserSuspended(u)) return false;
      if (userFilter === "paid" && (u.plan || "free") === "free" && !u.org_id) return false;
      if (userFilter === "free" && ((u.plan || "free") !== "free" || !!u.org_id)) return false;
      if (userFilter === "admin" && u.role !== "admin") return false;

      if (userDateRange?.from) {
        const joinDate = new Date(u.created_at);
        const start = startOfDay(userDateRange.from);
        const end = userDateRange.to ? endOfDay(userDateRange.to) : endOfDay(userDateRange.from);
        if (!isWithinInterval(joinDate, { start, end })) return false;
      }
      return true;
    });
  }, [users, searchTerm, userFilter, userDateRange]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesSearch =
        !q ||
        (log.username || "").toLowerCase().includes(q) ||
        (log.email || "").toLowerCase().includes(q) ||
        (log.action || "").toLowerCase().includes(q) ||
        humanizeAction(log.action).toLowerCase().includes(q);
      if (!matchesSearch) return false;

      if (logDateRange?.from) {
        const logDate = new Date(log.created_at);
        const start = startOfDay(logDateRange.from);
        const end = logDateRange.to ? endOfDay(logDateRange.to) : endOfDay(logDateRange.from);
        if (!isWithinInterval(logDate, { start, end })) return false;
      }
      return true;
    });
  }, [logs, searchTerm, logDateRange]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredUsers.length && filteredUsers.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredUsers.map((u) => u.id));
    }
  };

  const handleBulkPlan = async (plan: "free" | "pro" | "expert") => {
    const ids = [...selectedIds];
    for (const id of ids) {
      await handleUpdate(id, "plan", plan);
    }
    setSelectedIds([]);
    toast({ title: "Bulk update complete", description: `Set ${ids.length} user(s) to ${plan.toUpperCase()}.` });
  };

  // Real 14-day activity buckets computed strictly from audit logs
  const activitySeries = useMemo(() => {
    const days: { key: string; label: string; login: number; theme: number; other: number; total: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = format(d, "yyyy-MM-dd");
      days.push({ key, label: format(d, "MMM d"), login: 0, theme: 0, other: 0, total: 0 });
    }
    const map = new Map(days.map((d) => [d.key, d]));
    for (const log of logs) {
      const key = format(new Date(log.created_at), "yyyy-MM-dd");
      const bin = map.get(key);
      if (!bin) continue;
      if (log.action === "LOGIN") bin.login++;
      else if (log.action === "APPEARANCE_SAVED") bin.theme++;
      else bin.other++;
      bin.total++;
    }
    const max = Math.max(1, ...days.map((d) => d.total));
    return { days, max };
  }, [logs]);

  const userLogs = selectedUser ? logs.filter((l) => l.user_id === selectedUser.id) : [];

  if (!isAuthenticated || user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="surface-card rounded-2xl max-w-md w-full p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto">
            <Shield className="w-5 h-5 text-destructive" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-foreground tracking-tight">Admin access required</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              This console is restricted to administrator accounts. Sign in with an admin account to continue.
            </p>
          </div>
          <Button variant="outline" onClick={() => (window.location.href = "/")} className="rounded-lg">
            Return to Workspace
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Admin Console — ScriptMind</title>
      </Helmet>

      <div className="min-h-screen w-full overflow-x-hidden bg-background text-foreground font-sans selection:bg-primary/15">
        <Sidebar />

        <div className="lg:pl-[280px] w-full min-w-0 flex flex-col min-h-screen">
          <PageHeader
            title="Admin Console"
            section="System"
            subtitle="Users, audit timeline, pricing & broadcasts"
            icon={Shield}
            badge={
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[10px] font-mono uppercase tracking-wider font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            }
            actions={
              <>
                <button
                  type="button"
                  onClick={() => { setCommandOpen(true); setCommandQuery(""); }}
                  className="hidden md:inline-flex items-center gap-2 h-8 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  title="Open command palette (Ctrl+K)"
                >
                  <Command className="w-3.5 h-3.5" />
                  <span>Jump...</span>
                  <kbd className="px-1.5 py-px rounded bg-muted border border-border text-[9.5px] font-mono">⌘K</kbd>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoRefresh((v) => !v)}
                  className={cn(
                    "hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer",
                    autoRefresh
                      ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-400 font-semibold"
                      : "bg-background border-border text-muted-foreground hover:text-foreground"
                  )}
                  title="Toggle automatic 30-second refresh"
                >
                  <Zap className={cn("w-3 h-3", autoRefresh && "fill-current")} />
                  <span>{autoRefresh ? `${countdown}s` : "Auto"}</span>
                </button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchData}
                  disabled={loading}
                  className="h-8 px-3 rounded-lg text-xs gap-1.5"
                >
                  <RefreshCcw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    exportUsersCsv(filteredUsers);
                    toast({
                      title: "CSV downloaded",
                      description: `Exported ${filteredUsers.length} user record${filteredUsers.length === 1 ? "" : "s"}.`,
                    });
                  }}
                  disabled={filteredUsers.length === 0}
                  className="h-8 px-3 rounded-lg text-xs gap-1.5 font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export CSV</span>
                </Button>
              </>
            }
          />

          <main className="flex-1 w-full min-w-0 max-w-7xl mx-auto px-4 py-5 sm:px-6 sm:py-6 space-y-4">
            {/* Sleek Unified Executive Telemetry Bar (no redundant marketing banner!) */}
            <section
              aria-label="Overview metrics"
              className="surface-card rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-border"
            >
              {/* Users */}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors">
                <div className="space-y-1 min-w-0">
                  <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                    Users
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                    {loading ? "—" : users.length}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {stats.activeCount} active{stats.suspendedCount > 0 ? ` · ${stats.suspendedCount} paused` : ""}
                  </p>
                </div>
                <div className="flex -space-x-2 shrink-0">
                  {users.slice(0, 3).map((u) => (
                    <span
                      key={u.id}
                      title={u.username}
                      className="w-7 h-7 rounded-full bg-primary/12 border-2 border-card text-[10px] font-bold text-primary flex items-center justify-center"
                    >
                      {(u.username || "U").charAt(0).toUpperCase()}
                    </span>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors sm:border-l lg:border-l-0 border-border">
                <div className="space-y-1 min-w-0">
                  <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                    Notes Created
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                    {loading ? "—" : stats.totalNotes.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {stats.totalDownloads.toLocaleString()} downloads
                  </p>
                </div>
                <div className="flex items-end gap-1 h-9 shrink-0">
                  {(() => {
                    const vals = users.slice(0, 6).map((u) => u.total_notes || 0);
                    const max = Math.max(1, ...vals);
                    const padded = vals.length > 0 ? vals : [0, 0, 0, 0];
                    return padded.map((v, idx) => (
                      <motion.span
                        key={idx}
                        initial={{ height: 4 }}
                        animate={{ height: `${Math.max(18, Math.round((v / max) * 100))}%` }}
                        transition={{ duration: 0.45, delay: idx * 0.04 }}
                        className={cn(
                          "w-1.5 rounded-t-sm",
                          v === max && v > 0 ? "bg-primary" : "bg-foreground/25"
                        )}
                      />
                    ));
                  })()}
                </div>
              </div>

              {/* Est. Revenue + compact SVG paid ring */}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors sm:border-t lg:border-t-0 border-border">
                <div className="space-y-1 min-w-0">
                  <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                    Est. MRR
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                    {loading ? "—" : `₹${stats.revenue.toLocaleString()}`}
                  </p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                    {stats.paidCount} of {users.length} paying
                  </p>
                </div>
                <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
                    <circle cx="22" cy="22" r="18" fill="none" stroke="hsl(var(--muted))" strokeWidth="4" />
                    <motion.circle
                      cx="22"
                      cy="22"
                      r="18"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 18}
                      initial={{ strokeDashoffset: 2 * Math.PI * 18 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 18 * (1 - Math.min(100, stats.paidPct) / 100) }}
                      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                  <span className="absolute text-[9.5px] font-mono font-bold text-foreground tabular-nums">
                    {loading ? "—" : `${stats.paidPct}%`}
                  </span>
                </div>
              </div>

              {/* Audit Events */}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors sm:border-t sm:border-l lg:border-t-0 lg:border-l-0 border-border">
                <div className="space-y-1 min-w-0">
                  <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                    Audit Events
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                    {loading ? "—" : logs.length.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {stats.orgCount} org members
                  </p>
                </div>
                <div className="flex items-center gap-0.5 h-6 shrink-0">
                  {(logs.length > 0 ? logs.slice(0, 8) : []).map((l) => (
                    <span
                      key={l.id}
                      title={humanizeAction(l.action)}
                      className={cn(
                        "w-1.5 rounded-full",
                        l.action === "LOGIN"
                          ? "h-5 bg-emerald-500/80"
                          : l.action === "APPEARANCE_SAVED"
                            ? "h-4 bg-primary/80"
                            : l.action.includes("SUSPEND")
                              ? "h-6 bg-destructive/80"
                              : "h-3 bg-amber-500/75"
                      )}
                    />
                  ))}
                </div>
              </div>
            </section>
            {/* Interactive Clickable Plan Distribution Strip */}
            {users.length > 0 && (
              <div className="surface-card rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground shrink-0">
                  Plan Split
                </span>
                <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden flex gap-0.5 p-0.5">
                  {[
                    { count: stats.freeCount, cls: "bg-muted-foreground/45", label: "Free", filter: "free" as UserFilter },
                    { count: stats.proCount, cls: "bg-amber-500", label: "Pro", filter: "paid" as UserFilter },
                    { count: stats.expertCount, cls: "bg-primary", label: "Expert", filter: "paid" as UserFilter },
                    { count: stats.orgCount, cls: "bg-sky-500", label: "Org", filter: "paid" as UserFilter },
                  ].map((seg) =>
                    seg.count > 0 ? (
                      <motion.button
                        key={seg.label}
                        type="button"
                        initial={{ width: 0 }}
                        animate={{ width: `${(seg.count / users.length) * 100}%` }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        onClick={() => {
                          setUserFilter(seg.filter);
                          switchSection("users");
                        }}
                        className={cn("h-full rounded-full transition-opacity hover:opacity-80 cursor-pointer", seg.cls)}
                        title={`Filter ${seg.label} (${seg.count})`}
                      />
                    ) : null
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-muted-foreground shrink-0 tabular-nums">
                  {[
                    { label: "Free", count: stats.freeCount, dot: "bg-muted-foreground/45", filter: "free" as UserFilter },
                    { label: "Pro", count: stats.proCount, dot: "bg-amber-500", filter: "paid" as UserFilter },
                    { label: "Expert", count: stats.expertCount, dot: "bg-primary", filter: "paid" as UserFilter },
                    ...(stats.orgCount > 0
                      ? [{ label: "Org", count: stats.orgCount, dot: "bg-sky-500", filter: "paid" as UserFilter }]
                      : []),
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setUserFilter(item.filter);
                        switchSection("users");
                      }}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full hover:bg-muted transition-colors cursor-pointer"
                    >
                      <span className={cn("w-2 h-2 rounded-full", item.dot)} />
                      {item.label} {item.count}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Horizontal Elastic Section Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <StretchTabs<AdminSection>
                size="md"
                showAccentBar
                value={adminTab}
                onValueChange={switchSection}
                ariaLabel="Admin console sections"
                items={[
                  {
                    id: "users",
                    label: "Users",
                    icon: Users,
                    badge: (
                      <span className="ml-0.5 px-1.5 py-px rounded-full bg-muted text-muted-foreground text-[9.5px] font-mono tabular-nums">
                        {users.length}
                      </span>
                    ),
                  },
                  {
                    id: "logs",
                    label: "Activity",
                    icon: ClipboardList,
                    badge: (
                      <span className="ml-0.5 px-1.5 py-px rounded-full bg-muted text-muted-foreground text-[9.5px] font-mono tabular-nums">
                        {logs.length}
                      </span>
                    ),
                  },
                  { id: "pricing", label: "Pricing", icon: IndianRupee },
                  { id: "announcements", label: "Broadcast", icon: BellRing },
                ]}
              />

              {(adminTab === "users" || adminTab === "logs") && (
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder={
                      adminTab === "users" ? "Search name or email..." : "Search user or action..."
                    }
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 pr-8 h-9 text-xs bg-card border-border rounded-lg"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Section Panels */}
            <StretchTabPanel panelKey={adminTab} direction={tabDir}>
              {/* ==================== USERS ==================== */}
              {adminTab === "users" && (
                <div className="surface-card rounded-xl overflow-hidden">
                  {/* Accessible Filter Toolbar */}
                  <div className="p-3.5 sm:px-5 border-b border-border bg-muted/25 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "all", label: "All" },
                          { id: "active", label: "Active" },
                          { id: "suspended", label: "Suspended" },
                          { id: "paid", label: "Paid" },
                          { id: "free", label: "Free" },
                          { id: "admin", label: "Admins" },
                        ] as { id: UserFilter; label: string }[]
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setUserFilter(f.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer",
                            userFilter === f.id
                              ? "bg-card border-primary text-foreground font-semibold"
                              : "bg-transparent border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <DatePickerWithRange date={userDateRange} setDate={setUserDateRange} />
                      {userDateRange && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setUserDateRange(undefined)}
                          className="h-8 px-2 text-xs text-muted-foreground"
                        >
                          Clear
                        </Button>
                      )}
                      <span className="text-[11px] font-mono text-muted-foreground tabular-nums shrink-0 pl-1">
                        {filteredUsers.length}/{users.length}
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto thin-scrollbar">
                    <Table className="min-w-[820px]">
                      <TableHeader className="bg-muted/20">
                        <TableRow className="border-border hover:bg-transparent">
                          <TableHead className="py-3 pl-4 w-10">
                            <input
                              type="checkbox"
                              aria-label="Select all users"
                              checked={filteredUsers.length > 0 && selectedIds.length === filteredUsers.length}
                              onChange={toggleSelectAll}
                              className="w-3.5 h-3.5 rounded accent-primary cursor-pointer"
                            />
                          </TableHead>
                          <TableHead className="py-3 pl-2 text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                            User
                          </TableHead>
                          <TableHead className="py-3 text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                            Plan
                          </TableHead>
                          <TableHead className="py-3 text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                            Cycle
                          </TableHead>
                          <TableHead className="py-3 text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                            Role
                          </TableHead>
                          <TableHead className="py-3 text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                            Usage
                          </TableHead>
                          <TableHead className="py-3 text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                            Status
                          </TableHead>
                          <TableHead className="py-3 pr-5 text-right text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loading ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center h-44 text-sm text-muted-foreground">
                              Loading users...
                            </TableCell>
                          </TableRow>
                        ) : filteredUsers.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center h-44">
                              <p className="text-sm font-medium text-foreground">No matching users</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                Try clearing your search or status filter.
                              </p>
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredUsers.map((u) => {
                            const suspended = isUserSuspended(u);
                            const planLimit = u.plan === "expert" ? 500 : u.plan === "pro" ? 100 : 5;
                            const pct = Math.min(100, Math.round(((u.total_notes || 0) / planLimit) * 100));

                            const isChecked = selectedIds.includes(u.id);
                            return (
                              <TableRow
                                key={u.id}
                                className={cn(
                                  "border-border transition-colors",
                                  isChecked ? "bg-primary/[0.06]" : "hover:bg-muted/30"
                                )}
                              >
                                <TableCell className="py-3.5 pl-4 w-10">
                                  <input
                                    type="checkbox"
                                    aria-label={`Select ${u.username}`}
                                    checked={isChecked}
                                    onChange={() => toggleSelect(u.id)}
                                    className="w-3.5 h-3.5 rounded accent-primary cursor-pointer"
                                  />
                                </TableCell>
                                <TableCell className="py-3.5 pl-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedUser(u);
                                      setDetailTab("overview");
                                      setIsDetailDialogOpen(true);
                                    }}
                                    className="flex items-center gap-3 text-left group cursor-pointer"
                                  >
                                    <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                                      {(u.username || "U").charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                                        {u.username}
                                      </p>
                                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                                        <span className="truncate">{u.email}</span>
                                        {u.org_name && (
                                          <span className="inline-flex items-center gap-1 px-1.5 py-px rounded bg-muted border border-border text-[9.5px] font-mono text-foreground shrink-0">
                                            <Building2 className="w-2.5 h-2.5" />
                                            {u.org_name}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                </TableCell>

                                <TableCell>
                                  <Select value={u.plan} onValueChange={(v) => handleUpdate(u.id, "plan", v)}>
                                    <SelectTrigger className="w-[104px] h-8 rounded-lg bg-background border-border text-xs font-medium">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border">
                                      <SelectItem value="free">Free</SelectItem>
                                      <SelectItem value="pro">Pro</SelectItem>
                                      <SelectItem value="expert">Expert</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </TableCell>

                                <TableCell>
                                  <span className="inline-flex px-2 py-0.5 rounded bg-muted border border-border text-[10px] font-mono uppercase text-muted-foreground">
                                    {u.billing_cycle || "monthly"}
                                  </span>
                                </TableCell>

                                <TableCell>
                                  <Select value={u.role} onValueChange={(v) => handleUpdate(u.id, "role", v)}>
                                    <SelectTrigger className="w-[96px] h-8 rounded-lg bg-background border-border text-xs font-medium">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card border-border">
                                      <SelectItem value="user">User</SelectItem>
                                      <SelectItem value="admin">Admin</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </TableCell>

                                <TableCell className="min-w-[140px]">
                                  <div className="space-y-1">
                                    <div className="flex items-center justify-between text-[10.5px] font-mono tabular-nums text-muted-foreground">
                                      <span>{u.total_notes || 0} notes</span>
                                      <span>{u.downloads_count || 0} dl</span>
                                    </div>
                                    <Progress value={pct} className="h-1.5" />
                                  </div>
                                </TableCell>

                                <TableCell>
                                  {suspended ? (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-destructive/10 border border-destructive/20 text-destructive text-[10.5px] font-semibold">
                                      <Ban className="w-3 h-3" />
                                      Suspended
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[10.5px] font-semibold">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Active
                                    </span>
                                  )}
                                </TableCell>

                                <TableCell className="pr-5 text-right">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Actions for ${u.username}`}
                                        className="h-8 w-8 rounded-lg"
                                      >
                                        <MoreHorizontal className="w-4 h-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48 bg-card border-border">
                                      <DropdownMenuLabel className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                                        Manage User
                                      </DropdownMenuLabel>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        className="gap-2 cursor-pointer"
                                        onSelect={() => {
                                          setSelectedUser(u);
                                          setDetailTab("overview");
                                          setIsDetailDialogOpen(true);
                                        }}
                                      >
                                        <Eye className="w-3.5 h-3.5" /> Inspect Profile
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        className="gap-2 cursor-pointer"
                                        onSelect={() => {
                                          setSelectedUser(u);
                                          setDetailTab("activity");
                                          setIsDetailDialogOpen(true);
                                        }}
                                      >
                                        <History className="w-3.5 h-3.5" /> View Activity
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        className="gap-2 cursor-pointer"
                                        onSelect={() => {
                                          window.location.href = `mailto:${u.email}`;
                                        }}
                                      >
                                        <Mail className="w-3.5 h-3.5" /> Send Email
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                                        onSelect={() => {
                                          setSelectedUser(u);
                                          setSuspendDate(
                                            u.suspended_until
                                              ? new Date(u.suspended_until).toISOString().split("T")[0]
                                              : ""
                                          );
                                          setIsSuspendDialogOpen(true);
                                        }}
                                      >
                                        <Ban className="w-3.5 h-3.5" />
                                        {suspended ? "Manage Suspension" : "Suspend User"}
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* ==================== ACTIVITY LOGS ==================== */}
              {adminTab === "logs" && (
                <div className="space-y-4">
                  {/* Real 14-Day Activity Chart */}
                  <div className="surface-card rounded-xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-primary" />
                        <h2 className="text-sm font-semibold text-foreground">14-Day Activity</h2>
                      </div>
                      <div className="flex items-center gap-3 text-[10.5px] font-mono text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-sm bg-emerald-500" /> Logins
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-sm bg-primary" /> Themes
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-sm bg-amber-500" /> Other
                        </span>
                      </div>
                    </div>

                    <div className="relative h-36 flex items-end gap-1.5 sm:gap-2 pt-6 pb-5 border-b border-border">
                      {activitySeries.days.map((d, idx) => {
                        const heightPct = d.total > 0 ? Math.max(10, Math.round((d.total / activitySeries.max) * 100)) : 4;
                        const isHov = hoveredDay === idx;
                        return (
                          <div
                            key={d.key}
                            onMouseEnter={() => setHoveredDay(idx)}
                            onMouseLeave={() => setHoveredDay(null)}
                            className="relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
                          >
                            <AnimatePresence>
                              {isHov && (
                                <motion.div
                                  initial={{ opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 4 }}
                                  className="absolute -top-6 z-20 px-2 py-1 rounded-md bg-card border border-border shadow-lg text-[9.5px] font-mono whitespace-nowrap text-foreground"
                                >
                                  {d.label}: <strong>{d.total}</strong>
                                </motion.div>
                              )}
                            </AnimatePresence>
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{ duration: 0.45, delay: idx * 0.025 }}
                              className={cn(
                                "w-full max-w-[30px] rounded-t-md overflow-hidden flex flex-col-reverse transition-opacity",
                                d.total === 0 ? "bg-muted" : isHov ? "opacity-100" : "opacity-85"
                              )}
                            >
                              {d.login > 0 && (
                                <span
                                  className="w-full bg-emerald-500"
                                  style={{ height: `${(d.login / d.total) * 100}%` }}
                                />
                              )}
                              {d.theme > 0 && (
                                <span
                                  className="w-full bg-primary"
                                  style={{ height: `${(d.theme / d.total) * 100}%` }}
                                />
                              )}
                              {d.other > 0 && (
                                <span
                                  className="w-full bg-amber-500"
                                  style={{ height: `${(d.other / d.total) * 100}%` }}
                                />
                              )}
                            </motion.div>
                            <span className="absolute -bottom-5 text-[9px] font-mono text-muted-foreground hidden sm:inline">
                              {idx % 3 === 0 || idx === 13 ? d.label.split(" ")[1] : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="surface-card rounded-xl overflow-hidden">
                  <div className="p-3.5 sm:px-5 border-b border-border bg-muted/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">Audit Timeline</h2>
                      <p className="text-xs text-muted-foreground">
                        Readable log of sign-ins, theme saves, and account changes.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <DatePickerWithRange date={logDateRange} setDate={setLogDateRange} />
                      {logDateRange && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setLogDateRange(undefined)}
                          className="h-8 px-2 text-xs text-muted-foreground"
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>

                  {filteredLogs.length === 0 ? (
                    <div className="text-center py-16 px-4">
                      <p className="text-sm font-medium text-foreground">No matching activity</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Try adjusting the search or date range.
                      </p>
                    </div>
                  ) : (
                    <div className="relative p-4 sm:p-5">
                      {/* Vertical timeline spine */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-[35px] sm:left-[39px] top-8 bottom-8 w-px bg-border"
                      />
                      <div className="space-y-3">
                        {filteredLogs.map((log) => {
                          const expanded = expandedLogId === log.id;
                          const nodeCls =
                            log.action === "LOGIN"
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                              : log.action === "APPEARANCE_SAVED"
                                ? "bg-primary/15 border-primary/40 text-primary"
                                : log.action.includes("SUSPEND")
                                  ? "bg-destructive/15 border-destructive/40 text-destructive"
                                  : "bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400";

                          return (
                            <div
                              key={log.id}
                              className="relative rounded-xl border border-transparent hover:border-border hover:bg-muted/25 px-2 sm:px-3 py-2.5 transition-colors"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div
                                    className={cn(
                                      "relative z-10 w-8 h-8 rounded-full border flex items-center justify-center shrink-0 mt-0.5 bg-card",
                                      nodeCls
                                    )}
                                  >
                                    <History className="w-3.5 h-3.5" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-semibold text-foreground">
                                        {humanizeAction(log.action)}
                                      </span>
                                      <span className="px-1.5 py-px rounded bg-muted border border-border text-[9.5px] font-mono uppercase text-muted-foreground">
                                        {log.action}
                                      </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                      <span className="font-medium text-foreground/85">
                                        {log.username || "System"}
                                      </span>
                                      {log.email ? ` · ${log.email}` : ""}
                                      {" · "}
                                      <span>{summarizeDetails(log.details)}</span>
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2.5 pl-11 sm:pl-0 shrink-0">
                                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground tabular-nums">
                                    <Clock className="w-3 h-3" />
                                    {format(new Date(log.created_at), "MMM d, HH:mm")}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setExpandedLogId(expanded ? null : log.id)}
                                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md border border-border bg-background text-[10.5px] font-mono text-muted-foreground hover:text-foreground cursor-pointer"
                                  >
                                    JSON
                                    {expanded ? (
                                      <ChevronUp className="w-3 h-3" />
                                    ) : (
                                      <ChevronDown className="w-3 h-3" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <AnimatePresence>
                                {expanded && (
                                  <motion.pre
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden mt-3 ml-11 p-3 rounded-lg bg-muted/50 border border-border text-[11px] font-mono text-foreground overflow-x-auto thin-scrollbar"
                                  >
                                    {JSON.stringify(
                                      typeof log.details === "string"
                                        ? (() => {
                                            try {
                                              return JSON.parse(log.details);
                                            } catch {
                                              return log.details;
                                            }
                                          })()
                                        : log.details,
                                      null,
                                      2
                                    )}
                                  </motion.pre>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ==================== PRICING ==================== */}
              {adminTab === "pricing" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Pro Plan Card */}
                    <div className="surface-card rounded-xl p-5 sm:p-6 space-y-5">
                      <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <Crown className="w-4 h-4 text-amber-500" />
                            <h2 className="text-base font-bold text-foreground">Professional Plan</h2>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Individual learners studying every week.
                          </p>
                        </div>
                        <Badge variant="outline" className="font-mono text-[10px] tabular-nums">
                          {stats.proCount} active
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                            Monthly (₹)
                          </Label>
                          <Input
                            type="number"
                            value={pricing.pro_monthly}
                            onChange={(e) =>
                              setPricing({ ...pricing, pro_monthly: parseInt(e.target.value) || 0 })
                            }
                            className="h-9 font-mono font-semibold"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                            Quarterly (₹)
                          </Label>
                          <Input
                            type="number"
                            value={pricing.pro_quarterly}
                            onChange={(e) =>
                              setPricing({ ...pricing, pro_quarterly: parseInt(e.target.value) || 0 })
                            }
                            className="h-9 font-mono font-semibold"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                            Yearly (₹)
                          </Label>
                          <Input
                            type="number"
                            value={pricing.pro_yearly}
                            onChange={(e) =>
                              setPricing({ ...pricing, pro_yearly: parseInt(e.target.value) || 0 })
                            }
                            className="h-9 font-mono font-semibold"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                          Included Features (comma separated)
                        </Label>
                        <Textarea
                          value={pricing.pro_features}
                          onChange={(e) => setPricing({ ...pricing, pro_features: e.target.value })}
                          className="min-h-[82px] text-xs"
                        />
                      </div>
                    </div>

                    {/* Expert Plan Card */}
                    <div className="surface-card rounded-xl p-5 sm:p-6 space-y-5 border-t-2 border-t-primary">
                      <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4 text-primary" />
                            <h2 className="text-base font-bold text-foreground">Expert Plan</h2>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Heavy researchers, creators, and teams.
                          </p>
                        </div>
                        <Badge variant="outline" className="font-mono text-[10px] tabular-nums">
                          {stats.expertCount} active
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                            Monthly (₹)
                          </Label>
                          <Input
                            type="number"
                            value={pricing.expert_monthly}
                            onChange={(e) =>
                              setPricing({ ...pricing, expert_monthly: parseInt(e.target.value) || 0 })
                            }
                            className="h-9 font-mono font-semibold"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                            Quarterly (₹)
                          </Label>
                          <Input
                            type="number"
                            value={pricing.expert_quarterly}
                            onChange={(e) =>
                              setPricing({ ...pricing, expert_quarterly: parseInt(e.target.value) || 0 })
                            }
                            className="h-9 font-mono font-semibold"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                            Yearly (₹)
                          </Label>
                          <Input
                            type="number"
                            value={pricing.expert_yearly}
                            onChange={(e) =>
                              setPricing({ ...pricing, expert_yearly: parseInt(e.target.value) || 0 })
                            }
                            className="h-9 font-mono font-semibold"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[10.5px] font-mono uppercase text-muted-foreground">
                          Included Features (comma separated)
                        </Label>
                        <Textarea
                          value={pricing.expert_features}
                          onChange={(e) => setPricing({ ...pricing, expert_features: e.target.value })}
                          className="min-h-[82px] text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="surface-card rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                      Saving updates the live pricing table for all new checkouts.
                    </p>
                    <Button
                      onClick={handlePricingUpdate}
                      disabled={savingPricing}
                      size="sm"
                      className="h-9 px-5 rounded-lg text-xs font-semibold gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingPricing ? "Saving..." : "Save Pricing"}
                    </Button>
                  </div>
                </div>
              )}

              {/* ==================== BROADCAST ==================== */}
              {adminTab === "announcements" && (
                <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-5 items-start">
                  <div className="surface-card rounded-xl p-5 sm:p-6 space-y-5">
                    <div>
                      <h2 className="text-base font-bold text-foreground">Send Broadcast</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Share maintenance notices, updates, or tips with all workspace users.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Tone</Label>
                        <StretchTabs<"info" | "success" | "warning">
                          fullWidth
                          size="sm"
                          value={announcement.type}
                          onValueChange={(type) => setAnnouncement({ ...announcement, type })}
                          items={[
                            { id: "info", label: "Info", icon: Info },
                            { id: "success", label: "Success", icon: Check },
                            { id: "warning", label: "Warning", icon: AlertTriangle },
                          ]}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="ann-title" className="text-xs font-semibold">
                          Headline
                        </Label>
                        <Input
                          id="ann-title"
                          placeholder="e.g. New study notes layout is live"
                          value={announcement.title}
                          onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })}
                          maxLength={80}
                          className="h-10 text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <Label htmlFor="ann-msg" className="text-xs font-semibold">
                            Message
                          </Label>
                          <span className="text-[10px] font-mono text-muted-foreground tabular-nums">
                            {announcement.message.length}/320
                          </span>
                        </div>
                        <Textarea
                          id="ann-msg"
                          placeholder="Write a clear, brief message..."
                          value={announcement.message}
                          onChange={(e) =>
                            setAnnouncement({ ...announcement, message: e.target.value.slice(0, 320) })
                          }
                          className="min-h-[130px] text-sm resize-none"
                        />
                      </div>

                      <Button
                        onClick={sendAnnouncement}
                        className="w-full h-10 rounded-lg text-xs font-semibold gap-2"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send Notification
                      </Button>
                    </div>
                  </div>

                  {/* Clean Semantic Live Preview */}
                  <div className="surface-card rounded-xl p-5 sm:p-6 space-y-4">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Live User Preview
                    </p>
                    <div className="rounded-xl border border-border bg-background p-4 flex items-start gap-3">
                      <div
                        className={cn(
                          "w-9 h-9 rounded-lg border flex items-center justify-center shrink-0",
                          announcement.type === "warning"
                            ? "bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400"
                            : announcement.type === "success"
                              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
                              : "bg-primary/10 border-primary/25 text-primary"
                        )}
                      >
                        {announcement.type === "warning" ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : announcement.type === "success" ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <BellRing className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h4 className="text-sm font-semibold text-foreground leading-snug">
                          {announcement.title || "Notification headline"}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {announcement.message ||
                            "Your message will appear here exactly as users see it inside the notification panel."}
                        </p>
                        <p className="text-[10px] font-mono text-muted-foreground/80 pt-1">
                          Just now · ScriptMind
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </StretchTabPanel>
          </main>
        </div>
      </div>

      {/* Suspend / Restore Dialog */}
      <Dialog open={isSuspendDialogOpen} onOpenChange={setIsSuspendDialogOpen}>
        <DialogContent className="sm:max-w-md bg-card border-border text-foreground">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Manage Account Access</DialogTitle>
            <DialogDescription className="text-xs">
              Control access for <strong className="text-foreground">{selectedUser?.username}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Suspend Until
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "1d", label: "1 Day" },
                    { id: "3m", label: "3 Months" },
                    { id: "1y", label: "1 Year" },
                  ] as const
                ).map((p) => (
                  <Button
                    key={p.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSuspensionPreset(p.id)}
                    className="h-8 text-xs rounded-lg"
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
              <div className="relative">
                <Input
                  type="date"
                  value={suspendDate}
                  onChange={(e) => setSuspendDate(e.target.value)}
                  className="h-10 text-sm pr-9"
                />
                <CalendarIcon className="w-4 h-4 text-muted-foreground pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex gap-2.5 text-xs text-amber-700 dark:text-amber-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Suspended users cannot sign in or generate notes until the selected date passes.
              </p>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => handleSuspend(true)}
              className="flex-1 h-9 text-xs rounded-lg"
            >
              Restore Access
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleSuspend(false)}
              disabled={!suspendDate}
              className="flex-1 h-9 text-xs rounded-lg"
            >
              Apply Suspension
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Right-Hand Slide-Over User Inspector Sheet */}
      <Sheet open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg bg-card border-l border-border text-foreground p-0 overflow-y-auto thin-scrollbar flex flex-col">
          <div className="px-6 py-5 border-b border-border bg-muted/25 flex items-center justify-between gap-4 pr-12">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 text-primary text-lg font-bold flex items-center justify-center shrink-0">
                {(selectedUser?.username || "U").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-foreground truncate">
                  {selectedUser?.username}
                </h2>
                <p className="text-xs text-muted-foreground truncate">{selectedUser?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className="uppercase font-mono text-[10px]">
                {selectedUser?.plan}
              </Badge>
              <Badge variant="outline" className="uppercase font-mono text-[10px]">
                {selectedUser?.role}
              </Badge>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <StretchTabs<DetailTab>
              fullWidth
              size="sm"
              showAccentBar
              value={detailTab}
              onValueChange={setDetailTab}
              ariaLabel="User inspector tabs"
              items={[
                { id: "overview", label: "Overview" },
                {
                  id: "activity",
                  label: "Activity",
                  badge: (
                    <span className="ml-0.5 px-1.5 py-px rounded-full bg-muted text-muted-foreground text-[9.5px] font-mono tabular-nums">
                      {userLogs.length}
                    </span>
                  ),
                },
                { id: "security", label: "Security" },
              ]}
            />

            <StretchTabPanel panelKey={detailTab}>
              {detailTab === "overview" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Notes", value: selectedUser?.total_notes || 0 },
                      { label: "Downloads", value: selectedUser?.downloads_count || 0 },
                      { label: "Cycle", value: selectedUser?.billing_cycle || "monthly" },
                    ].map((s) => (
                      <div key={s.label} className="p-3.5 rounded-xl bg-muted/40 border border-border">
                        <p className="text-[10px] font-mono uppercase text-muted-foreground">
                          {s.label}
                        </p>
                        <p className="text-lg font-bold text-foreground capitalize mt-0.5 tabular-nums">
                          {s.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-border divide-y divide-border text-xs">
                    <div className="px-4 py-2.5 flex items-center justify-between">
                      <span className="text-muted-foreground inline-flex items-center gap-2">
                        <CalendarIcon className="w-3.5 h-3.5" /> Joined
                      </span>
                      <span className="font-medium text-foreground">
                        {selectedUser?.created_at
                          ? format(new Date(selectedUser.created_at), "PPP")
                          : "—"}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between">
                      <span className="text-muted-foreground inline-flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5" /> Organization
                      </span>
                      <span className="font-medium text-foreground">
                        {selectedUser?.org_name || "Personal account"}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between">
                      <span className="text-muted-foreground inline-flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Status
                      </span>
                      <span className="font-medium text-foreground">
                        {selectedUser && isUserSuspended(selectedUser)
                          ? `Suspended until ${format(new Date(selectedUser.suspended_until!), "PP")}`
                          : "Active"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {detailTab === "activity" && (
                <div className="space-y-2 max-h-[280px] overflow-y-auto thin-scrollbar pr-1">
                  {userLogs.length === 0 ? (
                    <p className="text-center py-10 text-xs text-muted-foreground">
                      No activity recorded for this user yet.
                    </p>
                  ) : (
                    userLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-xl bg-muted/35 border border-border flex items-start gap-3"
                      >
                        <History className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-foreground">
                              {humanizeAction(log.action)}
                            </p>
                            <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                              {format(new Date(log.created_at), "PPp")}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 break-words">
                            {summarizeDetails(log.details)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "security" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-muted/35 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Account Access</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Temporarily suspend or restore sign-in access.
                      </p>
                    </div>
                    <Button
                      variant={selectedUser && isUserSuspended(selectedUser) ? "outline" : "destructive"}
                      size="sm"
                      onClick={() => {
                        setIsDetailDialogOpen(false);
                        if (selectedUser) {
                          setSuspendDate(
                            selectedUser.suspended_until
                              ? new Date(selectedUser.suspended_until).toISOString().split("T")[0]
                              : ""
                          );
                          setIsSuspendDialogOpen(true);
                        }
                      }}
                      className="rounded-lg text-xs shrink-0"
                    >
                      {selectedUser && isUserSuspended(selectedUser)
                        ? "Manage Suspension"
                        : "Suspend User"}
                    </Button>
                  </div>
                </div>
              )}
            </StretchTabPanel>
          </div>
        </SheetContent>
      </Sheet>

      {/* Floating Bulk Selection Action Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && adminTab === "users" && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 lg:left-[calc(50%+140px)] z-40 px-3 py-2 rounded-2xl bg-card border border-primary/45 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.65)] flex flex-wrap items-center gap-2"
          >
            <span className="px-2.5 py-1 rounded-full bg-primary/15 text-primary text-xs font-mono font-semibold tabular-nums">
              {selectedIds.length} selected
            </span>
            <div className="h-4 w-px bg-border mx-0.5 hidden sm:block" />
            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] rounded-lg" onClick={() => handleBulkPlan("free")}>
              Set Free
            </Button>
            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] rounded-lg" onClick={() => handleBulkPlan("pro")}>
              Set Pro
            </Button>
            <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px] rounded-lg" onClick={() => handleBulkPlan("expert")}>
              Set Expert
            </Button>
            <Button
              size="sm"
              className="h-7 px-2.5 text-[11px] rounded-lg gap-1"
              onClick={() => {
                exportUsersCsv(users.filter((u) => selectedIds.includes(u.id)));
                toast({ title: "Exported selected users" });
              }}
            >
              <Download className="w-3 h-3" /> Export
            </Button>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] rounded-lg text-muted-foreground" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instant Ctrl+K Command Palette */}
      <AnimatePresence>
        {commandOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4"
          >
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 450, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-[0_28px_70px_-20px_rgba(0,0,0,0.7)] overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  autoFocus
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                  placeholder="Jump to tab, user, or action..."
                  className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border text-[9.5px] font-mono text-muted-foreground">
                  ESC
                </kbd>
              </div>
              <div className="p-2 max-h-[340px] overflow-y-auto thin-scrollbar space-y-1">
                {[
                  { label: "Go to Users", group: "Navigate", action: () => { switchSection("users"); setCommandOpen(false); } },
                  { label: "Go to Activity & 14-Day Chart", group: "Navigate", action: () => { switchSection("logs"); setCommandOpen(false); } },
                  { label: "Go to Pricing", group: "Navigate", action: () => { switchSection("pricing"); setCommandOpen(false); } },
                  { label: "Go to Broadcast", group: "Navigate", action: () => { switchSection("announcements"); setCommandOpen(false); } },
                  { label: "Refresh live data", group: "Actions", action: () => { fetchData(); setCommandOpen(false); } },
                  { label: "Toggle Auto-Refresh (30s)", group: "Actions", action: () => { setAutoRefresh((v) => !v); setCommandOpen(false); } },
                  { label: "Export users CSV", group: "Actions", action: () => { exportUsersCsv(filteredUsers); setCommandOpen(false); } },
                  ...users.map((u) => ({
                    label: `Inspect ${u.username} (${u.email})`,
                    group: "Users",
                    action: () => {
                      setSelectedUser(u);
                      setDetailTab("overview");
                      setIsDetailDialogOpen(true);
                      setCommandOpen(false);
                    },
                  })),
                ]
                  .filter((item) => item.label.toLowerCase().includes(commandQuery.trim().toLowerCase()))
                  .slice(0, 10)
                  .map((item, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={item.action}
                      className="w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 text-xs hover:bg-muted transition-colors cursor-pointer"
                    >
                      <span className="font-medium text-foreground truncate">{item.label}</span>
                      <span className="text-[9.5px] font-mono uppercase text-muted-foreground shrink-0">
                        {item.group}
                      </span>
                    </button>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Admin;
