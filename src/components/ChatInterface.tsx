import { useState, useRef, useEffect } from "react";
import { ArrowUp, User, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import API_BASE_URL from "@/lib/api";
import { cn } from "@/lib/utils";

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
}

interface ChatInterfaceProps {
    notes: string;
    videoTitle?: string;
    embedded?: boolean;
    promptToSend?: string | null;
    onPromptSent?: () => void;
}

export function ChatInterface({ notes, videoTitle, embedded = false, promptToSend, onPromptSent }: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'assistant',
            content: `Notes loaded for **"${videoTitle || 'this video'}"**. Ask me to clarify a section, extract examples, or quiz you on the material.`
        }
    ]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const scrollAreaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollAreaRef.current) {
            const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            }
        }
    }, [messages]);

    const sendPrompt = async (promptText: string) => {
        if (!promptText.trim() || isLoading) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: promptText
        };

        setMessages(prev => [...prev, userMessage]);
        setInput("");
        setIsLoading(true);

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_BASE_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { 'Authorization': `Bearer ${token}` })
                },
                body: JSON.stringify({
                    messages: [...messages, userMessage].map(({ role, content }) => ({ role, content })),
                    context: notes,
                    videoTitle
                })
            });

            if (!response.ok) throw new Error('Failed to fetch response');

            const data = await response.json();

            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: data.reply
            }]);
        } catch (error) {
            console.error("Chat error:", error);
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: "Could not reach the assistant right now. Please try again."
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (promptToSend && promptToSend.trim()) {
            sendPrompt(promptToSend);
            onPromptSent?.();
        }
    }, [promptToSend]);

    const handleSend = async () => {
        await sendPrompt(input);
    };

    return (
        <div className={cn(
            "flex flex-col overflow-hidden bg-background/40",
            embedded ? "h-full" : "h-[640px] mt-6 surface-card rounded-xl"
        )}>
            <ScrollArea ref={scrollAreaRef} className="flex-1 w-full">
                <div className="py-6 space-y-5 px-4 sm:px-6 max-w-3xl mx-auto">
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={cn(
                                "flex gap-3",
                                msg.role === 'user' ? 'justify-end' : 'justify-start'
                            )}
                        >
                            {msg.role === 'assistant' && (
                                <div className="w-7 h-7 rounded-md bg-muted border border-border flex items-center justify-center text-foreground shrink-0 mt-0.5">
                                    <Bot className="w-3.5 h-3.5" />
                                </div>
                            )}

                            <div className={cn(
                                "flex flex-col min-w-0 max-w-[85%]",
                                msg.role === 'user' ? "items-end" : "items-start"
                            )}>
                                <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">
                                    {msg.role === 'user' ? 'You' : 'Assistant'}
                                </span>

                                <div className={cn(
                                    "rounded-xl px-4 py-2.5 text-sm leading-relaxed border",
                                    msg.role === 'user'
                                        ? "bg-foreground text-background border-foreground"
                                        : "bg-card border-border text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                                )}>
                                    <div className={cn(
                                        "prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:border prose-pre:border-border",
                                        msg.role === 'user'
                                            ? "text-background prose-p:text-background prose-strong:text-background prose-code:text-background"
                                            : "dark:prose-invert"
                                    )}>
                                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                                    </div>
                                </div>
                            </div>

                            {msg.role === 'user' && (
                                <div className="w-7 h-7 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5">
                                    <User className="w-3.5 h-3.5" />
                                </div>
                            )}
                        </div>
                    ))}

                    {isLoading && (
                        <div className="flex gap-3 justify-start">
                            <div className="w-7 h-7 rounded-md bg-muted border border-border flex items-center justify-center text-foreground shrink-0 mt-0.5">
                                <Bot className="w-3.5 h-3.5" />
                            </div>
                            <div className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-pulse" />
                                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:150ms]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:300ms]" />
                            </div>
                        </div>
                    )}
                </div>
            </ScrollArea>

            <div className="shrink-0 border-t border-border bg-card p-3 sm:p-4">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSend();
                    }}
                    className="max-w-3xl mx-auto"
                >
                    <div className="flex items-center gap-2 bg-background border border-border focus-within:border-foreground/30 focus-within:ring-2 focus-within:ring-primary/10 rounded-lg p-1.5 transition-all">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask a follow-up about these notes..."
                            className="flex-1 bg-transparent border-none outline-none text-sm text-foreground h-9 px-2.5 placeholder:text-muted-foreground"
                            disabled={isLoading}
                        />
                        <Button
                            type="submit"
                            size="icon"
                            disabled={!input.trim() || isLoading}
                            className="h-9 w-9 rounded-md shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                            <ArrowUp className="h-4 w-4" />
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
