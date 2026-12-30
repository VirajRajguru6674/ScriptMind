import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/hooks/useTheme";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandLogo } from "@/components/BrandLogo";
import { StudyMascotStage, type MascotMood } from "@/components/StudyMascotStage";
import {
    Eye,
    EyeOff,
    Mail,
    Lock,
    User,
    ArrowRight,
    Github,
    Loader2,
    AlertCircle,
} from "lucide-react";
import { useGoogleLogin } from "@react-oauth/google";

let lastProcessedGithubCode: string | null = null;

const Register = () => {
    const { register, googleLogin, githubLogin } = useAuth();
    const { theme } = useTheme();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [focusedField, setFocusedField] = useState<"name" | "email" | "password" | null>(null);

    const isDark =
        theme === "dark" ||
        (theme === "system" &&
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-color-scheme: dark)").matches);
    const logoSrc = isDark ? "/logo-dark.png" : "/logo-light.png";

    const passwordVisible = showPassword || showConfirmPassword;
    const mascotMood: MascotMood = isLoading
        ? "loading"
        : error
            ? "error"
            : focusedField === "password" || (password.length > 0 && passwordVisible)
                ? passwordVisible
                    ? "passwordShown"
                    : "passwordHidden"
                : focusedField === "email" || focusedField === "name"
                    ? "email"
                    : "idle";

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");
        if (password !== confirmPassword) {
            const msg = "Passwords do not match.";
            setError(msg);
            toast({ title: "Error", description: msg, variant: "destructive" });
            setIsLoading(false);
            return;
        }
        try {
            await register(username, email, password);
            toast({
                title: "Welcome to ScriptMind",
                description: "Account created successfully.",
            });
            navigate("/");
        } catch (err: any) {
            const msg = err?.message || "Registration failed. Please try again.";
            setError(msg);
            toast({ title: "Error", description: msg, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSuccess = async (tokenResponse: any) => {
        setIsLoading(true);
        try {
            await googleLogin(tokenResponse.access_token);
            toast({
                title: "Welcome to ScriptMind",
                description: "Successfully signed in with Google.",
            });
            navigate("/");
        } catch (err: any) {
            toast({
                title: "Google login failed",
                description: err.message,
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const loginWithGoogle = useGoogleLogin({
        onSuccess: handleGoogleSuccess,
        onError: () =>
            toast({
                title: "Google login failed",
                description: "OAuth error occurred.",
                variant: "destructive",
            }),
    });

    const handleGithubLogin = () => {
        const clientId = import.meta.env.VITE_GITHUB_CLIENT_ID || "Ov23lipHB7a97XIWi8yL";
        const redirectUri = window.location.origin + "/register";
        const scope = "user:email";
        window.location.href = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}`;
    };

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get("code");
        if (code && lastProcessedGithubCode !== code) {
            lastProcessedGithubCode = code;
            setIsLoading(true);
            const redirectUri = window.location.origin + "/register";
            githubLogin(code, redirectUri)
                .then(() => {
                    toast({
                        title: "Welcome to ScriptMind",
                        description: "Successfully signed in with GitHub.",
                    });
                    navigate("/");
                })
                .catch((err) => {
                    toast({
                        title: "GitHub login failed",
                        description: err.message,
                        variant: "destructive",
                    });
                })
                .finally(() => {
                    setIsLoading(false);
                    window.history.replaceState({}, document.title, window.location.pathname);
                });
        }
    }, [githubLogin, navigate, toast]);

    return (
        <div className="min-h-[100dvh] lg:h-[100dvh] flex flex-col lg:flex-row bg-background text-foreground selection:bg-primary/15 overflow-x-hidden lg:overflow-hidden">
            <Helmet>
                <title>Create account — ScriptMind</title>
            </Helmet>

            {/* Left Editorial Showcase Panel (Desktop) */}
            <aside className="hidden lg:flex lg:w-[48%] xl:w-[50%] flex-col justify-between bg-[#101216] text-[#F4F3EF] p-10 xl:p-12 border-r border-white/10 relative overflow-hidden">
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.2]"
                    style={{
                        backgroundImage:
                            "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
                        backgroundSize: "44px 44px",
                        maskImage:
                            "radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%)",
                        WebkitMaskImage:
                            "radial-gradient(ellipse 85% 75% at 50% 45%, #000 35%, transparent 100%)",
                    }}
                />

                <div className="relative z-10 flex items-center justify-between">
                    <Link to="/" className="inline-flex items-center">
                        <BrandLogo size="md" forceDarkSurface />
                    </Link>
                    <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/45 px-2.5 py-1 rounded border border-white/10 bg-white/[0.03]">
                        New Account
                    </span>
                </div>

                <div className="relative z-10 space-y-6 max-w-md w-full mx-auto lg:mx-0">
                    <div className="space-y-3">
                        <h2 className="text-3xl xl:text-[40px] font-bold tracking-[-0.035em] leading-[1.08] text-white">
                            Build a study library that{" "}
                            <span className="font-serif italic font-normal text-[#E5484D]">
                                actually sticks.
                            </span>
                        </h2>
                        <p className="text-[13px] text-white/60 leading-relaxed">
                            Create a free workspace to save structured notes, flashcards, quizzes, and playlist exports in one place.
                        </p>
                    </div>

                    <StudyMascotStage mood={mascotMood} />
                </div>

                <div className="relative z-10 flex items-center justify-between text-[11px] text-white/40 pt-4 border-t border-white/[0.08]">
                    <div className="flex items-center gap-5">
                        <Link to="#" className="hover:text-white/80 transition-colors">
                            Privacy
                        </Link>
                        <Link to="#" className="hover:text-white/80 transition-colors">
                            Terms
                        </Link>
                    </div>
                    <span className="font-mono">© 2026 ScriptMind</span>
                </div>
            </aside>

            {/* Right Register Form Panel */}
            <main className="flex-1 flex flex-col justify-between min-h-[100dvh] lg:min-h-0 px-5 py-4 sm:px-8 lg:px-12 relative bg-background overflow-y-auto">
                <div className="flex items-center justify-between w-full shrink-0">
                    <Link to="/" className="lg:hidden inline-flex items-center">
                        <BrandLogo size="sm" />
                    </Link>
                    <div className="hidden lg:block" />
                    <div className="flex items-center gap-2">
                        <Link
                            to="/"
                            className="text-xs font-medium text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-md transition-colors"
                        >
                            Back to app
                        </Link>
                        <ThemeToggle />
                    </div>
                </div>

                <div className="flex-1 flex items-center justify-center py-4">
                    <div className="w-full max-w-[420px] surface-card rounded-2xl p-6 sm:p-7 space-y-5 animate-fade-in">
                        <div className="space-y-1">
                            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                                Get Started
                            </p>
                            <h1 className="text-2xl font-bold tracking-[-0.03em] text-foreground">
                                Create your account
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                Start turning YouTube videos into clean notes in seconds.
                            </p>
                        </div>

                        <form onSubmit={handleRegister} className="space-y-3.5">
                            <div className="space-y-1.5">
                                <Label htmlFor="username" className="text-xs font-semibold text-foreground">
                                    Full name
                                </Label>
                                <div className="relative">
                                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                    <Input
                                        id="username"
                                        type="text"
                                        autoComplete="name"
                                        value={username}
                                        onChange={(e) => {
                                            setUsername(e.target.value);
                                            if (error) setError("");
                                        }}
                                        onFocus={() => setFocusedField("name")}
                                        onBlur={() => setFocusedField(null)}
                                        required
                                        placeholder="Alex Rivera"
                                        className="h-10 pl-10 pr-3.5 rounded-lg bg-background border-border text-sm focus-visible:ring-1 focus-visible:ring-primary/40"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="email" className="text-xs font-semibold text-foreground">
                                    Email address
                                </Label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            if (error) setError("");
                                        }}
                                        onFocus={() => setFocusedField("email")}
                                        onBlur={() => setFocusedField(null)}
                                        required
                                        placeholder="you@example.com"
                                        className="h-10 pl-10 pr-3.5 rounded-lg bg-background border-border text-sm focus-visible:ring-1 focus-visible:ring-primary/40"
                                    />
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="password" className="text-xs font-semibold text-foreground">
                                        Password
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                                        <Input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            value={password}
                                            onChange={(e) => {
                                                setPassword(e.target.value);
                                                if (error) setError("");
                                            }}
                                            onFocus={() => setFocusedField("password")}
                                            onBlur={() => setFocusedField(null)}
                                            required
                                            placeholder="Create password"
                                            className="h-10 pl-9 pr-9 rounded-lg bg-background border-border text-xs sm:text-sm focus-visible:ring-1 focus-visible:ring-primary/40"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="confirmPassword" className="text-xs font-semibold text-foreground">
                                        Confirm
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                                        <Input
                                            id="confirmPassword"
                                            type={showConfirmPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            value={confirmPassword}
                                            onChange={(e) => {
                                                setConfirmPassword(e.target.value);
                                                if (error) setError("");
                                            }}
                                            onFocus={() => setFocusedField("password")}
                                            onBlur={() => setFocusedField(null)}
                                            required
                                            placeholder="Repeat password"
                                            className="h-10 pl-9 pr-9 rounded-lg bg-background border-border text-xs sm:text-sm focus-visible:ring-1 focus-visible:ring-primary/40"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/25 text-destructive text-xs font-medium"
                                >
                                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="w-full h-10 rounded-lg text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-colors gap-2"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Creating account...
                                    </>
                                ) : (
                                    <>
                                        Create account
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </Button>
                        </form>

                        <div className="relative flex items-center justify-center">
                            <span className="w-full border-t border-border" />
                            <span className="absolute px-2.5 bg-card text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                                Or register with
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => loginWithGoogle()}
                                disabled={isLoading}
                                className="h-10 rounded-lg bg-background hover:bg-muted border-border text-xs font-semibold text-foreground gap-2"
                            >
                                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 12-4.53z" />
                                </svg>
                                Google
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleGithubLogin}
                                disabled={isLoading}
                                className="h-10 rounded-lg bg-background hover:bg-muted border-border text-xs font-semibold text-foreground gap-2"
                            >
                                <Github className="w-4 h-4 shrink-0" />
                                GitHub
                            </Button>
                        </div>

                        <p className="text-center text-xs text-muted-foreground pt-2 border-t border-border">
                            Already have an account?{" "}
                            <Link
                                to="/login"
                                className="font-semibold text-foreground hover:text-primary transition-colors underline underline-offset-4 decoration-border hover:decoration-primary"
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>
                </div>

                <div className="lg:hidden text-center text-[11px] text-muted-foreground font-mono pb-2">
                    © 2026 ScriptMind
                </div>
                <div className="hidden lg:block h-3 shrink-0" />
            </main>
        </div>
    );
};

export default Register;
