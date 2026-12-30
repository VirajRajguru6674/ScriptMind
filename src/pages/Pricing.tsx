import { Helmet } from "react-helmet-async";
import { useState, useEffect } from "react";
import { Sidebar } from "@/components/Sidebar";
import PricingTable, { Plan } from '@/components/ui/modern-pricing-table';
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { StretchTabs } from "@/components/ui/stretch-tabs";
import API_BASE_URL from "@/lib/api";

const Pricing = () => {
    const [prices, setPrices] = useState({
        pro_monthly: 999,
        pro_quarterly: 2799,
        pro_yearly: 9999,
        pro_features: "AI Notes, Flashcards, Priority Support",
        expert_monthly: 2499,
        expert_quarterly: 6999,
        expert_yearly: 24999,
        expert_features: "Everything in Pro, Custom Diagrams, Team Collab",
        org_monthly: 14999,
        org_yearly: 149999,
        org_features: "School-wide access, Admin Dashboard, LMS Integration"
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`${API_BASE_URL}/settings/pricing`)
            .then(res => res.json())
            .then(data => {
                setPrices(prev => ({ ...prev, ...data }));
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to load pricing", err);
                setLoading(false);
            });
    }, []);

    const { user } = useAuth();

    const getButtonText = (planName: string, defaultText: string, planType: 'individual' | 'org', interval: 'monthly' | 'quarterly' | 'yearly') => {
        if (!user) return defaultText;

        const currentPlan = (user.plan || 'free').toLowerCase();
        const thisPlan = planName.toLowerCase();
        const userHasOrg = !!user.org_id;
        const userCycle = (user.billing_cycle || 'monthly').toLowerCase();

        if (userHasOrg && planType === 'individual') return defaultText;
        if (!userHasOrg && planType === 'org') return defaultText;

        if (currentPlan === thisPlan && userCycle === interval) return "Current Plan";
        return defaultText;
    };

    const isCurrentPlan = (planName: string, planType: 'individual' | 'org', interval: 'monthly' | 'quarterly' | 'yearly') => {
        if (!user) return false;

        const currentPlan = (user.plan || 'free').toLowerCase();
        const thisPlan = planName.toLowerCase();
        const userHasOrg = !!user.org_id;
        const userCycle = (user.billing_cycle || 'monthly').toLowerCase();

        if (userHasOrg && planType === 'individual') return false;
        if (!userHasOrg && planType === 'org') return false;

        return currentPlan === thisPlan && userCycle === interval;
    };

    const [category, setCategory] = useState<"individuals" | "organizations">("individuals");
    const [individualInterval, setIndividualInterval] = useState<"monthly" | "yearly">("monthly");
    const [orgInterval, setOrgInterval] = useState<"quarterly" | "yearly">("quarterly");

    const plans: Plan[] = category === "individuals" ? [
        {
            title: "Free",
            price: { monthly: 0, yearly: 0, quarterly: 0 },
            description: "Essential tools for casual learners.",
            features: [
                "5 AI-powered notes/mo",
                "Standard GPT-3.5 summaries",
                "720p video downloads",
                "PDF exports with watermarks",
                "Public community access"
            ],
            ctaText: getButtonText("Free", "Start free", 'individual', 'monthly'),
            ctaHref: "/checkout?plan=Free&price=0&interval=month",
            isFeatured: false,
            disabled: isCurrentPlan("Free", 'individual', 'monthly')
        },
        {
            title: "Pro",
            price: {
                monthly: prices.pro_monthly,
                yearly: prices.pro_yearly,
                quarterly: 0
            },
            description: "Built for students studying every week.",
            features: [
                "100 AI-powered notes/mo",
                "Advanced GPT-4 / Gemini Pro",
                "Interactive flashcards",
                "1080p Full HD downloads",
                "Priority note processing",
                "No PDF watermarks"
            ],
            ctaText: getButtonText("Pro", "Upgrade to Pro", 'individual', individualInterval),
            ctaHref: `/checkout?plan=Pro&price=${individualInterval === 'monthly' ? prices.pro_monthly : prices.pro_yearly}&interval=${individualInterval === 'monthly' ? 'month' : 'year'}`,
            isFeatured: true,
            disabled: isCurrentPlan("Pro", 'individual', individualInterval)
        },
        {
            title: "Expert",
            price: {
                monthly: prices.expert_monthly,
                yearly: prices.expert_yearly,
                quarterly: 0
            },
            description: "Full capacity for researchers and creators.",
            features: [
                "500 AI-powered notes/mo",
                "Custom mindmaps & diagrams",
                "4K Ultra HD downloads",
                "Full Playlist Downloader",
                "Custom AI tone & detail",
                "24/7 dedicated support"
            ],
            ctaText: getButtonText("Expert", "Upgrade to Expert", 'individual', individualInterval),
            ctaHref: `/checkout?plan=Expert&price=${individualInterval === 'monthly' ? prices.expert_monthly : prices.expert_yearly}&interval=${individualInterval === 'monthly' ? 'month' : 'year'}`,
            isFeatured: false,
            disabled: isCurrentPlan("Expert", 'individual', individualInterval)
        }
    ] : [
        {
            title: "Pro School",
            price: {
                monthly: prices.pro_monthly,
                quarterly: prices.pro_quarterly,
                yearly: prices.pro_yearly
            },
            description: "Shared workspace for departments and cohorts.",
            features: [
                "Team-wide AI notes",
                "Admin analytics dashboard",
                "Shared class folders",
                "Standard API access",
                "Priority support"
            ],
            ctaText: getButtonText("Pro", "Get started", 'org', orgInterval),
            ctaHref: `/checkout?plan=Pro&price=${orgInterval === 'quarterly' ? prices.pro_quarterly : prices.pro_yearly}&interval=${orgInterval === 'quarterly' ? 'quarter' : 'year'}&type=org`,
            isFeatured: false,
            disabled: isCurrentPlan("Pro", 'org', orgInterval)
        },
        {
            title: "Expert School",
            price: {
                monthly: prices.expert_monthly,
                quarterly: prices.expert_quarterly,
                yearly: prices.expert_yearly
            },
            description: "Institution-wide suite for universities.",
            features: [
                "All Expert plan features",
                "LMS integration (Canvas / Moodle)",
                "Bulk student onboarding",
                "Enterprise SSO security",
                "Dedicated account manager"
            ],
            ctaText: getButtonText("Expert", "Get started", 'org', orgInterval),
            ctaHref: `/checkout?plan=Expert&price=${orgInterval === 'quarterly' ? prices.expert_quarterly : prices.expert_yearly}&interval=${orgInterval === 'quarterly' ? 'quarter' : 'year'}&type=org`,
            isFeatured: true,
            disabled: isCurrentPlan("Expert", 'org', orgInterval)
        }
    ];

    if (loading) return null;

    return (
        <>
            <Helmet>
                <title>Pricing — ScriptMind</title>
            </Helmet>

            <div className="flex h-screen bg-background overflow-hidden selection:bg-primary/15">
                <Sidebar />
                <main className="flex-1 flex flex-col min-w-0 lg:ml-[280px]">
                    <PageHeader
                        title="Pricing"
                        section="Billing"
                        subtitle="Flexible plans for learners & teams"
                        icon={CreditCard}
                    />

                    <div className="flex-1 overflow-y-auto px-5 py-10 md:px-10 md:py-14">
                        <div className="max-w-6xl mx-auto w-full space-y-10 pb-12 animate-fade-in">
                            {/* Heading & Controls */}
                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border pb-8">
                                <div className="space-y-2.5 max-w-xl">
                                    <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                                        Plans &amp; Billing
                                    </p>
                                    <h2 className="text-3xl sm:text-4xl font-bold text-foreground tracking-[-0.03em]">
                                        Simple,{" "}
                                        <span className="font-serif italic font-normal text-primary">
                                            predictable
                                        </span>{" "}
                                        pricing.
                                    </h2>
                                    <p className="text-sm text-muted-foreground leading-relaxed">
                                        Pick the plan that matches your study pace or team size. Switch or cancel anytime.
                                    </p>
                                </div>

                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                                    {/* Category Toggle */}
                                    <StretchTabs<"individuals" | "organizations">
                                        size="md"
                                        showAccentBar
                                        value={category}
                                        onValueChange={setCategory}
                                        ariaLabel="Plan category"
                                        className="rounded-lg"
                                        items={[
                                            { id: "individuals", label: "Individuals" },
                                            { id: "organizations", label: "Organizations" },
                                        ]}
                                    />

                                    {/* Billing Cycle Toggle */}
                                    {category === "individuals" ? (
                                        <StretchTabs<"monthly" | "yearly">
                                            size="md"
                                            showAccentBar
                                            value={individualInterval}
                                            onValueChange={setIndividualInterval}
                                            ariaLabel="Individual billing interval"
                                            className="rounded-lg"
                                            items={[
                                                { id: "monthly", label: "Monthly" },
                                                {
                                                    id: "yearly",
                                                    label: "Yearly",
                                                    badge: (
                                                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                                                            −20%
                                                        </span>
                                                    ),
                                                },
                                            ]}
                                        />
                                    ) : (
                                        <StretchTabs<"quarterly" | "yearly">
                                            size="md"
                                            showAccentBar
                                            value={orgInterval}
                                            onValueChange={setOrgInterval}
                                            ariaLabel="Organization billing interval"
                                            className="rounded-lg"
                                            items={[
                                                { id: "quarterly", label: "Quarterly" },
                                                {
                                                    id: "yearly",
                                                    label: "Yearly",
                                                    badge: (
                                                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                                                            SAVE
                                                        </span>
                                                    ),
                                                },
                                            ]}
                                        />
                                    )}
                                </div>
                            </div>

                            <PricingTable
                                plans={plans}
                                interval={category === "individuals" ? individualInterval : orgInterval}
                            />
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
};

export default Pricing;
