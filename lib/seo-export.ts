import type { SEOOptimizedResult } from "@/types";
import { downloadTextFile } from "@/lib/utils";

function markdownToHtml(md: string): string {
  return md
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>");
}

export function buildSeoHtmlExport(seo: SEOOptimizedResult): string {
  const body = markdownToHtml(seo.article);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(seo.seoTitle)}</title>
  <meta name="description" content="${escapeHtml(seo.metaDescription)}" />
  <script type="application/ld+json">${seo.articleSchemaJsonLd}</script>
  <script type="application/ld+json">${seo.faqSchemaJsonLd}</script>
</head>
<body>
  <article>
    <p>${body}</p>
  </article>
</body>
</html>`;
}

export function buildSeoChecklist(seo: SEOOptimizedResult): string {
  return `SEO CHECKLIST (Yoast / RankMath)
================================
SEO Title (${seo.seoTitle.length} chars): ${seo.seoTitle}
Meta Description (${seo.metaDescription.length} chars): ${seo.metaDescription}
URL Slug: ${seo.urlSlug}
Primary Keyword: ${seo.primaryKeyword}
Keyword Density: ${seo.keywordDensity}% (${seo.keywordDensityFlag})

Focus Keyphrase: ${seo.primaryKeyword}
`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function downloadSeoHtml(seo: SEOOptimizedResult) {
  downloadTextFile(buildSeoHtmlExport(seo), `${seo.urlSlug || "article"}.html`);
}

export function downloadSeoMarkdown(seo: SEOOptimizedResult) {
  const md = `# ${seo.seoTitle}

> Meta: ${seo.metaDescription}

${seo.article}`;
  downloadTextFile(md, `${seo.urlSlug || "article"}.md`);
}

export function downloadSeoChecklist(seo: SEOOptimizedResult) {
  downloadTextFile(buildSeoChecklist(seo), `${seo.urlSlug || "article"}-seo-checklist.txt`);
}
