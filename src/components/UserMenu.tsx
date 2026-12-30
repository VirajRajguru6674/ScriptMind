import { LogOut, Settings, Shield } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const UserMenu = () => {
    const { user, logout, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    if (!isAuthenticated || !user) {
        return (
            <div className="flex gap-1.5">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate("/login")}
                    className="h-8 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                    Sign in
                </Button>
                <Button
                    size="sm"
                    onClick={() => navigate("/register")}
                    className="h-8 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
                >
                    Sign up
                </Button>
            </div>
        );
    }

    const plan = (user.plan || 'free').toLowerCase();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className="flex items-center gap-2.5 h-9 px-2 rounded-lg hover:bg-sidebar-accent transition-colors min-w-0 max-w-[190px]"
                >
                    <Avatar className="w-7 h-7 border border-border shrink-0">
                        <AvatarImage src={user.avatar_url} />
                        <AvatarFallback className="bg-foreground text-background font-semibold text-xs">
                            {user.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div className="hidden sm:flex flex-col items-start min-w-0 leading-tight">
                        <span className="text-xs font-semibold text-foreground truncate max-w-[120px]">
                            {user.username}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                            {plan}
                        </span>
                    </div>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-56 bg-popover border border-border shadow-lg">
                <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-foreground truncate max-w-[130px]" title={user.username}>
                                {user.username}
                            </p>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono uppercase font-semibold border ${
                                plan === 'expert'
                                    ? 'bg-primary/10 text-primary border-primary/25'
                                    : plan === 'pro'
                                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                                        : 'bg-muted text-muted-foreground border-border'
                            }`}>
                                {user.plan || 'Free'}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate" title={user.email}>{user.email}</p>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={() => navigate("/settings")}
                    className="cursor-pointer"
                >
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                </DropdownMenuItem>
                {user.role === 'admin' && (
                    <DropdownMenuItem
                        onClick={() => navigate("/admin")}
                        className="cursor-pointer text-primary focus:text-primary"
                    >
                        <Shield className="mr-2 h-4 w-4" />
                        <span>Admin Console</span>
                    </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive"
                >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sign out</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
