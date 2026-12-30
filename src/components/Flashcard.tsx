import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ArrowLeftRight, RotateCcw } from 'lucide-react';

interface FlashcardProps {
    id: number;
    front: string;
    back: string;
}

export function Flashcard({ id, front, back }: FlashcardProps) {
    const [isFlipped, setIsFlipped] = useState(false);

    return (
        <div
            className="group perspective-1000 w-full h-64 cursor-pointer"
            onClick={() => setIsFlipped(!isFlipped)}
        >
            <div
                className={cn(
                    "relative w-full h-full transition-transform duration-500 transform-style-3d rounded-xl",
                    isFlipped ? "rotate-y-180" : ""
                )}
            >
                {/* Front */}
                <div className="absolute inset-0 w-full h-full backface-hidden surface-card rounded-xl p-6 flex flex-col justify-between text-left border-t-2 border-t-foreground">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                            Prompt · #{String(id + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">Q</span>
                    </div>
                    <p className="text-lg font-semibold text-foreground leading-snug">{front}</p>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground pt-3 border-t border-border">
                        <ArrowLeftRight className="w-3 h-3" /> Click to reveal answer
                    </div>
                </div>

                {/* Back */}
                <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-card border border-primary/40 border-t-2 border-t-primary rounded-xl p-6 flex flex-col justify-between text-left shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-primary font-semibold">
                            Answer · #{String(id + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] font-mono text-primary">A</span>
                    </div>
                    <div className="overflow-y-auto my-3">
                        <p className="text-sm font-medium text-foreground leading-relaxed">{back}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary pt-3 border-t border-border">
                        <RotateCcw className="w-3 h-3" /> Click to flip back
                    </div>
                </div>
            </div>
        </div>
    );
}
