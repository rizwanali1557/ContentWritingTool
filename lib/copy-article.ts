import { marked } from "marked";
import { normalizeMarkdown } from "@/lib/content-format";

marked.setOptions({ gfm: true, breaks: false });

function applyCopyStyles(html: string): string {
  return html
    .replace(
      /<blockquote>/g,
      '<blockquote style="border-left:4px solid #6366f1;padding:8px 16px;margin:16px 0;font-style:italic;color:#4b5563;">'
    )
    .replace(
      /<table>/g,
      '<table style="border-collapse:collapse;width:100%;margin:16px 0;font-size:14px;border:1px solid #d1d5db;">'
    )
    .replace(
      /<th>/g,
      '<th style="border:1px solid #d1d5db;padding:8px 12px;text-align:left;background:#f3f4f6;font-weight:600;">'
    )
    .replace(
      /<td>/g,
      '<td style="border:1px solid #d1d5db;padding:8px 12px;vertical-align:top;">'
    )
    .replace(/<h1>/g, '<h1 style="font-size:24px;font-weight:bold;margin:24px 0 16px;">')
    .replace(
      /<h2>/g,
      '<h2 style="font-size:20px;font-weight:600;margin:24px 0 12px;border-bottom:1px solid #e5e7eb;padding-bottom:8px;">'
    )
    .replace(/<h3>/g, '<h3 style="font-size:18px;font-weight:600;margin:16px 0 8px;">')
    .replace(/<p>/g, '<p style="margin:0 0 16px;line-height:1.65;color:#374151;">')
    .replace(/<ul>/g, '<ul style="margin:0 0 16px;padding-left:24px;">')
    .replace(/<ol>/g, '<ol style="margin:0 0 16px;padding-left:24px;">')
    .replace(/<li>/g, '<li style="margin-bottom:6px;line-height:1.6;">')
    .replace(/<strong>/g, '<strong style="font-weight:600;">');
}

export function markdownToCopyHtml(markdown: string): string {
  const normalized = normalizeMarkdown(markdown);
  const raw = marked.parse(normalized) as string;
  return `<div style="font-family:Georgia,'Times New Roman',serif;color:#111827;">${applyCopyStyles(raw)}</div>`;
}

async function writeRichClipboard(html: string, plain: string): Promise<void> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plain], { type: "text/plain" }),
      }),
    ]);
    return;
  }

  const container = document.createElement("div");
  container.contentEditable = "true";
  container.style.position = "fixed";
  container.style.left = "-9999px";
  container.innerHTML = html;
  document.body.appendChild(container);

  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(container);
  selection?.removeAllRanges();
  selection?.addRange(range);
  document.execCommand("copy");
  selection?.removeAllRanges();
  document.body.removeChild(container);
}

/** Copy article with formatted HTML (tables, blockquotes, headings) for Word/Docs paste */
export async function copyFormattedArticle(markdown: string): Promise<void> {
  const normalized = normalizeMarkdown(markdown);
  const html = markdownToCopyHtml(normalized);
  await writeRichClipboard(html, normalized);
}
