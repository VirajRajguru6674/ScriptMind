import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/hooks/useTheme";
import { Helmet } from "react-helmet-async";
import API_BASE_URL from "@/lib/api";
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
    KeyRound,
    ShieldCheck,
    Lock,
    ArrowLeft,
    Loader2,
    AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Step = "email" | "otp" | "password";

const stepOrder: { id: Step; label: string }[] = [
    { id: "email", label: "01 Email" },
    { id: "otp", label: "02 Code" },
    { id: "password", label: "03 Password" },
];

const ForgotPassword = () => {
    const [step, setStep] = useState<Step>("email");
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [focusedField, setFocusedField] = useState<"email" | "otp" | "password" | null>(null);

    const { theme } = useTheme();
    const { toast } = useToast();
    const navigate = useNavigate();

    const isDark =
        theme === "dark" ||
        (theme === "system" &&
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-color-scheme: dark)").matches);
    const logoSrc = isDark ? "/logo-dark.png" : "/logo-light.png";

    const mascotMood: MascotMood = isLoading
        ? "loading"
        : error
            ? "error"
            : step === "password" && (focusedField === "password" || (newPassword.length > 0 && showPassword))
                ? showPassword
                    ? "passwordShown"
                    : "passwordHidden"
                : focusedField === "email" || focusedField === "otp"
                    ? "email"
                    : "idle";

    const handleSendOTP = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");
        try {
            const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Failed to send OTP");

            setStep("otp");
            toast({
                title: "Verification code sent",
                description: "Please check your email and Teams for the code.",
            });
        } catch (err: any) {
            setError(err.message);
            toast({ variant: "destructive", title: "Error", description: err.message });
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOTP = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");
        try {
            const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, otp }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Invalid OTP");

            setStep("password");
            toast({
                title: "Identity verified",
                description: "You can now choose a new password.",
            });
        } catch (err: any) {
            setError(err.message);
            toast({
                variant: "destructive",
                title: "Verification failed",
                description: err.message,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        setIsLoading(true);
        setError("");
        try {
            const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, otp, newPassword }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Failed to reset password");

            toast({
                title: "Password updated",
                description: "You can now sign in with your new password.",
            });
            navigate("/login");
        } catch (err: any) {
            setError(err.message);
            toast({
                variant: "destructive",
                title: "Reset failed",
                description: err.message,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const currentIndex = stepOrder.findIndex((s) => s.id === step);

    return (
        <div className="min-h-[100dvh] lg:h-[100dvh] flex flex-col lg:flex-row bg-background text-foreground selection:bg-primary/15 overflow-x-hidden lg:overflow-hidden">
            <Helmet>
                <title>Reset password — ScriptMind</title>
            </Helmet>

            {/* Left Editorial Panel (Desktop) */}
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
                        Account Recovery
                    </span>
                </div>

                <div className="relative z-10 space-y-6 max-w-md w-full mx-auto lg:mx-0">
                    <div className="space-y-3">
                        <h2 className="text-3xl xl:text-[40px] font-bold tracking-[-0.035em] leading-[1.08] text-white">
                            Happens to the best of{" "}
                            <span className="font-serif italic font-normal text-[#E5484D]">
                                scholars.
                            </span>
                        </h2>
                        <p className="text-[13px] text-white/60 leading-relaxed">
                            Verify your account with a one-time code and get straight back to your notes library.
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

            {/* Right Recovery Card */}
            <main className="flex-1 flex flex-col justify-between min-h-[100dvh] lg:min-h-0 px-5 py-5 sm:px-8 lg:px-12 relative bg-background overflow-y-auto">
                <div className="flex items-center justify-between w-full shrink-0">
                    <Link to="/" className="lg:hidden inline-flex items-center">
                        <BrandLogo size="sm" />
                    </Link>
                    <div className="hidden lg:block" />
                    <div className="flex items-center gap-2">
                        <Link
                            to="/login"
                            className="text-xs font-medium text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-md transition-colors"
                        >
                            Sign in
                        </Link>
                        <ThemeToggle />
                    </div>
                </div>

                <div className="flex-1 flex items-center justify-center py-6">
                    <div className="w-full max-w-[400px] surface-card rounded-2xl p-6 sm:p-8 space-y-6 animate-fade-in">
                        {/* Step Indicator */}
                        <div className="grid grid-cols-3 gap-1.5">
                            {stepOrder.map((s, idx) => (
                                <div
                                    key={s.id}
                                    className={cn(
                                        "text-[10px] font-mono uppercase tracking-wider px-2 py-1.5 rounded-md border text-center transition-colors",
                                        idx === currentIndex
                                            ? "bg-primary/10 border-primary/30 text-primary font-semibold"
                                            : idx < currentIndex
                                                ? "bg-muted border-border text-foreground"
                                                : "border-transparent bg-muted/40 text-muted-foreground"
                                    )}
                                >
                                    {s.label}
                                </div>
                            ))}
                        </div>

                        <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                                <KeyRound className="w-3.5 h-3.5 text-primary" />
                                Security
                            </div>
                            <h1 className="text-2xl font-bold tracking-[-0.03em] text-foreground">
                                {step === "email" && "Reset your password"}
                                {step === "otp" && "Enter verification code"}
                                {step === "password" && "Set a new password"}
                            </h1>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {step === "email" && "Enter your email address to receive a 6-digit recovery code."}
                                {step === "otp" && `We sent a 6-digit code to ${email}. Check your inbox or Teams.`}
                                {step === "password" && "Choose a strong new password for your ScriptMind account."}
                            </p>
                        </div>

                        {step === "email" && (
                            <form onSubmit={handleSendOTP} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="email" className="text-xs font-semibold text-foreground">
                                        Email address
                                    </Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                        <Input
                                            id="email"
                                            type="email"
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
                                <Button
                                    type="submit"
                                    className="w-full h-10 rounded-lg text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Sending code...
                                        </>
                                    ) : (
                                        "Send verification code"
                                    )}
                                </Button>
                            </form>
                        )}

                        {step === "otp" && (
                            <form onSubmit={handleVerifyOTP} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="otp" className="text-xs font-semibold text-foreground">
                                        6-digit code
                                    </Label>
                                    <div className="relative">
                                        <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                        <Input
                                            id="otp"
                                            type="text"
                                            value={otp}
                                            onChange={(e) => {
                                                setOtp(e.target.value);
                                                if (error) setError("");
                                            }}
                                            onFocus={() => setFocusedField("otp")}
                                            onBlur={() => setFocusedField(null)}
                                            required
                                            maxLength={6}
                                            placeholder="000000"
                                            className="h-12 pl-10 pr-4 rounded-lg bg-background border-border text-center font-mono text-xl font-bold tracking-[0.4em] tabular-nums focus-visible:ring-1 focus-visible:ring-primary/40"
                                        />
                                    </div>
                                </div>
                                <Button
                                    type="submit"
                                    className="w-full h-10 rounded-lg text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Verifying...
                                        </>
                                    ) : (
                                        "Verify code"
                                    )}
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-xs text-muted-foreground hover:text-foreground"
                                    onClick={() => {
                                        setStep("email");
                                        setError("");
                                    }}
                                >
                                    Use a different email
                                </Button>
                            </form>
                        )}

                        {step === "password" && (
                            <form onSubmit={handleResetPassword} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="newPassword" className="text-xs font-semibold text-foreground">
                                        New password
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                        <Input
                                            id="newPassword"
                                            type={showPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(e) => {
                                                setNewPassword(e.target.value);
                                                if (error) setError("");
                                            }}
                                            onFocus={() => setFocusedField("password")}
                                            onBlur={() => setFocusedField(null)}
                                            required
                                            placeholder="Enter new password"
                                            className="h-10 pl-10 pr-10 rounded-lg bg-background border-border text-sm focus-visible:ring-1 focus-visible:ring-primary/40"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="confirmPassword" className="text-xs font-semibold text-foreground">
                                        Confirm new password
                                    </Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                                        <Input
                                            id="confirmPassword"
                                            type={showPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => {
                                                setConfirmPassword(e.target.value);
                                                if (error) setError("");
                                            }}
                                            onFocus={() => setFocusedField("password")}
                                            onBlur={() => setFocusedField(null)}
                                            required
                                            placeholder="Repeat new password"
                                            className="h-10 pl-10 pr-3.5 rounded-lg bg-background border-border text-sm focus-visible:ring-1 focus-visible:ring-primary/40"
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full h-10 rounded-lg text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Updating...
                                        </>
                                    ) : (
                                        "Update password"
                                    )}
                                </Button>
                            </form>
                        )}

                        {error && (
                            <div
                                role="alert"
                                className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/25 text-destructive text-xs font-medium"
                            >
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="pt-2 border-t border-border text-center">
                            <Link
                                to="/login"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                Back to sign in
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="lg:hidden text-center text-[11px] text-muted-foreground font-mono pb-2">
                    © 2026 ScriptMind
                </div>
                <div className="hidden lg:block h-4 shrink-0" />
            </main>
        </div>
    );
};

export default ForgotPassword;
