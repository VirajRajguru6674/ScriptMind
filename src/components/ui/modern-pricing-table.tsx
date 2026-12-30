"use client"

import React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

const AnimatedDigit: React.FC<{ digit: string; index: number }> = ({ digit, index }) => {
    return (
        <div className="relative overflow-hidden inline-block min-w-[0.62em] text-center">
            <AnimatePresence mode="wait">
                <motion.span
                    key={digit}
                    initial={{ y: 14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -14, opacity: 0 }}
                    transition={{
                        duration: 0.22,
                        delay: index * 0.03,
                        ease: [0.22, 1, 0.36, 1]
                    }}
                    className="block"
                >
                    {digit}
                </motion.span>
            </AnimatePresence>
        </div>
    )
}

const ScrollingNumber: React.FC<{ value: number }> = ({ value }) => {
    const numberString = (value || 0).toLocaleString('en-IN')

    return (
        <div className="flex items-center tabular-nums">
            {numberString.split('').map((digit, index) => (
                <AnimatedDigit
                    key={`${value}-${index}`}
                    digit={digit}
                    index={index}
                />
            ))}
        </div>
    )
}

export interface Plan {
    title: string
    price: {
        monthly: number
        quarterly: number
        yearly: number
    }
    description: string
    features: string[]
    ctaText: string
    ctaHref: string
    isFeatured?: boolean
    disabled?: boolean
}

interface PricingTableProps {
    plans: Plan[]
    interval: "monthly" | "quarterly" | "yearly"
}

const PricingTable: React.FC<PricingTableProps> = ({ plans, interval }) => {
    const getPriceValue = (plan: Plan) => {
        if (interval === 'monthly') return plan.price.monthly;
        if (interval === 'quarterly') return plan.price.quarterly;
        return plan.price.yearly;
    }

    const getIntervalLabel = () => {
        if (interval === 'monthly') return '/mo';
        if (interval === 'quarterly') return '/qtr';
        return '/yr';
    }

    return (
        <div className="w-full">
            <div
                className={cn(
                    "grid grid-cols-1 gap-5 items-stretch",
                    plans.length === 1
                        ? "max-w-md mx-auto"
                        : plans.length === 2
                            ? "md:grid-cols-2 max-w-3xl mx-auto"
                            : plans.length === 3
                                ? "md:grid-cols-3"
                                : "md:grid-cols-2 xl:grid-cols-4"
                )}
            >
                {plans.map((plan) => (
                    <div
                        key={plan.title}
                        className={cn(
                            "surface-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-colors",
                            plan.isFeatured && "border-t-2 border-t-primary border-x-border border-b-border ring-1 ring-primary/15"
                        )}
                    >
                        <div className="space-y-6">
                            {/* Header */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-lg font-bold text-foreground tracking-tight">
                                        {plan.title}
                                    </h3>
                                    {plan.isFeatured && !plan.disabled && (
                                        <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/25 text-primary text-[10px] font-mono uppercase tracking-wider font-semibold">
                                            Recommended
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground leading-relaxed min-h-[2rem]">
                                    {plan.description}
                                </p>
                            </div>

                            {/* Price */}
                            <div className="pb-6 border-b border-border space-y-1">
                                <div className="flex items-baseline gap-0.5 text-foreground">
                                    <span className="text-xl font-semibold text-muted-foreground">₹</span>
                                    <span className="text-4xl font-bold tracking-tight">
                                        <ScrollingNumber value={getPriceValue(plan)} />
                                    </span>
                                    <span className="text-sm font-medium text-muted-foreground ml-1">
                                        {getIntervalLabel()}
                                    </span>
                                </div>
                                <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                                    Billed {interval}
                                </p>
                            </div>

                            {/* Features */}
                            <ul className="space-y-3 pb-8">
                                {plan.features.map((feature) => (
                                    <li key={feature} className="flex items-start gap-2.5 text-[13px] text-foreground/90">
                                        <Check className={cn(
                                            "w-4 h-4 shrink-0 mt-0.5",
                                            plan.isFeatured ? "text-primary" : "text-muted-foreground"
                                        )} />
                                        <span className="leading-snug">{feature}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <Button
                            asChild={!plan.disabled}
                            variant={plan.isFeatured ? "default" : "outline"}
                            className={cn(
                                "w-full h-10 rounded-lg font-semibold text-sm",
                                plan.isFeatured
                                    ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                                    : "bg-card hover:bg-muted text-foreground border-border"
                            )}
                            disabled={plan.disabled}
                        >
                            {plan.disabled ? (
                                <span>{plan.ctaText}</span>
                            ) : (
                                <a href={plan.ctaHref}>{plan.ctaText}</a>
                            )}
                        </Button>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default PricingTable
