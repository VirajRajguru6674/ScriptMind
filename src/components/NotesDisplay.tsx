import {
  Loader2, ChevronLeft, ChevronRight,
  MessageSquare, FileText, Layers, List, Key,
  BrainCircuit, ArrowLeft, CheckCircle2, XCircle, Network, HelpCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";
import { useState, useRef, useEffect, useImperativeHandle, forwardRef, useCallback } from "react";
import { ChatInterface } from "./ChatInterface";
import { Flashcard } from "./Flashcard";
import { Mermaid } from "./Mermaid";
import { GenerationLoader } from "./GenerationLoader";
import { NotesActionSpinner } from "./NotesActionSpinner";
import API_BASE_URL from "@/lib/api";
import { cn } from "@/lib/utils";
import { StretchTabs, StretchTabPanel } from "@/components/ui/stretch-tabs";

interface NotesDisplayProps {
  notes: string;
  isLoading: boolean;
  videoTitle?: string;
}

export type NotesDisplayHandle = {
  triggerTool: (type: ToolType) => void;
  triggerQuickPrompt: (prompt: string) => void;
  copyNotes: () => void;
  downloadNotes: () => void;
  printNotes: () => void;
};

type ToolType = 'flashcards' | 'quiz' | 'summary' | 'key_terms' | 'eli5' | 'mind_map' | null;

const studyTools: { type: Exclude<ToolType, null>; icon: typeof FileText; title: string; desc: string; tag: string }[] = [
  { type: 'flashcards', icon: Layers, title: 'Flashcards', desc: '10 interactive Q&A cards for active recall and retention.', tag: 'DECK' },
  { type: 'quiz', icon: HelpCircle, title: 'Quiz Me', desc: '10 multiple-choice questions to check comprehension.', tag: 'TEST' },
  { type: 'summary', icon: List, title: 'Summary', desc: 'Concise bullet breakdown of the main arguments.', tag: 'BRIEF' },
  { type: 'key_terms', icon: Key, title: 'Key Terms', desc: 'Essential vocabulary and concepts defined clearly.', tag: 'GLOSSARY' },
  { type: 'eli5', icon: BrainCircuit, title: 'Explain Simply', desc: 'Core ideas rewritten in plain, jargon-free language.', tag: 'SIMPLE' },
  { type: 'mind_map', icon: Network, title: 'Mind Map', desc: 'Structured diagram linking major topics together.', tag: 'DIAGRAM' },
];

const mdComponents = {
  h1: ({ children }: any) => (
    <h1 className="text-xl font-bold tracking-[-0.025em] leading-snug text-foreground pb-3 mb-4 border-b border-border">
      {children}
    </h1>
  ),
  h2: ({ children }: any) => (
    <h2 className="text-[15px] font-semibold tracking-[-0.015em] leading-snug text-foreground mt-6 mb-2.5">
      {children}
    </h2>
  ),
  h3: ({ children }: any) => (
    <h3 className="text-[13.5px] font-semibold text-foreground mt-4 mb-1.5">
      {children}
    </h3>
  ),
  p: ({ children }: any) => (
    <p className="text-[13.5px] leading-[1.68] text-foreground/85 my-2">
      {children}
    </p>
  ),
  ul: ({ children }: any) => (
    <ul className="list-disc pl-5 my-2 space-y-1.5 text-[13.5px] leading-[1.62] text-foreground/85 marker:text-primary/75">
      {children}
    </ul>
  ),
  ol: ({ children }: any) => (
    <ol className="list-decimal pl-5 my-2 space-y-1.5 text-[13.5px] leading-[1.62] text-foreground/85 marker:text-muted-foreground marker:font-mono marker:text-xs">
      {children}
    </ol>
  ),
  li: ({ children }: any) => <li className="pl-0.5">{children}</li>,
  strong: ({ children }: any) => (
    <strong className="font-semibold text-foreground">{children}</strong>
  ),
  blockquote: ({ children }: any) => (
    <blockquote className="border-l-2 border-primary/60 pl-3.5 pr-3 py-2 my-3 bg-muted/45 rounded-r-lg text-[13px] text-muted-foreground leading-relaxed">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-5 border-border" />,
  a: ({ href, children }: any) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary underline underline-offset-4 decoration-primary/40 hover:decoration-primary"
    >
      {children}
    </a>
  ),
  code: ({ inline, className, children }: any) =>
    inline || !className ? (
      <code className="px-1.5 py-0.5 rounded bg-muted border border-border text-[12px] font-mono text-foreground">
        {children}
      </code>
    ) : (
      <code className={cn("font-mono text-xs", className)}>{children}</code>
    ),
  pre: ({ children }: any) => (
    <pre className="p-3.5 rounded-lg bg-muted/70 border border-border overflow-x-auto my-3 text-xs leading-relaxed">
      {children}
    </pre>
  ),
};

function renderInlineMd(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-muted border border-border text-[11.5px] font-mono text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
}

// Render markdown cleanly, converting GFM pipe tables (even single-line squashed ones) into styled tables
function renderFormattedNotes(raw: string) {
  const normalized = (raw || "").replace(/\|\s+\|(?=(?:[^|\n]*\|))/g, "|\n|");
  const lines = normalized.split("\n");
  const blocks: Array<{ type: "md"; content: string } | { type: "table"; headers: string[]; rows: string[][] }> = [];

  let i = 0;
  let mdBuffer: string[] = [];

  const flushMd = () => {
    if (mdBuffer.length) {
      blocks.push({ type: "md", content: mdBuffer.join("\n") });
      mdBuffer = [];
    }
  };

  const splitRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  const isSeparator = (line: string) =>
    /^\|?[\s:-]+(\|[\s:-]+)+\|?$/.test(line.trim());

  while (i < lines.length) {
    const line = lines[i];
    const next = lines[i + 1];
    if (
      line.trim().includes("|") &&
      next !== undefined &&
      isSeparator(next)
    ) {
      flushMd();
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }
    mdBuffer.push(line);
    i++;
  }
  flushMd();

  return blocks.map((block, idx) => {
    if (block.type === "table") {
      return (
        <div key={idx} className="my-4 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="bg-muted/60 border-b border-border">
              <tr>
                {block.headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider font-semibold text-muted-foreground"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-muted/30 transition-colors">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2 text-foreground/85 leading-snug">
                      {renderInlineMd(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    return (
      <ReactMarkdown key={idx} components={mdComponents}>
        {block.content}
      </ReactMarkdown>
    );
  });
}

export const NotesDisplay = forwardRef<NotesDisplayHandle, NotesDisplayProps>(function NotesDisplay({ notes, isLoading, videoTitle }, ref) {
  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState<'notes' | 'chat' | 'tools'>('notes');
  const [tabDir, setTabDir] = useState(1);
  const switchTab = (next: 'notes' | 'chat' | 'tools') => {
    const order = ['notes', 'chat', 'tools'];
    setTabDir(order.indexOf(next) >= order.indexOf(activeTab) ? 1 : -1);
    setActiveTab(next);
  };
  const [pages, setPages] = useState<string[]>([]);
  const contentRef = useRef<HTMLDivElement>(null);

  // Keep loader visible until progress bar completes start -> 100%
  const [showLoader, setShowLoader] = useState(isLoading);
  const [isCompletingLoader, setIsCompletingLoader] = useState(false);

  useEffect(() => {
    if (isLoading) {
      setShowLoader(true);
      setIsCompletingLoader(false);
    } else if (showLoader && notes) {
      setIsCompletingLoader(true);
    } else if (!notes) {
      setShowLoader(false);
      setIsCompletingLoader(false);
    }
  }, [isLoading, notes, showLoader]);

  const handleLoaderComplete = useCallback(() => {
    setIsCompletingLoader(false);
    setShowLoader(false);
  }, []);

  const [activeTool, setActiveTool] = useState<ToolType>(null);
  const [toolContent, setToolContent] = useState<any>(null);
  const [isLoadingTool, setIsLoadingTool] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: number }>({});
  const [showQuizResults, setShowQuizResults] = useState(false);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);

  useEffect(() => {
    if (notes) {
      const paragraphs = notes.split(/\n\n+/);
      const newPages: string[] = [];
      let currentChunk = "";
      const CHARS_PER_PAGE = 2000;

      for (const p of paragraphs) {
        if ((currentChunk.length + p.length) > CHARS_PER_PAGE) {
          if (currentChunk) newPages.push(currentChunk);
          currentChunk = p;
        } else {
          currentChunk += (currentChunk ? '\n\n' : '') + p;
        }
      }
      if (currentChunk) newPages.push(currentChunk);
      setPages(newPages.length > 0 ? newPages : [notes]);
      setCurrentPage(1);
    } else {
      setPages([]);
    }
  }, [notes]);

  const totalPages = pages.length;
  const currentContent = pages[currentPage - 1] || "";

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(notes);
    toast({ title: "Copied", description: "Full notes copied to clipboard." });
  };

  const downloadAsTxt = () => {
    const blob = new Blob([notes], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${videoTitle || "notes"}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded", description: "Notes saved as a text file." });
  };

  const printNotes = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${videoTitle || 'Notes'}</title>
            <style>
              body { font-family: system-ui, sans-serif; padding: 2rem; max-width: 800px; margin: 0 auto; color: #111; }
              h1, h2, h3 { letter-spacing: -0.02em; }
              p { line-height: 1.65; color: #333; }
              pre { background: #f4f4f2; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; white-space: pre-wrap; border: 1px solid #e5e5e0; }
            </style>
          </head>
          <body>
            <h1>${videoTitle || 'Notes'}</h1>
            <pre>${notes}</pre>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
  };

  const generateToolContent = async (type: ToolType) => {
    if (!type || !notes) return;
    setActiveTool(type);
    setIsLoadingTool(true);
    setToolContent(null);
    setQuizAnswers({});
    setShowQuizResults(false);
    setCurrentQuizIndex(0);
    setCurrentCardIndex(0);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/generate-tool`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          type,
          notes,
          videoTitle
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to generate tool content');
      }

      const data = await response.json();
      setToolContent(data.content);
    } catch (error: any) {
      console.error("Tool generation error:", error);
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: error.message || "Could not generate study tool content."
      });
      setActiveTool(null);
    } finally {
      setIsLoadingTool(false);
    }
  };

  useImperativeHandle(ref, () => ({
    triggerTool: (type: ToolType) => {
      if (type) {
        setActiveTab('tools');
        generateToolContent(type);
      }
    },
    triggerQuickPrompt: (prompt: string) => {
      setActiveTab('chat');
      setPendingChatPrompt(prompt);
    },
    copyNotes: copyToClipboard,
    downloadNotes: downloadAsTxt,
    printNotes: printNotes,
  }), [notes, videoTitle]);

  const renderToolView = () => {
    if (isLoadingTool) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-3">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-xs font-medium text-muted-foreground">Generating study material...</p>
        </div>
      );
    }

    if (!toolContent) return null;

    switch (activeTool) {
      case 'summary':
      case 'eli5':
        return (
          <div className="p-5 sm:p-6 max-w-3xl">
            {renderFormattedNotes(toolContent)}
          </div>
        );

      case 'key_terms':
        return (
          <div className="grid sm:grid-cols-2 gap-3 p-6">
            {Array.isArray(toolContent) && toolContent.map((item: any, idx: number) => (
              <div key={idx} className="bg-muted/45 p-4 rounded-lg border border-border space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-sm text-foreground">{item.term}</h4>
                  <span className="text-[10px] font-mono text-muted-foreground">#{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.definition}</p>
              </div>
            ))}
          </div>
        );

      case 'flashcards': {
        if (!Array.isArray(toolContent) || toolContent.length === 0) return null;
        const currentCard = toolContent[currentCardIndex];
        return (
          <div className="p-6 space-y-6 flex flex-col items-center">
            <div className="w-full max-w-md">
              <Flashcard
                key={currentCardIndex}
                id={currentCardIndex}
                front={currentCard.front}
                back={currentCard.back}
              />
            </div>

            <div className="flex items-center justify-between w-full max-w-md border-t border-border pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentCardIndex(p => Math.max(0, p - 1))}
                disabled={currentCardIndex === 0}
                className="font-medium text-xs rounded-lg"
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <span className="text-xs font-mono text-muted-foreground tabular-nums">
                {currentCardIndex + 1} / {toolContent.length}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentCardIndex(p => Math.min(toolContent.length - 1, p + 1))}
                disabled={currentCardIndex === toolContent.length - 1}
                className="font-medium text-xs rounded-lg"
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        );
      }

      case 'quiz': {
        if (!Array.isArray(toolContent) || toolContent.length === 0) return null;

        const correctCount = toolContent.filter((q: any, idx: number) => quizAnswers[idx] === q.correctIndex).length;
        const totalCount = toolContent.length;
        const scorePercentage = Math.round((correctCount / totalCount) * 100) || 0;
        const isCurrentQuestionAnswered = quizAnswers[currentQuizIndex] !== undefined;

        if (showQuizResults) {
          return (
            <div className="p-6 space-y-6">
              <div className="bg-muted/45 border border-border rounded-xl p-6 text-center space-y-2">
                <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">Score Summary</p>
                <div className="text-5xl font-bold text-foreground tabular-nums tracking-tight">{scorePercentage}%</div>
                <p className="text-sm font-medium text-foreground">
                  {correctCount} of {totalCount} answered correctly
                </p>
                <p className="text-xs text-muted-foreground">
                  {scorePercentage === 100 ? 'Complete mastery on this set.' :
                    scorePercentage >= 70 ? 'Strong recall. Review missed items below.' : 'Worth another pass through the notes.'}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-border pb-2">
                  Answer Review
                </h3>
                {toolContent.map((q: any, idx: number) => {
                  const isCorrect = quizAnswers[idx] === q.correctIndex;
                  return (
                    <div key={idx} className={cn(
                      "p-4 rounded-lg border space-y-1.5",
                      isCorrect
                        ? "bg-emerald-500/5 border-emerald-500/25"
                        : "bg-destructive/5 border-destructive/25"
                    )}>
                      <h4 className="font-semibold text-sm text-foreground flex items-start justify-between gap-2">
                        <span>{idx + 1}. {q.question}</span>
                        {isCorrect
                          ? <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          : <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Your answer: <strong className={isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}>{q.options[quizAnswers[idx]]}</strong>
                      </p>
                      {!isCorrect && (
                        <p className="text-xs text-muted-foreground">
                          Correct: <strong className="text-emerald-600 dark:text-emerald-400">{q.options[q.correctIndex]}</strong>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <Button
                className="w-full"
                variant="outline"
                onClick={() => { setQuizAnswers({}); setShowQuizResults(false); setCurrentQuizIndex(0); }}
              >
                Retake Quiz
              </Button>
            </div>
          );
        }

        const q = toolContent[currentQuizIndex];

        return (
          <div className="p-6 space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
                <span>QUESTION {currentQuizIndex + 1} / {totalCount}</span>
                <span className="tabular-nums">{Math.round(((currentQuizIndex) / totalCount) * 100)}%</span>
              </div>
              <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${((currentQuizIndex + 1) / totalCount) * 100}%` }}
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-foreground leading-snug">{currentQuizIndex + 1}. {q.question}</h3>

              <div className="space-y-2">
                {q.options.map((option: string, optIdx: number) => {
                  const isSelected = quizAnswers[currentQuizIndex] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setQuizAnswers(prev => ({ ...prev, [currentQuizIndex]: optIdx }))}
                      className={cn(
                        "w-full flex items-center gap-3 text-left py-3 px-4 rounded-lg border text-sm transition-colors",
                        isSelected
                          ? "bg-primary/10 border-primary text-foreground font-medium"
                          : "bg-card border-border text-foreground/85 hover:bg-muted/60"
                      )}
                    >
                      <span className={cn(
                        "w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono shrink-0 border",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted text-muted-foreground border-border"
                      )}>
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4 gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentQuizIndex(p => Math.max(0, p - 1))}
                disabled={currentQuizIndex === 0}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>

              {currentQuizIndex < totalCount - 1 ? (
                <Button
                  size="sm"
                  onClick={() => setCurrentQuizIndex(p => Math.min(totalCount - 1, p + 1))}
                  disabled={!isCurrentQuestionAnswered}
                >
                  Next <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setShowQuizResults(true)}
                  disabled={!isCurrentQuestionAnswered}
                >
                  Submit &amp; Score
                </Button>
              )}
            </div>
          </div>
        );
      }

      case 'mind_map':
        return (
          <div className="p-6">
            <Mermaid chart={toolContent} />
          </div>
        );

      default:
        return null;
    }
  };

  if (isLoading || showLoader) {
    return (
      <div className="w-full h-full bg-card">
        <GenerationLoader
          isCompleting={isCompletingLoader}
          onComplete={handleLoaderComplete}
        />
      </div>
    );
  }

  if (!notes) return null;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-card text-card-foreground">
      {/* Toolbar Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-b border-border px-4 sm:px-6 py-2.5 bg-muted/30 shrink-0 gap-3 relative z-30 overflow-visible">
        <StretchTabs
          size="md"
          showAccentBar
          value={activeTab}
          onValueChange={switchTab}
          ariaLabel="Notes workspace view"
          className="bg-muted/80 rounded-lg shrink-0"
          items={[
            { id: 'notes', label: 'Notes', icon: FileText },
            { id: 'chat', label: 'Ask AI', icon: MessageSquare },
            { id: 'tools', label: 'Study Tools', icon: Layers },
          ]}
        />

        <div className="flex items-center justify-end gap-1 shrink-0">
          {activeTab === 'notes' && (
            <NotesActionSpinner
              onCopy={copyToClipboard}
              onExport={downloadAsTxt}
              onPrint={printNotes}
            />
          )}
        </div>
      </div>

      {activeTab === 'notes' ? (
        <StretchTabPanel panelKey="notes" direction={tabDir} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto thin-scrollbar px-5 py-6 sm:px-8 sm:py-7" ref={contentRef}>
          <article className="max-w-3xl mx-auto">
            {renderFormattedNotes(currentContent)}
          </article>
          {totalPages > 1 && (
            <div className="max-w-3xl mx-auto mt-10 flex items-center justify-between border-t border-border pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); contentRef.current?.scrollTo(0, 0); }}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <span className="text-xs font-mono text-muted-foreground tabular-nums">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setCurrentPage(p => Math.min(totalPages, p + 1)); contentRef.current?.scrollTo(0, 0); }}
                disabled={currentPage === totalPages}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}
          </div>
        </StretchTabPanel>
      ) : activeTab === 'chat' ? (
        <StretchTabPanel panelKey="chat" direction={tabDir} className="flex-1 overflow-hidden">
          <ChatInterface
            notes={notes}
            videoTitle={videoTitle}
            embedded={true}
            promptToSend={pendingChatPrompt}
            onPromptSent={() => setPendingChatPrompt(null)}
          />
        </StretchTabPanel>
      ) : (
        <StretchTabPanel panelKey="tools" direction={tabDir} className="flex-1 overflow-y-auto p-6 sm:p-8">
          {activeTool ? (
            <div className="max-w-4xl mx-auto">
              <div className="surface-card rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border bg-muted/35 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Button variant="outline" size="icon" onClick={() => setActiveTool(null)} className="h-8 w-8 rounded-lg shrink-0">
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <h2 className="text-sm font-semibold capitalize text-foreground">{activeTool.replace('_', ' ')}</h2>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Study Tool
                  </span>
                </div>
                {renderToolView()}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="space-y-1">
                <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Study Tools</p>
                <h2 className="text-lg font-bold text-foreground tracking-tight">Practice from these notes</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {studyTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.type}
                      onClick={() => generateToolContent(tool.type)}
                      className="surface-card surface-card-hover group flex flex-col justify-between gap-4 p-5 rounded-xl text-left"
                    >
                      <div className="flex items-start justify-between w-full">
                        <div className="w-9 h-9 rounded-lg bg-muted border border-border flex items-center justify-center text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-0.5 rounded bg-muted/60 border border-border">
                          {tool.tag}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">{tool.title}</span>
                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{tool.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </StretchTabPanel>
      )}
    </div>
  );
});
