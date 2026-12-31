import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface Ripple {
    id: number;
    x: number;
    y: number;
    size: number;
}

interface Spark {
    id: number;
    x: number;
    y: number;
    angle: number;
    distance: number;
}

export interface KineticButtonProps
    extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onAnimationStart' | 'onDragStart' | 'onDragEnd' | 'onDrag'> {
    isLoading?: boolean;
    isSuccess?: boolean;
    variant?: 'primary' | 'dark';
    children: React.ReactNode;
}

const SPARK_COUNT = 8;

export const KineticButton = React.forwardRef<HTMLButtonElement, KineticButtonProps>(
    (
        {
            className,
            isLoading = false,
            isSuccess = false,
            variant = 'primary',
            disabled,
            onClick,
            children,
            type = 'button',
            ...props
        },
        ref
    ) => {
        const innerRef = useRef<HTMLButtonElement | null>(null);
        const [ripples, setRipples] = useState<Ripple[]>([]);
        const [sparks, setSparks] = useState<Spark[]>([]);
        const nextId = useRef(0);

        const setRefs = useCallback(
            (node: HTMLButtonElement | null) => {
                innerRef.current = node;
                if (typeof ref === 'function') ref(node);
                else if (ref) ref.current = node;
            },
            [ref]
        );

        const triggerBurst = (e: React.MouseEvent<HTMLButtonElement>) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
            const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
            const size = Math.max(rect.width, rect.height) * 2.2;
            const baseId = nextId.current++;

            const newRipple: Ripple = { id: baseId, x, y, size };
            setRipples((prev) => [...prev, newRipple]);
            setTimeout(() => {
                setRipples((prev) => prev.filter((r) => r.id !== baseId));
            }, 650);

            const burst: Spark[] = Array.from({ length: SPARK_COUNT }).map((_, i) => ({
                id: baseId * 100 + i,
                x,
                y,
                angle: (i / SPARK_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
                distance: 22 + Math.random() * 18,
            }));
            setSparks((prev) => [...prev, ...burst]);
            setTimeout(() => {
                const ids = new Set(burst.map((s) => s.id));
                setSparks((prev) => prev.filter((s) => !ids.has(s.id)));
            }, 560);
        };

        const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
            if (!disabled && !isLoading) {
                triggerBurst(e);
            }
            onClick?.(e);
        };

        const isDark = variant === 'dark';

        return (
            <motion.button
                ref={setRefs}
                type={type}
                disabled={disabled}
                onClick={handleClick}
                whileHover={!disabled ? { scale: 1.02 } : undefined}
                whileTap={!disabled ? { scale: 0.95 } : undefined}
                transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                className={cn(
                    'btn-stylish relative inline-flex items-center justify-center gap-2 overflow-hidden select-none rounded-lg font-semibold text-sm group',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    'disabled:pointer-events-none disabled:opacity-50',
                    isSuccess && !isLoading
                        ? 'bg-emerald-600 hover:bg-emerald-600 text-white shadow-[0_6px_22px_-6px_rgba(16,185,129,0.65)]'
                        : isDark
                            ? 'bg-foreground text-background hover:bg-foreground/95'
                            : 'bg-primary text-primary-foreground hover:bg-primary/95',
                    isLoading && !isDark && 'btn-stylish-loading',
                    className
                )}
                {...props}
            >
                {/* Origin-aware liquid click ripple */}
                <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                    <AnimatePresence>
                        {ripples.map((r) => (
                            <motion.span
                                key={r.id}
                                initial={{ opacity: 0.55, scale: 0 }}
                                animate={{ opacity: 0, scale: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                                style={{
                                    left: r.x - r.size / 2,
                                    top: r.y - r.size / 2,
                                    width: r.size,
                                    height: r.size,
                                }}
                                className={cn(
                                    'absolute rounded-full',
                                    isDark ? 'bg-background/35' : 'bg-white/40'
                                )}
                            />
                        ))}
                    </AnimatePresence>
                </span>

                {/* Radial micro spark burst */}
                <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                    <AnimatePresence>
                        {sparks.map((s) => (
                            <motion.span
                                key={s.id}
                                initial={{
                                    x: s.x,
                                    y: s.y,
                                    opacity: 1,
                                    scale: 1,
                                }}
                                animate={{
                                    x: s.x + Math.cos(s.angle) * s.distance,
                                    y: s.y + Math.sin(s.angle) * s.distance,
                                    opacity: 0,
                                    scale: 0.2,
                                }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                                className={cn(
                                    'absolute w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full',
                                    isDark ? 'bg-background/90' : 'bg-white/95'
                                )}
                            />
                        ))}
                    </AnimatePresence>
                </span>

                {/* Success pulse wave */}
                <AnimatePresence>
                    {isSuccess && !isLoading && (
                        <motion.span
                            key="success-pulse"
                            initial={{ opacity: 0.45, scale: 0.6 }}
                            animate={{ opacity: 0, scale: 1.8 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-white/30"
                        />
                    )}
                </AnimatePresence>

                {/* Racing bottom progress bar while loading */}
                <AnimatePresence>
                    {isLoading && (
                        <motion.span
                            key="loading-track"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] bg-white/20 overflow-hidden"
                        >
                            <motion.span
                                animate={{ x: ['-100%', '220%'] }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 1.05,
                                    ease: 'easeInOut',
                                }}
                                className="block h-full w-1/2 rounded-full bg-white/90"
                            />
                        </motion.span>
                    )}
                </AnimatePresence>

                {/* Button Content */}
                <span className="relative z-10 inline-flex items-center justify-center gap-2">
                    {children}
                </span>
            </motion.button>
        );
    }
);

KineticButton.displayName = 'KineticButton';

export function DrawnCheck({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            className={cn('w-4 h-4 shrink-0', className)}
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <motion.path
                d="M5 13l4 4L19 7"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            />
        </svg>
    );
}
