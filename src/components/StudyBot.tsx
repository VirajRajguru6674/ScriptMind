import React, { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  Smile,
  Minus,
  Compass,
  Settings,
} from "lucide-react";
import { useNotes } from "@/context/NotesContext";
import { useBotConfig, type BotMotionId } from "@/lib/botStore";
import { BotCharacterSvg, type BotMood } from "@/components/BotCharacters";
import API_BASE_URL from "@/lib/api";
import { cn } from "@/lib/utils";

interface BotMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
}

const JOKES = [
  "Why did the YouTube lecture break up with the textbook? Too many skips in the relationship.",
  "I asked my notes to summarize my life. They returned: 'Buffering… please hydrate.'",
  "Flashcards are just tiny paper gyms for your brain. No pain, no retain!",
  "My favorite study method is Pomodoro: 25 minutes of work, 4 hours of tomato research.",
  "Why do programmers prefer dark mode? Because light attracts bugs. Same for sleepy students!",
  "I read 10 pages in 2 seconds. Do I remember them? Let’s call it… 'abstract intuition.'",
  "Fun fact: pressing Ctrl+K makes you feel 37% more like a movie hacker.",
];

const POKE_QUIPS = [
  "Whoa! My sparkles almost fell off!",
  "Hey! Careful, I run on tea and transcripts.",
  "Boop received! +10 focus points awarded.",
  "Do that again and I’m turning into a toaster.",
  "Wheeee! Look ma, no hands!",
];

const HIDDEN_PATHS = ["/login", "/register", "/forgot-password"];

function getPageTips(
  pathname: string,
  botName: string
): { greeting: string; chips: { label: string; reply?: string; to?: string }[] } {
  if (pathname === "/settings") {
    return {
      greeting: `Ooh, makeover time! You can even change my colors and character in Study Bot settings!`,
      chips: [
        { label: "Customize me", to: "/settings?tab=bot" },
        { label: "Full-screen video?", reply: "Open Settings → Hero Stage, add a video or YouTube link, and tap Full Hero or Whole Screen." },
        { label: "Tell me a joke" },
      ],
    };
  }
  if (pathname === "/admin") {
    return {
      greeting: "Boss mode unlocked! Press Ctrl+K here for instant teleport powers.",
      chips: [
        { label: "Admin tips", reply: "Check row boxes for bulk plan edits, or click any user to slide out the inspector drawer!" },
        { label: "14-day chart?", reply: "Tap the Activity tab — you'll see a live stacked chart from your real logs." },
        { label: "Tell me a joke" },
      ],
    };
  }
  if (pathname === "/playlist") {
    return {
      greeting: "Playlist party! Queue up a whole series and let's binge-learn.",
      chips: [
        { label: "Workspace", to: "/" },
        { label: "Tell me a joke" },
      ],
    };
  }
  return {
    greeting: `Hey! I'm ${botName}. Paste any YouTube link and I'll help turn it into simple study notes.`,
    chips: [
      { label: "How do notes work?", reply: "Paste a YouTube URL and click Generate notes. I'll pull takeaways, flashcards, and Q&A!" },
      { label: "Change my look", to: "/settings?tab=bot" },
      { label: "Tell me a joke" },
    ],
  };
}

function getLocalBrainReply(input: string, botName: string, navigate: (to: string) => void): string | null {
  const q = input.toLowerCase().trim();
  if (q.includes("joke") || q.includes("funny") || q.includes("laugh")) {
    return JOKES[Math.floor(Math.random() * JOKES.length)];
  }
  if (q.includes("who are you") || q.includes("your name")) {
    return `I'm ${botName} — your pocket study buddy! You can customize my character and colors inside Settings → Study Bot.`;
  }
  if (q.includes("hi") || q.includes("hello") || q.includes("hey") || q.includes("yo")) {
    return `Hey there, genius! Need help with notes, themes, or a quick study joke?`;
  }
  if (q.includes("bot") || q.includes("character") || q.includes("outfit") || q.includes("color")) {
    setTimeout(() => navigate("/settings?tab=bot"), 650);
    return "Ooh, wardrobe time! Opening Study Bot settings so you can swap my look!";
  }
  if (q.includes("theme") || q.includes("logo") || q.includes("dark") || q.includes("light")) {
    setTimeout(() => navigate("/settings?tab=appearance"), 650);
    return "Opening Appearance right now — spin the color wheel and make it yours!";
  }
  if (q.includes("video") || q.includes("background") || q.includes("hero") || q.includes("wallpaper")) {
    setTimeout(() => navigate("/settings?tab=hero"), 650);
    return "Opening Hero Stage! Upload photos, videos, or drop a YouTube link.";
  }
  if (q.includes("admin")) {
    setTimeout(() => navigate("/admin"), 650);
    return "Teleporting to the Admin Console! Try pressing Ctrl+K once you land.";
  }
  if (q.includes("playlist")) {
    setTimeout(() => navigate("/playlist"), 650);
    return "Heading over to Playlists!";
  }
  if (q.includes("price") || q.includes("pricing") || q.includes("plan")) {
    setTimeout(() => navigate("/pricing"), 650);
    return "Opening Pricing — no sneaky surprises!";
  }
  if (q.includes("note") || q.includes("youtube") || q.includes("how")) {
    return "Just paste any YouTube link on the Workspace page and hit Generate notes!";
  }
  if (q.includes("thank") || q.includes("nice") || q.includes("cool") || q.includes("cute") || q.includes("love")) {
    return "Aww, stop it — my cheeks are glowing! Happy studying!";
  }
  return null;
}

export const StudyBot: React.FC = () => {
  const { config } = useBotConfig();
  const location = useLocation();
  const navigate = useNavigate();
  const { notes, videoInfo } = useNotes();

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [mood, setMood] = useState<BotMood>("idle");
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [voiceOn, setVoiceOn] = useState(config.voiceDefault);
  const [peekText, setPeekText] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<BotMessage[]>([]);
  const [typingId, setTypingId] = useState<string | null>(null);
  const [typedLength, setTypedLength] = useState(0);
  const [motionIdx, setMotionIdx] = useState(0);

  const botRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const dragMovedRef = useRef(false);
  const lastActivityRef = useRef(Date.now());
  const peekTimerRef = useRef<number | null>(null);

  const botName = config.name?.trim() || "Pip";
  const accent =
    config.accentHex && /^#[0-9a-fA-F]{6}$/.test(config.accentHex)
      ? config.accentHex
      : undefined;

  useEffect(() => {
    setVoiceOn(config.voiceDefault);
  }, [config.voiceDefault]);

  const selectedMotions = config.motions || [];
  useEffect(() => {
    setMotionIdx(0);
    if (selectedMotions.length <= 1) return;
    const t = window.setInterval(() => {
      setMotionIdx((i) => (i + 1) % selectedMotions.length);
    }, 2600);
    return () => window.clearInterval(t);
  }, [selectedMotions.length, selectedMotions.join(",")]);

  const activeMotion: BotMotionId | null =
    selectedMotions.length > 0 ? selectedMotions[motionIdx % selectedMotions.length] : null;

  const isHidden = HIDDEN_PATHS.includes(location.pathname) || !config.enabled;
  const pageTips = getPageTips(location.pathname, botName);

  const speak = useCallback(
    (text: string) => {
      if (!voiceOn || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.06;
        utter.pitch = 1.2;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore
      }
    },
    [voiceOn]
  );

  const showPeek = useCallback((text: string, ms = 3200) => {
    if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
    setPeekText(text);
    peekTimerRef.current = window.setTimeout(() => setPeekText(null), ms);
  }, []);

  const pushBotReply = useCallback(
    (text: string, nextMood: BotMood = "happy") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setMessages((prev) => [...prev.slice(-14), { id, sender: "bot", text }]);
      setTypingId(id);
      setTypedLength(0);
      setMood("talking");
      speak(text);

      let idx = 0;
      const step = () => {
        idx += 2;
        if (idx >= text.length) {
          setTypedLength(text.length);
          setTypingId(null);
          setMood(nextMood);
          setTimeout(() => setMood((m) => (m === nextMood ? "idle" : m)), 2200);
          return;
        }
        setTypedLength(idx);
        window.setTimeout(step, 20);
      };
      window.setTimeout(step, 20);
    },
    [speak]
  );

  useEffect(() => {
    if (open && messages.length === 0) {
      pushBotReply(pageTips.greeting, "happy");
    }
  }, [open]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typedLength, open]);

  useEffect(() => {
    if (isHidden || minimized) return;
    const onMove = (e: MouseEvent) => {
      lastActivityRef.current = Date.now();
      if (mood === "sleepy") setMood("idle");
      const el = botRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / 240;
      const dy = (e.clientY - (r.top + r.height / 2)) / 240;
      setEyeOffset({
        x: Math.max(-3.5, Math.min(3.5, dx * 3.5)),
        y: Math.max(-2.5, Math.min(2.5, dy * 2.5)),
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [isHidden, minimized, mood]);

  useEffect(() => {
    if (isHidden || minimized) return;
    const blinkTimer = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 140);
      if (!open && Date.now() - lastActivityRef.current > 35000 && mood === "idle") {
        setMood("sleepy");
      }
    }, 3600);
    return () => window.clearInterval(blinkTimer);
  }, [isHidden, minimized, open, mood]);

  const handlePoke = () => {
    const quip = POKE_QUIPS[Math.floor(Math.random() * POKE_QUIPS.length)];
    setMood("surprised");
    setSpinning(true);
    window.setTimeout(() => setSpinning(false), 580);
    window.setTimeout(() => setMood("happy"), 520);
    window.setTimeout(() => setMood("idle"), 2600);
    if (open) {
      pushBotReply(quip, "happy");
    } else {
      showPeek(quip, 3200);
      speak(quip);
    }
  };

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text) return;
    if (!rawText) setInput("");
    setMessages((prev) => [...prev.slice(-14), { id: `u-${Date.now()}`, sender: "user", text }]);
    setMood("thinking");

    const localReply = getLocalBrainReply(text, botName, navigate);
    if (localReply) {
      window.setTimeout(() => pushBotReply(localReply, "happy"), 360);
      return;
    }

    if (notes) {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_BASE_URL}/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            notes,
            message: `Reply briefly (1-2 cute, simple sentences) as ${botName} the friendly study buddy: ${text}`,
            videoTitle: videoInfo?.title || "",
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.reply) {
            pushBotReply(data.reply, "happy");
            return;
          }
        }
      } catch {
        // fallback cleanly
      }
    }

    window.setTimeout(() => {
      pushBotReply(
        "Hmm, my tiny brain missed that! Ask for a joke, say 'change my look', or open a video to chat about your notes!",
        "idle"
      );
    }, 450);
  };

  if (isHidden) return null;

  const isLeft = config.position === "bottom-left";
  const scaleFactor = config.size === "sm" ? 0.84 : config.size === "lg" ? 1.15 : 1;

  const chatCardCls =
    config.chatStyle === "glass"
      ? "rounded-2xl bg-card/72 backdrop-blur-xl border border-white/25 shadow-[0_24px_55px_-16px_rgba(0,0,0,0.65)]"
      : config.chatStyle === "sharp"
        ? "rounded-none bg-card border border-border shadow-xl"
        : config.chatStyle === "brutalist"
          ? "rounded-xl bg-card border-2 border-foreground shadow-[5px_5px_0_0_hsl(var(--foreground))]"
          : "rounded-2xl bg-card border border-border shadow-[0_24px_55px_-16px_rgba(0,0,0,0.55)]";

  if (minimized) {
    return (
      <motion.button
        type="button"
        initial={{ x: isLeft ? -40 : 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        onClick={() => {
          setMinimized(false);
          setMood("happy");
          showPeek("Missed me? I'm back!", 2400);
        }}
        title={`Wake up ${botName}`}
        className={cn(
          "fixed bottom-5 z-[80] py-2 bg-card border border-border shadow-lg flex items-center gap-1.5 text-xs font-semibold text-foreground transition-all cursor-pointer",
          isLeft
            ? "left-0 pl-2 pr-3 rounded-r-full border-l-0 hover:pl-3"
            : "right-0 pl-3 pr-2 rounded-l-full border-r-0 hover:pr-3"
        )}
      >
        <span
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ backgroundColor: accent || "hsl(var(--primary))" }}
        />
        {botName}
      </motion.button>
    );
  }

  return (
    <motion.div
      ref={botRef}
      drag
      dragMomentum={false}
      dragElastic={0.12}
      onDragStart={() => {
        dragMovedRef.current = false;
        setMood("surprised");
      }}
      onDrag={() => {
        dragMovedRef.current = true;
      }}
      onDragEnd={() => {
        setMood("happy");
        window.setTimeout(() => setMood("idle"), 1100);
      }}
      className={cn(
        "fixed bottom-4 z-[80] flex flex-col gap-2 touch-none",
        isLeft ? "left-5 items-start" : "right-5 items-end"
      )}
    >
      {/* Expanded Chat Card */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            onPointerDownCapture={(e) => e.stopPropagation()}
            className={cn("w-[300px] sm:w-[320px] overflow-hidden flex flex-col", chatCardCls)}
          >
            <div className="px-3.5 py-2.5 border-b border-border bg-muted/35 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: accent || "hsl(var(--primary))" }}
                />
                <span className="text-xs font-bold text-foreground truncate">{botName}</span>
                <span className="text-[9.5px] font-mono uppercase tracking-wider text-muted-foreground">
                  {mood}
                </span>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => navigate("/settings?tab=bot")}
                  title="Customize bot"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceOn((v) => !v)}
                  title={voiceOn ? "Mute voice" : "Talk out loud"}
                  className={cn(
                    "p-1.5 rounded-lg border transition-colors cursor-pointer",
                    voiceOn
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {voiceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handlePoke}
                  title={`Poke ${botName}`}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <Smile className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setMinimized(true);
                  }}
                  title="Hide bot"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Close chat"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-[210px] overflow-y-auto thin-scrollbar p-3 space-y-2.5 bg-background/45">
              {messages.map((m) => {
                const isTypingThis = m.id === typingId;
                const display = isTypingThis ? m.text.slice(0, typedLength) : m.text;
                return (
                  <div
                    key={m.id}
                    className={cn("flex", m.sender === "user" ? "justify-end" : "justify-start")}
                  >
                    <div
                      style={
                        m.sender === "user" && accent ? { backgroundColor: accent, color: "#fff" } : undefined
                      }
                      className={cn(
                        "max-w-[85%] px-3 py-2 text-xs leading-relaxed",
                        config.chatStyle === "sharp" ? "rounded-none" : "rounded-2xl",
                        m.sender === "user"
                          ? "bg-primary text-primary-foreground rounded-br-sm"
                          : "bg-card border border-border text-foreground rounded-bl-sm"
                      )}
                    >
                      {display}
                      {isTypingThis && (
                        <span className="inline-block w-1 h-3 ml-0.5 bg-primary animate-pulse align-middle" />
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            <div className="px-3 py-2 border-t border-border bg-muted/20 flex flex-wrap gap-1.5">
              {pageTips.chips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    if (chip.to) {
                      navigate(chip.to);
                      pushBotReply(`Zooming to ${chip.label}!`, "happy");
                    } else if (chip.reply) {
                      pushBotReply(chip.reply, "happy");
                    } else {
                      handleSend(chip.label);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-card border border-border hover:border-primary/50 text-[10.5px] font-medium text-foreground transition-colors cursor-pointer"
                >
                  {chip.to ? (
                    <Compass className="w-2.5 h-2.5 text-primary" />
                  ) : (
                    <Sparkles className="w-2.5 h-2.5 text-primary" />
                  )}
                  {chip.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-2.5 border-t border-border bg-card flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask ${botName} anything...`}
                className="flex-1 h-8 px-3 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                style={accent ? { backgroundColor: accent, color: "#fff" } : undefined}
                className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0 disabled:opacity-40 hover:brightness-110 transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Brief floating speech peek */}
      <AnimatePresence>
        {!open && peekText && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.92 }}
            onClick={() => {
              setPeekText(null);
              setOpen(true);
            }}
            className={cn(
              "max-w-[225px] px-3 py-2 bg-card border border-primary/40 shadow-lg text-xs text-foreground leading-snug cursor-pointer",
              config.chatStyle === "sharp" ? "rounded-none" : "rounded-2xl",
              isLeft ? "rounded-bl-sm" : "rounded-br-sm"
            )}
          >
            {peekText}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Draggable / Clickable Illustrated Companion */}
      <button
        type="button"
        aria-label={`Toggle ${botName} study assistant`}
        onClick={() => {
          if (dragMovedRef.current) {
            dragMovedRef.current = false;
            return;
          }
          lastActivityRef.current = Date.now();
          setPeekText(null);
          setOpen((v) => !v);
          setMood("happy");
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          handlePoke();
        }}
        onMouseEnter={() => {
          if (!open && mood !== "surprised") {
            setMood("happy");
            if (!peekText) showPeek("Click to chat · Double-click to spin!", 2600);
          }
        }}
        onMouseLeave={() => {
          if (!open && mood === "happy") setMood("idle");
        }}
        style={{ transform: `scale(${scaleFactor})`, transformOrigin: isLeft ? "bottom left" : "bottom right" }}
        className="group relative cursor-grab active:cursor-grabbing focus:outline-none"
      >
        <BotCharacterSvg
          character={config.character}
          bodyTone={config.bodyTone}
          accentHex={config.accentHex}
          mood={mood}
          eyeOffset={eyeOffset}
          blinking={blinking}
          spinning={spinning}
          activeMotion={activeMotion}
          avatarTraits={config.avatarTraits}
          uid="floating-bot"
        />
      </button>
    </motion.div>
  );
};
