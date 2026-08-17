"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { KeywordSuggestions } from "@/components/content/KeywordSuggestions";
import { Loader } from "@/components/ui/Loader";
import toast from "react-hot-toast";
import { Copy, Search, Sparkles, FileText } from "lucide-react";
import { MarkdownContent } from "@/components/ui/MarkdownContent";
import { toPlainForDetector } from "@/lib/detector-export";
import type { KeywordData } from "@/types";

interface HumanizePanelProps {
  initialText?: string;
  contentId?: string;
}

export function HumanizePanel({
  initialText = "",
  contentId,
}: HumanizePanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const [text, setText] = useState(initialText);
  const [humanized, setHumanized] = useState("");
  const [loading, setLoading] = useState(false);

  const [suggestions, setSuggestions] = useState<KeywordData[]>([]);
  const [keywordSeed, setKeywordSeed] = useState("");
  const [loadingKeywords, setLoadingKeywords] = useState(false);

  const fetchKeywords = useCallback(async (content: string) => {
    if (content.trim().length < 20) {
      setSuggestions([]);
      setKeywordSeed("");
      return;
    }
    setLoadingKeywords(true);
    try {
      const res = await fetch("/api/keywords/suggest-from-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuggestions(data.keywords ?? []);
      setKeywordSeed(data.seed ?? "");
      if (data.warning) {
        toast(data.warning, { duration: 6000, icon: "⚠️" });
      }
    } catch (err) {
      setSuggestions([]);
      setKeywordSeed("");
      toast.error(
        err instanceof Error ? err.message : "Keyword suggestion failed"
      );
    } finally {
      setLoadingKeywords(false);
    }
  }, []);

  useEffect(() => {
    if (text.trim().length >= 20) fetchKeywords(text);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTextChange = (value: string) => {
    setText(value);
    setHumanized("");
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchKeywords(value), 800);
  };

  const insertKeyword = (keyword: string) => {
    const ta = textareaRef.current;
    const current = text;

    if (current.toLowerCase().includes(keyword.toLowerCase())) {
      return toast.error("Keyword already in content");
    }

    if (ta) {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const before = current.slice(0, start);
      const after = current.slice(end);
      const needsSpace = before.length > 0 && !/[\s\n]$/.test(before);
      const insert = (needsSpace ? " " : "") + keyword;
      const newText = before + insert + after;
      setText(newText);
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => fetchKeywords(newText), 800);
      requestAnimationFrame(() => {
        ta.focus();
        const pos = start + insert.length;
        ta.setSelectionRange(pos, pos);
      });
    } else {
      const newText = current + (current.endsWith(" ") ? "" : " ") + keyword;
      setText(newText);
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => fetchKeywords(newText), 800);
    }

    toast.success(`"${keyword}" added to content`);
  };

  const handleHumanize = async () => {
    if (!text.trim()) return toast.error("Paste content first");
    if (text.trim().length < 30) {
      return toast.error("Paste at least 30 characters");
    }
    setLoading(true);
    try {
      const res = await fetch("/api/content/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, contentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setHumanized(data.humanizedContent);
      toast.success("Humanized! Copy from results panel.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Humanization failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      <div className="xl:col-span-5">
        <Card className="h-full">
          <h3 className="font-heading text-lg text-text-primary mb-4">
            Paste Your Content
          </h3>
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData("text");
              setTimeout(() => {
                const val = textareaRef.current?.value ?? text + pasted;
                if (val.trim().length >= 20) fetchKeywords(val);
              }, 150);
            }}
            placeholder="Paste AI-generated content here..."
            className="w-full h-72 xl:h-80 bg-surface-2 border border-border rounded-input p-4 text-text-primary placeholder:text-text-muted resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm leading-relaxed"
          />

          <div className="flex flex-col gap-2 mt-4">
            <Button
              onClick={handleHumanize}
              loading={loading}
              fullWidth
              size="lg"
              disabled={text.trim().length < 30}
            >
              <Sparkles className="w-4 h-4" /> Humanize AI Text
            </Button>
            <p className="text-[11px] text-text-muted text-center px-2">
              {text.trim().length < 30
                ? "Paste at least 30 characters"
                : "WriteHuman Standard tone (matches dashboard)"}
            </p>
          </div>
        </Card>
      </div>

      <div className="xl:col-span-3">
        <Card className="h-full sticky top-20">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
            <Search className="w-4 h-4 text-accent" />
            <div>
              <h3 className="font-heading text-sm text-text-primary">
                Keyword Suggestions
              </h3>
              <p className="text-[11px] text-text-muted">From your content</p>
            </div>
          </div>
          <KeywordSuggestions
            suggestions={suggestions}
            loading={loadingKeywords}
            seed={keywordSeed}
            onInsert={insertKeyword}
            contentText={text}
            emptyText={
              text.trim().length >= 20
                ? "Click button below to load keywords"
                : "Paste content — keywords appear here."
            }
          />
          {text.trim().length >= 20 && !loadingKeywords && (
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              className="mt-3"
              onClick={() => fetchKeywords(text)}
            >
              <Search className="w-4 h-4" /> Suggest Keywords
            </Button>
          )}
        </Card>
      </div>

      <div className="xl:col-span-4">
        <Card elevated className="h-full">
          <h3 className="font-heading text-lg text-text-primary mb-4">
            Humanized Result
          </h3>
          {loading ? (
            <Loader text="Humanizing content..." />
          ) : humanized ? (
            <div>
              <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                <span className="text-sm text-text-secondary">Output</span>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(toPlainForDetector(humanized));
                      toast.success("Plain text copied for Copyleaks");
                    }}
                  >
                    <FileText className="w-4 h-4" /> Copy plain
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(humanized);
                      toast.success("Copied!");
                    }}
                  >
                    <Copy className="w-4 h-4" /> Copy
                  </Button>
                </div>
              </div>
              <p className="text-[10px] text-text-muted mb-2">
                Copyleaks: use Copy plain. API output may still read as AI on
                Copyleaks — edit 2–3 sentences manually for best results.
              </p>
              <div className="bg-surface-2 border border-border rounded-input p-4 max-h-[28rem] overflow-y-auto">
                <MarkdownContent content={humanized} className="text-sm" />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-text-muted text-sm text-center px-4">
              Paste content and click Humanize AI Text
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
