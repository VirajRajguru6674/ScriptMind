import { Helmet } from "react-helmet-async";
import { Sidebar } from "@/components/Sidebar";
import { AppearanceStudio } from "@/components/AppearanceStudio";
import { HeroShowcaseSettings } from "@/components/HeroShowcaseSettings";
import { BotSettings } from "@/components/BotSettings";
import { BrandLogo } from "@/components/BrandLogo";
import { PageHeader } from "@/components/PageHeader";
import { StretchTabs } from "@/components/ui/stretch-tabs";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useNotesHistory } from "@/hooks/useNotesHistory";
import {
  Monitor,
  Moon,
  Sun,
  Info,
  ArrowLeft,
  Palette,
  Sparkles,
  Shield,
  ChevronRight,
  Loader2,
  BarChart3,
  KeyRound,
  HelpCircle,
  FileText,
  Keyboard,
  Edit,
  Save,
  X,
  Camera,
  User,
  Check,
  SlidersHorizontal,
  Globe,
  Image as ImageIcon,
  Smile,
} from "lucide-react";
import API_BASE_URL from "@/lib/api";
import { Link, useLocation } from "react-router-dom";
import {
  useTheme as useThemeContext,
  type ThemeMode,
  type DesignConfig,
  type BrandConfig,
  type SavedCustomTheme,
} from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";



const SHORTCUTS = [
  { keys: ["Ctrl", "K"], action: "Focus search / URL" },
  { keys: ["Ctrl", "Enter"], action: "Generate notes" },
  { keys: ["Ctrl", "C"], action: "Copy notes" },
  { keys: ["Ctrl", "P"], action: "Print notes" },
];

interface UserPrefs {
  ai_tone?: string;
  ai_detail_level?: string;
  ai_language?: string;
}

const AI_TONES = [
  { value: "educational", label: "Educational", desc: "Clear, instructive style" },
  { value: "casual", label: "Casual", desc: "Friendly and conversational" },
  { value: "formal", label: "Formal", desc: "Professional and structured" },
  { value: "concise", label: "Concise", desc: "Brief and to the point" },
];

const AI_DETAIL_LEVELS = [
  { value: "concise", label: "Concise", desc: "Key points only" },
  { value: "balanced", label: "Balanced", desc: "Summary with context" },
  { value: "detailed", label: "Detailed", desc: "In-depth explanations" },
];

const AI_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "mr", label: "मराठी" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
];

const Settings = () => {
  const { clearHistory } = useNotesHistory();
  const {
    mode: theme,
    setMode: setTheme,
    variant,
    setVariant,
    updateDesign,
    updateBrand,
    setSavedThemesDirect,
  } = useThemeContext();
  const { user, isAuthenticated, updateUser } = useAuth();
  const { toast } = useToast();

  const [profile, setProfile] = useState<{
    username?: string;
    email?: string;
    plan?: string;
    avatar_url?: string;
    full_name?: string;
    bio?: string;
    phone?: string;
    location?: string;
    date_of_birth?: string;
    usage_count?: number;
    usage_limit?: number;
    downloads_count?: number;
    total_notes?: number;
    created_at?: string;
  } | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedProfile, setEditedProfile] = useState({ 
    username: "", 
    email: "", 
    avatar_url: "",
    full_name: "",
    bio: "",
    phone: "",
    location: "",
    date_of_birth: ""
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("tab") || "general";
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab");
    if (tab) setActiveTab(tab);
  }, [location.search]);
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem("reducedMotion") === "true");
  const [prefs, setPrefs] = useState<UserPrefs>({ ai_tone: "educational", ai_detail_level: "detailed", ai_language: "en" });
  const [loadingPrefs, setLoadingPrefs] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [pendingTheme, setPendingTheme] = useState(theme);
  const [pendingVariant, setPendingVariant] = useState(variant);
  useEffect(() => {
    const motion = localStorage.getItem("reducedMotion") === "true";
    document.documentElement.classList.toggle("reduce-motion", motion);
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem("token");
      if (!token || !isAuthenticated) {
        setLoadingPrefs(false);
        return;
      }
      try {
        const res = await fetch(`${API_BASE_URL}/user/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
          setEditedProfile({
            username: data.username || "",
            email: data.email || "",
            avatar_url: data.avatar_url || "",
            full_name: data.full_name || "",
            bio: data.bio || "",
            phone: data.phone || "",
            location: data.location || "",
            date_of_birth: data.date_of_birth || "",
          });
          setPrefs({
            ai_tone: data.ai_tone || "educational",
            ai_detail_level: data.ai_detail_level || "detailed",
            ai_language: data.ai_language || "en",
          });
          if (data.theme_mode) {
            setTheme(data.theme_mode as "light" | "dark" | "system");
            setPendingTheme(data.theme_mode as "light" | "dark" | "system");
          }
          if (data.theme_variant) {
            setVariant(data.theme_variant as "default" | "forest" | "sunset" | "ocean" | "golden");
            setPendingVariant(data.theme_variant as "default" | "forest" | "sunset" | "ocean" | "golden");
          }
          if (data.design_config) {
            const parsedDesign = typeof data.design_config === "string" ? JSON.parse(data.design_config) : data.design_config;
            if (parsedDesign && typeof parsedDesign === "object") updateDesign(parsedDesign);
          }
          if (data.brand_config) {
            const parsedBrand = typeof data.brand_config === "string" ? JSON.parse(data.brand_config) : data.brand_config;
            if (parsedBrand && typeof parsedBrand === "object") updateBrand(parsedBrand);
          }
          if (data.saved_themes) {
            const parsedThemes = typeof data.saved_themes === "string" ? JSON.parse(data.saved_themes) : data.saved_themes;
            if (Array.isArray(parsedThemes)) setSavedThemesDirect(parsedThemes);
          }
        }
      } catch {
        // ignore
      } finally {
        setLoadingPrefs(false);
      }
    };
    loadProfile();
  }, [isAuthenticated]);

  const savePref = async (key: keyof UserPrefs, value: string) => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setSavingPrefs(true);
    try {
      const res = await fetch(`${API_BASE_URL}/user/preferences`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [key]: value }),
      });
      if (res.ok) {
        setPrefs((p) => ({ ...p, [key]: value }));
        toast({ title: "Preferences saved" });
      }
    } catch {
      toast({ variant: "destructive", title: "Failed to save preferences" });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSaveAppearance = async (payload?: {
    theme_mode?: ThemeMode;
    design_config?: DesignConfig;
    brand_config?: BrandConfig;
    saved_themes?: SavedCustomTheme[];
  }) => {
    const modeToSave = payload?.theme_mode ?? pendingTheme;
    setTheme(modeToSave);
    setPendingTheme(modeToSave);
    setVariant(pendingVariant);

    if (!isAuthenticated) {
      toast({ title: "Saved", description: "Appearance saved to this device." });
      return;
    }
    setSavingAppearance(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/user/appearance`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          theme_mode: modeToSave,
          theme_variant: pendingVariant,
          ...(payload?.design_config ? { design_config: payload.design_config } : {}),
          ...(payload?.brand_config ? { brand_config: payload.brand_config } : {}),
          ...(payload?.saved_themes ? { saved_themes: payload.saved_themes } : {}),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Save failed");
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Failed to save to account",
        description: err.message || "Saved locally on this device.",
      });
    } finally {
      setSavingAppearance(false);
    }
  };

  const handleReducedMotion = (checked: boolean) => {
    setReducedMotion(checked);
    localStorage.setItem("reducedMotion", String(checked));
    document.documentElement.classList.toggle("reduce-motion", checked);
    toast({ title: checked ? "Reduced motion enabled" : "Reduced motion disabled" });
  };

  const handleEditProfile = () => {
    setIsEditingProfile(true);
    const currentAvatar = profile?.avatar_url || user?.avatar_url || "";
    setEditedProfile({
      username: profile?.username || user?.username || "",
      email: profile?.email || user?.email || "",
      avatar_url: currentAvatar,
      full_name: profile?.full_name || "",
      bio: profile?.bio || "",
      phone: profile?.phone || "",
      location: profile?.location || "",
      date_of_birth: profile?.date_of_birth || "",
    });
    setAvatarPreview(currentAvatar || null);
  };

  const handleCancelEdit = () => {
    setIsEditingProfile(false);
    setEditedProfile({
      username: profile?.username || user?.username || "",
      email: profile?.email || user?.email || "",
      avatar_url: profile?.avatar_url || "",
      full_name: profile?.full_name || "",
      bio: profile?.bio || "",
      phone: profile?.phone || "",
      location: profile?.location || "",
      date_of_birth: profile?.date_of_birth || "",
    });
    setAvatarPreview(null);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please select an image smaller than 5MB",
        });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setAvatarPreview(result);
        setEditedProfile({ ...editedProfile, avatar_url: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    setSavingProfile(true);
    try {
      const res = await fetch(`${API_BASE_URL}/user/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: editedProfile.username,
          // email is readonly, don't send it for update
          avatar_url: editedProfile.avatar_url,
          full_name: editedProfile.full_name,
          bio: editedProfile.bio,
          phone: editedProfile.phone,
          location: editedProfile.location,
          date_of_birth: editedProfile.date_of_birth,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update profile");
      }

      const data = await res.json();
      setProfile((prev) => ({ ...prev, ...data.user }));
      setIsEditingProfile(false);
      setAvatarPreview(null);
      
      // Update AuthContext user if available
      if (data.user) {
        updateUser({
          username: data.user.username,
          email: data.user.email,
          avatar_url: data.user.avatar_url,
        });
      }

      toast({ title: "Profile updated successfully" });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update profile",
        description: error.message,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleClearHistory = async () => {
    setClearing(true);
    try {
      clearHistory();
      setClearDialogOpen(false);
      toast({ title: "History cleared" });
    } finally {
      setClearing(false);
    }
  };

  const paletteOptions = [
    { id: "default", label: "Crimson", hex: "#DC2626", swatch: "bg-[#DC2626]", desc: "Editorial red" },
    { id: "forest", label: "Forest", hex: "#277243", swatch: "bg-[#277243]", desc: "Calm botanical" },
    { id: "sunset", label: "Sunset", hex: "#EA580C", swatch: "bg-[#EA580C]", desc: "Warm terracotta" },
    { id: "ocean", label: "Ocean", hex: "#1F75CB", swatch: "bg-[#1F75CB]", desc: "Crisp cobalt" },
    { id: "golden", label: "Golden", hex: "#D98A0F", swatch: "bg-[#D98A0F]", desc: "Warm amber" },
  ];

  const settingsNav = [
    { id: "general", icon: User, label: "Profile", desc: "Identity & bio" },
    { id: "appearance", icon: Palette, label: "Appearance", desc: "Theme & logo" },
    { id: "hero", icon: ImageIcon, label: "Hero Stage", desc: "Photos & video" },
    { id: "bot", icon: Smile, label: "Study Bot", desc: "Character & toggle" },
    { id: "ai", icon: Sparkles, label: "AI Studio", desc: "Tone & language" },
    { id: "account", icon: BarChart3, label: "Usage & Plan", desc: "Limits & billing" },
    { id: "data", icon: Shield, label: "Data", desc: "History & privacy" },
    { id: "about", icon: Info, label: "About", desc: "Shortcuts & info" },
  ];

  const activeNavMeta = settingsNav.find((n) => n.id === activeTab) || settingsNav[0];
  const hasUnsavedAppearance = pendingTheme !== theme || pendingVariant !== variant;

  return (
    <>
      <Helmet>
        <title>Settings - ScriptMind</title>
      </Helmet>

      <div className="min-h-screen bg-background font-sans selection:bg-primary/20 relative">
        <Sidebar />

        <main className="lg:pl-[280px] h-screen flex flex-col overflow-hidden">
          {/* Unified Editorial Page Header */}
          <PageHeader
            backTo="/"
            section="Settings"
            title={activeNavMeta.label}
            subtitle={activeNavMeta.desc}
            icon={activeNavMeta.icon}
          />

          {/* Mobile Horizontal Tab Bar (elastic stretch — desktop vertical nav stays classic) */}
          <div className="md:hidden px-4 py-2.5 border-b border-border bg-muted/20 shrink-0">
            <StretchTabs
              size="md"
              showAccentBar
              value={activeTab}
              onValueChange={setActiveTab}
              ariaLabel="Settings sections"
              className="w-full"
              items={settingsNav.map((item) => ({
                id: item.id,
                label: item.label,
                icon: item.icon,
              }))}
            />
          </div>

          <div className="flex-1 flex overflow-hidden">
            {/* Settings Sidebar Navigation (Desktop) */}
            <aside className="hidden md:flex w-[240px] border-r border-border bg-muted/20 p-4 space-y-1 flex-col shrink-0">
              <p className="text-[10.5px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground px-3 mb-2.5 mt-1">
                Workspace
              </p>
              {settingsNav.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors border cursor-pointer",
                      isActive
                        ? "bg-card text-foreground border-border shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                        : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    )}
                  >
                    <div
                      className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-colors",
                        isActive
                          ? "bg-primary/10 border-primary/25 text-primary"
                          : "bg-muted/50 border-transparent text-muted-foreground"
                      )}
                    >
                      <item.icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold leading-tight truncate">{item.label}</p>
                      <p className="text-[10.5px] text-muted-foreground leading-tight mt-0.5 truncate">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Settings Content Area */}
            <div className="flex-1 overflow-y-auto thin-scrollbar bg-background/60">
              <div className="max-w-4xl px-5 py-6 sm:px-8 sm:py-8 animate-fade-in">
                <Tabs value={activeTab} className="w-full mt-0">


              <TabsContent value="general" className="space-y-6">
                {/* Profile Section */}
                {isAuthenticated && (() => {
                  const currentPlan = (profile?.plan || user?.plan || "free").toLowerCase();
                  const planStyles = {
                    free: { 
                      badge: "bg-muted text-muted-foreground border-border", 
                      icon: "text-zinc-500",
                      accent: "text-zinc-500",
                      avatarBorder: "border-border"
                    },
                    pro: { 
                      badge: "bg-amber-500/10 text-amber-500 border-amber-500/20", 
                      icon: "text-amber-500",
                      accent: "text-amber-500",
                      avatarBorder: "border-amber-500/30"
                    },
                    expert: { 
                      badge: "bg-primary/10 text-primary border-primary/20", 
                      icon: "text-primary",
                      accent: "text-primary",
                      avatarBorder: "border-primary/30"
                    }
                  };
                  const style = planStyles[currentPlan as keyof typeof planStyles] || planStyles.free;
                  
                  return (
                    <Card className="border border-border/40 bg-card shadow-sm overflow-hidden">
                      <CardHeader className="border-b border-border/40 bg-muted/20 pb-6">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-xl font-bold flex items-center gap-2">
                              Personal Profile
                              <Badge className={`capitalize font-bold text-[10px] px-2 py-0 h-5 ${style.badge}`}>
                                {currentPlan} Plan
                              </Badge>
                            </CardTitle>
                            <CardDescription>Manage your identity and public information</CardDescription>
                          </div>
                          {!isEditingProfile && (
                            <Button variant="outline" size="sm" onClick={handleEditProfile} className="h-9 px-4 rounded-xl">
                              <Edit className="h-3.5 w-3.5 mr-2" />
                              Edit Profile
                            </Button>
                          )}
                        </div>
                      </CardHeader>

                      <CardContent className="relative space-y-6 pt-6">
                      {!isEditingProfile ? (
                        <div className="space-y-6">
                          {/* Avatar and Basic Info Section */}
                          <div className="flex items-start gap-6">
                            <div className="relative group">
                              <Avatar className={`h-24 w-24 border-3 ${style.avatarBorder} transition-all duration-300 group-hover:scale-105`}>
                                <AvatarImage src={profile?.avatar_url || user?.avatar_url} className="object-cover" />
                                <AvatarFallback className={`bg-primary/10 ${style.accent} text-2xl font-bold`}>
                                  {(profile?.username || user?.username || "U").charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              {currentPlan !== "free" && (
                                <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full ${currentPlan === "expert" ? "bg-primary" : "bg-amber-500"} border-2 border-card flex items-center justify-center`}>
                                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 space-y-4">
                              <div>
                                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Username</Label>
                                <p className="text-xl font-bold text-foreground">{profile?.username || user?.username}</p>
                              </div>
                              <div>
                                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Email</Label>
                                <p className="text-sm text-muted-foreground font-medium">{profile?.email || user?.email}</p>
                              </div>
                            </div>
                          </div>

                          {/* Personal Information Section */}
                          {(profile?.full_name || profile?.bio || profile?.phone || profile?.location || profile?.date_of_birth) && (
                            <div className="pt-4 border-t border-border/50">
                              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Personal Information</h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {profile?.full_name && (
                                  <div className="space-y-1.5">
                                    <Label className="text-xs font-medium text-muted-foreground">Full Name</Label>
                                    <p className="text-sm font-medium text-foreground">{profile.full_name}</p>
                                  </div>
                                )}
                                {profile?.phone && (
                                  <div className="space-y-1.5">
                                    <Label className="text-xs font-medium text-muted-foreground">Phone</Label>
                                    <p className="text-sm text-muted-foreground">{profile.phone}</p>
                                  </div>
                                )}
                                {profile?.location && (
                                  <div className="space-y-1.5">
                                    <Label className="text-xs font-medium text-muted-foreground">Location</Label>
                                    <p className="text-sm text-muted-foreground">{profile.location}</p>
                                  </div>
                                )}
                                {profile?.date_of_birth && (
                                  <div className="space-y-1.5">
                                    <Label className="text-xs font-medium text-muted-foreground">Date of Birth</Label>
                                    <p className="text-sm text-muted-foreground">
                                      {new Date(profile.date_of_birth).toLocaleDateString('en-US', { 
                                        year: 'numeric', 
                                        month: 'long', 
                                        day: 'numeric' 
                                      })}
                                    </p>
                                  </div>
                                )}
                              </div>
                              {profile?.bio && (
                                <div className="mt-4 space-y-1.5">
                                  <Label className="text-xs font-medium text-muted-foreground">Bio</Label>
                                  <p className="text-sm text-muted-foreground leading-relaxed bg-muted/30 rounded-lg p-3 border border-border/50">
                                    {profile.bio}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {/* Avatar Upload Section */}
                          <div className="flex items-start gap-6">
                            <div className="relative group">
                              <Avatar className={`h-24 w-24 border-3 ${style.avatarBorder} transition-all duration-300`}>
                                <AvatarImage src={avatarPreview || editedProfile.avatar_url || profile?.avatar_url || user?.avatar_url} className="object-cover" />
                                <AvatarFallback className={`bg-primary/10 ${style.accent} text-2xl font-bold`}>
                                  {editedProfile.username.charAt(0).toUpperCase() || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <label
                                htmlFor="avatar-upload"
                                className={`absolute bottom-0 right-0 p-2 ${currentPlan === "expert" ? "bg-primary" : currentPlan === "pro" ? "bg-amber-500" : "bg-primary"} text-primary-foreground rounded-full cursor-pointer hover:opacity-90 transition-opacity shadow-sm border-2 border-card`}
                              >
                                <Camera className="h-4 w-4" />
                                <input
                                  id="avatar-upload"
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handleAvatarChange}
                                />
                              </label>
                            </div>
                            <div className="flex-1">
                              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Profile Photo</Label>
                              <p className="text-xs text-muted-foreground">Click the camera icon to upload a new photo (max 5MB)</p>
                            </div>
                          </div>

                          {/* Edit Form Section */}
                          <div className="pt-4 border-t border-border/50 space-y-5">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="username">Username</Label>
                                  <Input
                                    id="username"
                                    value={editedProfile.username}
                                    onChange={(e) => setEditedProfile({ ...editedProfile, username: e.target.value })}
                                    placeholder="Enter username"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="email">Email</Label>
                                  <Input
                                    id="email"
                                    type="email"
                                    value={editedProfile.email}
                                    readOnly
                                    disabled
                                    className="bg-muted cursor-not-allowed opacity-60"
                                    placeholder="Enter email"
                                  />
                                  <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="full_name">Full Name</Label>
                                <Input
                                  id="full_name"
                                  value={editedProfile.full_name}
                                  onChange={(e) => setEditedProfile({ ...editedProfile, full_name: e.target.value })}
                                  placeholder="Enter your full name"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="bio">Bio</Label>
                                <Textarea
                                  id="bio"
                                  value={editedProfile.bio}
                                  onChange={(e) => setEditedProfile({ ...editedProfile, bio: e.target.value })}
                                  placeholder="Tell us about yourself"
                                  rows={3}
                                />
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="phone">Phone</Label>
                                  <Input
                                    id="phone"
                                    type="tel"
                                    value={editedProfile.phone}
                                    onChange={(e) => setEditedProfile({ ...editedProfile, phone: e.target.value })}
                                    placeholder="Enter phone number"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="location">Location</Label>
                                  <Input
                                    id="location"
                                    value={editedProfile.location}
                                    onChange={(e) => setEditedProfile({ ...editedProfile, location: e.target.value })}
                                    placeholder="Enter location"
                                  />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="date_of_birth">Date of Birth</Label>
                                <Input
                                  id="date_of_birth"
                                  type="date"
                                  value={editedProfile.date_of_birth}
                                  onChange={(e) => setEditedProfile({ ...editedProfile, date_of_birth: e.target.value })}
                                />
                              </div>
                          </div>
                          <div className="flex gap-2 justify-end pt-4 border-t border-border/50">
                            <Button variant="outline" onClick={handleCancelEdit} disabled={savingProfile}>
                              <X className="h-4 w-4 mr-2" />
                              Cancel
                            </Button>
                            <Button onClick={handleSaveProfile} disabled={savingProfile}>
                              {savingProfile ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Saving...
                                </>
                              ) : (
                                <>
                                  <Save className="h-4 w-4 mr-2" />
                                  Save Changes
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  );
                })()}
              </TabsContent>

              <TabsContent value="appearance" className="mt-0">
                <AppearanceStudio
                  pendingTheme={pendingTheme}
                  setPendingTheme={setPendingTheme}
                  savingAppearance={savingAppearance}
                  hasUnsavedAppearance={hasUnsavedAppearance}
                  onSaveAppearance={handleSaveAppearance}
                  onRevertAppearance={() => {
                    setPendingTheme(theme);
                    setPendingVariant(variant);
                  }}
                />
              </TabsContent>

              <TabsContent value="hero" className="mt-0">
                <HeroShowcaseSettings />
              </TabsContent>

              <TabsContent value="bot" className="mt-0">
                <BotSettings />
              </TabsContent>

              <TabsContent value="ai" className="space-y-6 mt-0">
                <Card className="surface-card rounded-xl overflow-hidden">
                  <CardHeader className="border-b border-border bg-muted/25 pb-5">
                    <CardTitle className="text-lg font-bold tracking-tight flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      AI Writing Preferences
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Control the voice, depth, and language of every note ScriptMind generates.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    {!isAuthenticated ? (
                      <div className="py-6 text-center space-y-2 rounded-xl border border-dashed border-border bg-muted/20">
                        <p className="text-sm font-medium text-foreground">Sign in to customize AI output</p>
                        <p className="text-xs text-muted-foreground">
                          <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link> to sync tone, detail, and language across devices.
                        </p>
                      </div>
                    ) : loadingPrefs ? (
                      <div className="flex items-center justify-center py-10">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      <>
                        {/* Tone Card Grid */}
                        <div className="space-y-2.5">
                          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                            Writing Tone
                          </Label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {AI_TONES.map((t) => {
                              const active = (prefs.ai_tone || "educational") === t.value;
                              return (
                                <button
                                  key={t.value}
                                  type="button"
                                  disabled={savingPrefs}
                                  onClick={() => savePref("ai_tone", t.value)}
                                  className={cn(
                                    "flex items-start justify-between gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50",
                                    active
                                      ? "bg-primary/[0.05] border-primary ring-1 ring-primary/15"
                                      : "bg-background border-border hover:bg-muted/40"
                                  )}
                                >
                                  <div className="space-y-0.5">
                                    <p className="text-sm font-semibold text-foreground">{t.label}</p>
                                    <p className="text-xs text-muted-foreground leading-snug">{t.desc}</p>
                                  </div>
                                  {active && (
                                    <span className="w-4 h-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 mt-0.5">
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <Separator />

                        {/* Detail Level 3-Col Cards */}
                        <div className="space-y-2.5">
                          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                            Detail Depth
                          </Label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            {AI_DETAIL_LEVELS.map((d) => {
                              const active = (prefs.ai_detail_level || "detailed") === d.value;
                              return (
                                <button
                                  key={d.value}
                                  type="button"
                                  disabled={savingPrefs}
                                  onClick={() => savePref("ai_detail_level", d.value)}
                                  className={cn(
                                    "p-3.5 rounded-xl border text-left space-y-1 transition-all cursor-pointer disabled:opacity-50",
                                    active
                                      ? "bg-primary/[0.05] border-primary ring-1 ring-primary/15"
                                      : "bg-background border-border hover:bg-muted/40"
                                  )}
                                >
                                  <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold text-foreground">{d.label}</p>
                                    {active && <Check className="w-3.5 h-3.5 text-primary stroke-[2.5]" />}
                                  </div>
                                  <p className="text-xs text-muted-foreground leading-snug">{d.desc}</p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <Separator />

                        {/* Language Pill Grid */}
                        <div className="space-y-2.5">
                          <Label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5" />
                            Output Language
                          </Label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {AI_LANGUAGES.map((l) => {
                              const active = (prefs.ai_language || "en") === l.value;
                              return (
                                <button
                                  key={l.value}
                                  type="button"
                                  disabled={savingPrefs}
                                  onClick={() => savePref("ai_language", l.value)}
                                  className={cn(
                                    "px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer disabled:opacity-50",
                                    active
                                      ? "bg-card border-primary text-foreground shadow-sm"
                                      : "bg-muted/35 border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
                                  )}
                                >
                                  <span>{l.label}</span>
                                  {active && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="account" className="space-y-6 mt-0">
                {!isAuthenticated ? (
                  <Card className="surface-card rounded-xl">
                    <CardContent className="py-10 text-center space-y-4">
                      <p className="text-sm text-muted-foreground">Sign in to view your account details and monthly usage.</p>
                      <Button asChild size="sm">
                        <Link to="/login">Sign in</Link>
                      </Button>
                    </CardContent>
                  </Card>
                ) : (() => {
                  const used = profile?.usage_count ?? 0;
                  const limit = profile?.usage_limit ?? 5;
                  const pct = Math.min(100, limit > 0 ? Math.round((used / limit) * 100) : 0);
                  return (
                    <>
                      <Card className="surface-card rounded-xl overflow-hidden">
                        <CardHeader className="border-b border-border bg-muted/25 pb-5">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <CardTitle className="text-lg font-bold tracking-tight flex items-center gap-2">
                                <BarChart3 className="h-4 w-4 text-primary" />
                                Usage &amp; Plan
                              </CardTitle>
                              <CardDescription className="text-xs mt-1">
                                Monthly allowance and library totals.
                              </CardDescription>
                            </div>
                            <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider bg-primary/10 text-primary border-primary/25">
                              {profile?.plan || user?.plan || "free"}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-5">
                          {/* Usage Meter */}
                          <div className="rounded-xl bg-muted/40 border border-border p-4 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-foreground">Monthly notes used</span>
                              <span className="font-mono tabular-nums text-muted-foreground">
                                <strong className="text-foreground">{used}</strong> / {limit} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-background border border-border/60 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            <div className="rounded-xl bg-background border border-border p-4 space-y-1">
                              <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">Notes this month</p>
                              <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
                                {used}
                                <span className="text-xs font-normal text-muted-foreground"> / {limit}</span>
                              </p>
                            </div>
                            <div className="rounded-xl bg-background border border-border p-4 space-y-1">
                              <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">Downloads</p>
                              <p className="text-2xl font-bold font-mono tabular-nums text-foreground">{profile?.downloads_count ?? 0}</p>
                            </div>
                            <div className="rounded-xl bg-background border border-border p-4 space-y-1">
                              <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">Total saved</p>
                              <p className="text-2xl font-bold font-mono tabular-nums text-foreground">{profile?.total_notes ?? 0}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                            {profile?.created_at && (
                              <p className="text-xs text-muted-foreground">
                                Member since{" "}
                                <span className="font-semibold text-foreground">
                                  {new Date(profile.created_at).toLocaleDateString("en-US", {
                                    month: "long",
                                    year: "numeric",
                                  })}
                                </span>
                              </p>
                            )}
                            <div className="flex items-center gap-2">
                              <Button variant="outline" size="sm" asChild className="h-8 text-xs rounded-lg">
                                <Link to="/forgot-password">
                                  <KeyRound className="h-3.5 w-3.5 mr-1.5" />
                                  Reset password
                                </Link>
                              </Button>
                              <Button size="sm" asChild className="h-8 text-xs rounded-lg">
                                <Link to="/pricing">
                                  Upgrade plan
                                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                                </Link>
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  );
                })()}
              </TabsContent>

              <TabsContent value="data" className="space-y-6 mt-0">
                <Card className="surface-card rounded-xl border-destructive/25 overflow-hidden">
                  <CardHeader className="border-b border-destructive/15 bg-destructive/[0.04] pb-5">
                    <CardTitle className="text-lg font-bold tracking-tight text-destructive flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Danger Zone
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Irreversible actions affecting your saved study library.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">Clear all note history</p>
                        <p className="text-xs text-muted-foreground">
                          Permanently removes every generated note from your history. This cannot be undone.
                        </p>
                      </div>
                      <Button variant="destructive" size="sm" className="shrink-0 h-9 px-4 rounded-lg text-xs font-semibold" onClick={() => setClearDialogOpen(true)}>
                        Clear history
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="about" className="space-y-6 mt-0">
                <Card className="surface-card rounded-xl overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border bg-muted/25 pb-5">
                    <BrandLogo size="lg" />
                    <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider bg-card border-border">
                      v2.0 Studio
                    </Badge>
                  </CardHeader>
                  <CardContent className="p-6 space-y-4">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Transforms YouTube lectures, tutorials, and talks into clean, easy-to-read study notes, flashcards, and quizzes.
                    </p>
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs rounded-lg">
                      <Link to="/pricing">
                        View Plans
                        <ChevronRight className="h-3.5 w-3.5 ml-1" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>

                <Card className="surface-card rounded-xl overflow-hidden">
                  <CardHeader className="border-b border-border bg-muted/25 pb-4">
                    <CardTitle className="text-base font-bold tracking-tight flex items-center gap-2">
                      <Keyboard className="h-4 w-4 text-primary" />
                      Keyboard Shortcuts
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6 pt-4">
                    <div className="divide-y divide-border">
                      {SHORTCUTS.map((s, i) => (
                        <div key={i} className="flex items-center justify-between py-2.5">
                          <span className="text-xs sm:text-sm text-foreground/90">{s.action}</span>
                          <div className="flex gap-1">
                            {s.keys.map((k) => (
                              <kbd
                                key={k}
                                className="px-2 py-0.5 text-[11px] font-mono rounded-md bg-muted border border-border text-foreground shadow-[0_1px_0_hsl(var(--border))]"
                              >
                                {k}
                              </kbd>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="surface-card rounded-xl overflow-hidden">
                  <CardHeader className="border-b border-border bg-muted/25 pb-4">
                    <CardTitle className="text-base font-bold tracking-tight flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-primary" />
                      Support &amp; Links
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 space-y-1">
                    <Link
                      to="/forgot-password"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/60 transition-colors text-xs sm:text-sm"
                    >
                      <KeyRound className="h-4 w-4 text-muted-foreground" />
                      <span>Reset password</span>
                      <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground" />
                    </Link>
                    <Link
                      to="/pricing"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/60 transition-colors text-xs sm:text-sm"
                    >
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span>Pricing &amp; Plans</span>
                      <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground" />
                    </Link>
                  </CardContent>
                </Card>
              </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        </main>

        <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear all history?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete all your notes history. You won't be able to recover it.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={clearing}>Cancel</AlertDialogCancel>
              <Button variant="destructive" disabled={clearing} onClick={handleClearHistory}>
                {clearing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Clear all"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  );
};

export default Settings;
