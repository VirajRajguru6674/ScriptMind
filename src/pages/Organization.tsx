
import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Users, UserPlus, Building2, Trash2, Shield, Mail, Loader2, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Zap, Edit2, MoreVertical } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/PageHeader";
import API_BASE_URL from "@/lib/api";

interface OrganizationData {
    id: number;
    name: string;
    owner_id: number;
    owner_name: string;
    max_members: number;
}

interface Member {
    id: number;
    username: string;
    email: string;
    avatar_url: string;
    role: string;
    plan: string;
}

const Organization = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [org, setOrg] = useState<OrganizationData | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [newMemberEmail, setNewMemberEmail] = useState("");
    const [selectedPlan, setSelectedPlan] = useState<"pro" | "expert">("pro");
    const [orgName, setOrgName] = useState("");
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        fetchOrgData();
    }, []);

    const fetchOrgData = async () => {
        try {
            const token = localStorage.getItem('token');
            const orgRes = await fetch(`${API_BASE_URL}/organization`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (orgRes.ok) {
                const data = await orgRes.json();
                setOrg(data);
                
                const membersRes = await fetch(`${API_BASE_URL}/organization/members`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (membersRes.ok) {
                    setMembers(await membersRes.json());
                }
            }
        } catch (error) {
            console.error("Failed to fetch organization data", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateOrg = async () => {
        if (!orgName.trim()) return;
        setActionLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/organization`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: orgName })
            });
            const data = await res.json();
            if (res.ok) {
                toast({ title: "Success", description: "Organization created successfully!" });
                fetchOrgData();
            } else {
                toast({ variant: "destructive", title: "Error", description: data.error });
            }
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Failed to create organization" });
        } finally {
            setActionLoading(false);
        }
    };

    const handleAddMember = async () => {
        if (!newMemberEmail.trim()) return;
        setActionLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/organization/members`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ 
                    email: newMemberEmail,
                    plan: selectedPlan 
                })
            });
            const data = await res.json();
            if (res.ok) {
                toast({ title: "Success", description: "Member added successfully!" });
                setNewMemberEmail("");
                fetchOrgData();
            } else {
                toast({ variant: "destructive", title: "Error", description: data.error });
            }
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Failed to add member" });
        } finally {
            setActionLoading(false);
        }
    };

    const handleRemoveMember = async (memberId: number) => {
        if (!confirm("Are you sure you want to remove this member?")) return;
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/organization/members/${memberId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                toast({ title: "Removed", description: "Member has been removed from organization." });
                fetchOrgData();
            }
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Failed to remove member" });
        }
    };
    
    const handleUpdateMemberPlan = async (memberId: number, plan: "pro" | "expert") => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE_URL}/organization/members/${memberId}`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({ plan })
            });
            if (res.ok) {
                toast({ title: "Updated", description: `Member upgraded to ${plan} successfully.` });
                fetchOrgData();
            } else {
                const data = await res.json();
                toast({ variant: "destructive", title: "Error", description: data.error });
            }
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Failed to update member plan" });
        }
    };

    const isOwner = org && user && org.owner_id === user.id;

    if (loading) return null;

    return (
        <>
            <Helmet>
                <title>Organization - ScriptMind</title>
            </Helmet>

            <div className="flex h-screen bg-background overflow-hidden selection:bg-primary/20 text-foreground">
                <Sidebar />
                <main className="flex-1 flex flex-col min-w-0 lg:ml-[280px]">
                    <PageHeader
                        title="Organization"
                        section="Workspace"
                        subtitle="Manage team seats, plans & member access"
                        icon={Building2}
                        badge={
                            org?.name ? (
                                <span className="px-2 py-0.5 rounded-full bg-muted border border-border text-foreground text-[10px] font-mono">
                                    {org.name}
                                </span>
                            ) : undefined
                        }
                    />

                    <div className="flex-1 overflow-y-auto p-5 md:p-8 max-w-6xl mx-auto w-full pb-12 animate-fade-in space-y-6">

                        {!org ? (
                            <Card className="surface-card rounded-2xl overflow-hidden p-10 sm:p-12 text-center space-y-6 max-w-xl mx-auto mt-6">
                                <div className="w-14 h-14 rounded-xl bg-muted border border-border flex items-center justify-center mx-auto text-primary">
                                    <Building2 className="w-6 h-6" />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Team Workspace</p>
                                    <h2 className="text-2xl font-bold tracking-tight text-foreground">Set up your organization</h2>
                                    <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                                        Create a shared organization to invite members and manage access plans from one place.
                                    </p>
                                </div>

                                {user?.plan === 'organization' ? (
                                    <div className="max-w-sm mx-auto space-y-3 pt-2">
                                        <Input
                                            placeholder="Organization name (e.g. ScriptMind School)"
                                            value={orgName}
                                            onChange={(e) => setOrgName(e.target.value)}
                                            className="h-10 bg-background border-border rounded-lg text-sm"
                                        />
                                        <Button
                                            onClick={handleCreateOrg}
                                            disabled={actionLoading || !orgName.trim()}
                                            className="w-full h-10 rounded-lg text-sm font-semibold"
                                        >
                                            {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Organization"}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-4 pt-2 border-t border-border">
                                        <Badge variant="outline" className="py-1 px-2.5 rounded border-amber-500/25 text-amber-600 dark:text-amber-400 bg-amber-500/10 font-mono uppercase tracking-wider text-[10px]">
                                            Organization plan required
                                        </Badge>
                                        <p className="text-xs text-muted-foreground">
                                            Upgrade to an Organization plan to create and manage teams.
                                        </p>
                                        <Button variant="outline" className="h-10 px-6 rounded-lg font-semibold text-sm" asChild>
                                            <a href="/pricing">View plans</a>
                                        </Button>
                                    </div>
                                )}
                            </Card>
                        ) : (
                            <div className="space-y-6">
                                {/* Org Info + Invite Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                    <Card className="md:col-span-2 surface-card rounded-xl">
                                        <CardHeader className="p-6 pb-4 border-b border-border">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <CardTitle className="text-xl font-bold tracking-tight text-foreground">
                                                        {org.name}
                                                    </CardTitle>
                                                    <CardDescription className="text-xs text-muted-foreground">
                                                        Owned by {org.owner_name}
                                                    </CardDescription>
                                                </div>
                                                <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider bg-primary/10 text-primary border-primary/25">
                                                    Organization
                                                </Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-6">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="p-4 rounded-lg bg-muted/50 border border-border space-y-1.5">
                                                    <div className="flex items-center gap-1.5 text-muted-foreground">
                                                        <Users className="w-3.5 h-3.5 text-primary" />
                                                        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider">Active Members</span>
                                                    </div>
                                                    <div className="text-2xl font-bold text-foreground tabular-nums">
                                                        {members.length} <span className="text-sm font-medium text-muted-foreground">/ {org.max_members}</span>
                                                    </div>
                                                </div>
                                                <div className="p-4 rounded-lg bg-muted/50 border border-border space-y-1.5">
                                                    <div className="flex items-center gap-1.5 text-muted-foreground">
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                                        <span className="text-[10px] font-mono font-semibold uppercase tracking-wider">Status</span>
                                                    </div>
                                                    <div className="text-lg font-bold text-foreground">Active · Expert</div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    {isOwner && (
                                        <Card className="surface-card rounded-xl p-6 space-y-4">
                                            <div className="space-y-1">
                                                <h3 className="text-sm font-bold text-foreground">Add member</h3>
                                                <p className="text-xs text-muted-foreground leading-relaxed">
                                                    Invite a user by email to share organization access.
                                                </p>
                                            </div>
                                            <div className="space-y-3">
                                                <div className="relative">
                                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                    <Input
                                                        placeholder="user@example.com"
                                                        value={newMemberEmail}
                                                        onChange={(e) => setNewMemberEmail(e.target.value)}
                                                        className="h-9 bg-background border-border rounded-lg pl-9 text-xs"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Access Tier</span>
                                                    <Select value={selectedPlan} onValueChange={(v: any) => setSelectedPlan(v)}>
                                                        <SelectTrigger className="h-9 bg-background border-border rounded-lg text-xs font-medium">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="pro" className="text-xs font-medium">
                                                                <div className="flex items-center gap-2">
                                                                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                                                                    <span>Pro Tier</span>
                                                                </div>
                                                            </SelectItem>
                                                            <SelectItem value="expert" className="text-xs font-medium">
                                                                <div className="flex items-center gap-2">
                                                                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                                                                    <span>Expert Tier</span>
                                                                </div>
                                                            </SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <Button
                                                    onClick={handleAddMember}
                                                    disabled={actionLoading || !newMemberEmail.trim()}
                                                    className="w-full h-9 rounded-lg font-semibold text-xs gap-1.5"
                                                >
                                                    {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><UserPlus className="w-3.5 h-3.5" /> Add member</>}
                                                </Button>
                                            </div>
                                        </Card>
                                    )}
                                </div>

                                {/* Members Table */}
                                <Card className="surface-card rounded-xl overflow-hidden">
                                    <CardHeader className="px-6 py-4 border-b border-border bg-muted/35">
                                        <CardTitle className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                                            Team Members ({members.length})
                                        </CardTitle>
                                    </CardHeader>
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-border hover:bg-transparent">
                                                <TableHead className="py-3 pl-6 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">User</TableHead>
                                                <TableHead className="py-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Plan</TableHead>
                                                <TableHead className="py-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Role</TableHead>
                                                <TableHead className="py-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground text-right pr-6">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {members.map((member) => (
                                                <TableRow key={member.id} className="border-border hover:bg-muted/35 transition-colors">
                                                    <TableCell className="py-3.5 pl-6">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-9 h-9 rounded-lg bg-muted border border-border overflow-hidden shrink-0">
                                                                <img src={member.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${member.username}`} alt="" className="w-full h-full object-cover" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="text-sm font-semibold text-foreground truncate">{member.username}</div>
                                                                <div className="text-xs text-muted-foreground truncate">{member.email}</div>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant="outline"
                                                            className={`font-mono uppercase tracking-wider text-[10px] px-2 py-0.5 rounded ${
                                                                member.plan === 'expert'
                                                                    ? 'bg-primary/10 text-primary border-primary/25'
                                                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                                                            }`}
                                                        >
                                                            {member.plan || 'pro'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {member.id === org.owner_id ? (
                                                            <Badge variant="outline" className="bg-muted text-foreground border-border font-mono text-[10px] uppercase tracking-wider inline-flex items-center gap-1 w-fit">
                                                                <Shield className="w-3 h-3 text-primary" /> Owner
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="border-border text-muted-foreground font-mono text-[10px] uppercase tracking-wider">Member</Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right pr-6">
                                                        {isOwner && member.id !== user?.id && (
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-muted">
                                                                        <MoreVertical className="w-4 h-4 text-muted-foreground" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end" className="w-44">
                                                                    <DropdownMenuLabel className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Change Plan</DropdownMenuLabel>
                                                                    <DropdownMenuItem
                                                                        onClick={() => handleUpdateMemberPlan(member.id, 'pro')}
                                                                        className="flex items-center gap-2 text-xs font-medium cursor-pointer"
                                                                    >
                                                                        <Zap className="w-3.5 h-3.5 text-amber-500" /> Pro Tier
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem
                                                                        onClick={() => handleUpdateMemberPlan(member.id, 'expert')}
                                                                        className="flex items-center gap-2 text-xs font-medium cursor-pointer"
                                                                    >
                                                                        <Sparkles className="w-3.5 h-3.5 text-primary" /> Expert Tier
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem
                                                                        onClick={() => handleRemoveMember(member.id)}
                                                                        className="flex items-center gap-2 text-xs font-medium text-destructive focus:text-destructive cursor-pointer"
                                                                    >
                                                                        <Trash2 className="w-3.5 h-3.5" /> Remove Member
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </Card>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </>
    );
};

export default Organization;
