import type { SEOOptimizedResult } from "@/types";

export const METRIC_TOOLTIPS = {
  seoTitle:
    "The title Google shows in search results. Should be 50-60 characters and include your main keyword near the start.",
  metaDescription:
    "The short summary Google shows under your title in search results. Should be 150-160 characters and make people want to click.",
  urlSlug:
    "The web address for this article. Short, lowercase, and keyword-rich helps Google understand the page topic.",
  keywordDensity:
    "How often your main keyword appears compared to total word count. 1-2% is ideal — enough for Google to understand your topic without looking spammy.",
  faq: "Questions and answers that can appear directly in Google search results (called 'People Also Ask'), increasing visibility without needing a higher ranking.",
  internalLinks:
    "Suggested links to your other articles. These help Google understand your site structure and keep readers browsing longer.",
  imageAlt:
    "Descriptions for images so Google can index them in Image Search, and so visually impaired users can understand them via screen readers.",
} as const;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function getDensityStatus(density: number): {
  label: "Too Low" | "Good" | "Too High";
  className: string;
} {
  if (density < 0.5) {
    return { label: "Too Low", className: "bg-red-500/15 text-red-400 border-red-500/30" };
  }
  if (density <= 2) {
    return { label: "Good", className: "bg-accent/20 text-accent border-accent/30" };
  }
  return { label: "Too High", className: "bg-warning/20 text-warning border-warning/30" };
}

export function analyzeKeywordPlacement(
  article: string,
  title: string,
  keyword: string
) {
  if (!keyword.trim()) {
    return { count: 0, inTitle: false, inFirstPara: false, headingCount: 0 };
  }

  const kw = keyword.trim().toLowerCase();
  const pattern = new RegExp(escapeRegex(kw), "gi");
  const count = (article.match(pattern) || []).length;
  const inTitle = title.toLowerCase().includes(kw);

  const paragraphs = article.split(/\n\s*\n/).filter(Boolean);
  const firstPara = paragraphs.find((p) => !p.trim().startsWith("#")) ?? "";
  const inFirstPara = firstPara.toLowerCase().includes(kw);

  const headings = article.match(/^#{1,3}\s.+$/gm) || [];
  const headingCount = headings.filter((h) => h.toLowerCase().includes(kw)).length;

  return { count, inTitle, inFirstPara, headingCount };
}

export function getSeoHealthIssues(pkg: SEOOptimizedResult): string[] {
  const issues: string[] = [];
  const titleLen = pkg.seoTitle.length;

  if (titleLen < 50) {
    issues.push(`SEO title is too short (${titleLen} chars — aim for 50–60)`);
  } else if (titleLen > 60) {
    issues.push(
      `SEO title is ${titleLen - 60} characters over the ideal limit — may be truncated in Google`
    );
  }

  const metaLen = pkg.metaDescription.length;
  if (metaLen < 150) {
    issues.push(`Meta description is ${150 - metaLen} characters under the ideal limit`);
  } else if (metaLen > 160) {
    issues.push(
      `Meta description is ${metaLen - 160} characters over the ideal limit — may be truncated in Google`
    );
  }

  if (pkg.keywordDensity < 0.5) {
    issues.push("Keyword density is below 0.5%");
  } else if (pkg.keywordDensity > 2) {
    issues.push("Keyword density is above 2% — may look spammy");
  }

  if (pkg.faq.length < 4) {
    issues.push(`FAQ has only ${pkg.faq.length} questions (aim for 4–5)`);
  }

  if (!pkg.internalLinkSuggestions.length) {
    issues.push("No internal link suggestions generated");
  }

  if (!pkg.imageAltTextSuggestions.length) {
    issues.push("No image alt text suggestions generated");
  }

  if (!pkg.articleSchemaJsonLd || pkg.articleSchemaJsonLd.trim() === "{}") {
    issues.push("Article schema markup was not generated");
  }

  if (!pkg.faqSchemaJsonLd || pkg.faqSchemaJsonLd.trim() === "{}") {
    issues.push("FAQ schema markup was not generated");
  }

  return issues;
}

export function getCharCounterState(
  length: number,
  min: number,
  max: number
): { ok: boolean; message: string; className: string } {
  if (length >= min && length <= max) {
    return {
      ok: true,
      message: `${length}/${max} characters`,
      className: "text-accent",
    };
  }

  if (length > max) {
    return {
      ok: false,
      message: `${length}/${max} characters — Too long, will be truncated in Google search results`,
      className: "text-warning",
    };
  }

  return {
    ok: false,
    message: `${length}/${max} characters — Too short for best results`,
    className: "text-warning",
  };
}
