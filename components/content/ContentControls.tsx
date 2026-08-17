"use client";

import { Copy, Download, Save, Sparkles, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { downloadTextFile } from "@/lib/utils";
import { toPlainForDetector } from "@/lib/detector-export";
import toast from "react-hot-toast";

interface ContentControlsProps {
  content: string;
  contentId?: string;
  onSave?: () => void;
  saving?: boolean;
  onHumanize?: () => void;
  humanizing?: boolean;
  showHumanize?: boolean;
}

export function ContentControls({
  content,
  contentId,
  onSave,
  saving,
  onHumanize,
  humanizing,
  showHumanize,
}: ContentControlsProps) {
  const handleCopyPlain = async () => {
    const plain = toPlainForDetector(content);
    await navigator.clipboard.writeText(plain);
    toast.success("Plain text copied — paste this in Copyleaks");
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    toast.success("Copied to clipboard");
  };

  const handleDownloadTxt = () => {
    downloadTextFile(content, "content.txt");
    toast.success("Downloaded as .txt");
  };

  const handleDownloadDocx = () => {
    const html = `<html><body><pre>${content}</pre></body></html>`;
    const blob = new Blob([html], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "content.doc";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded document");
  };

  return (
    <div className="flex flex-wrap gap-2">
      {showHumanize && onHumanize && (
        <Button
          variant="primary"
          size="sm"
          onClick={onHumanize}
          loading={humanizing}
        >
          <Sparkles className="w-4 h-4" /> Humanize AI Text
        </Button>
      )}
      <Button variant="secondary" size="sm" onClick={handleCopyPlain}>
        <FileText className="w-4 h-4" /> Copy plain
      </Button>
      <Button variant="secondary" size="sm" onClick={handleCopy}>
        <Copy className="w-4 h-4" /> Copy
      </Button>
      <Button variant="secondary" size="sm" onClick={handleDownloadTxt}>
        <Download className="w-4 h-4" /> .txt
      </Button>
      <Button variant="secondary" size="sm" onClick={handleDownloadDocx}>
        <Download className="w-4 h-4" /> .docx
      </Button>
      {onSave && (
        <Button
          variant="primary"
          size="sm"
          onClick={onSave}
          loading={saving}
          disabled={!contentId}
        >
          <Save className="w-4 h-4" /> Save to History
        </Button>
      )}
    </div>
  );
}
