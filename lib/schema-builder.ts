import type { SEOFaqItem } from "@/types";
import type { NicheClassification, SuggestedSchemaType } from "@/types/niche";

function extractHowToSteps(article: string): { name: string; text: string }[] {
  const lines = article.split("\n");
  const steps: { name: string; text: string }[] = [];
  let current: { name: string; lines: string[] } | null = null;

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)/);
    const h3 = line.match(/^###\s+(.+)/);
    if (h2 || h3) {
      if (current?.name) {
        steps.push({
          name: current.name,
          text: current.lines.join(" ").trim().slice(0, 500),
        });
      }
      current = { name: (h2?.[1] || h3?.[1] || "").trim(), lines: [] };
    } else if (current && line.trim() && !line.startsWith("#")) {
      current.lines.push(line.trim());
    }
  }
  if (current?.name) {
    steps.push({
      name: current.name,
      text: current.lines.join(" ").trim().slice(0, 500),
    });
  }

  return steps.slice(0, 12);
}

export function buildNicheSchemaJsonLd(params: {
  schemaType: SuggestedSchemaType;
  seoTitle: string;
  metaDescription: string;
  urlSlug: string;
  article: string;
  faq: SEOFaqItem[];
}): string | undefined {
  const baseUrl = `https://example.com/${params.urlSlug}`;

  switch (params.schemaType) {
    case "HowTo": {
      const steps = extractHowToSteps(params.article);
      if (steps.length < 2) return undefined;
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: params.seoTitle,
        description: params.metaDescription,
        step: steps.map((s, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: s.name,
          text: s.text || s.name,
        })),
      });
    }
    case "Recipe":
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Recipe",
        name: params.seoTitle,
        description: params.metaDescription,
        url: baseUrl,
      });
    case "Product":
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Product",
        name: params.seoTitle,
        description: params.metaDescription,
        url: baseUrl,
      });
    case "Review":
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Review",
        name: params.seoTitle,
        reviewBody: params.metaDescription,
        itemReviewed: { "@type": "Thing", name: params.seoTitle },
      });
    case "Course":
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Course",
        name: params.seoTitle,
        description: params.metaDescription,
        provider: { "@type": "Organization", name: "ContentAI" },
      });
    case "FAQPage":
      if (!params.faq.length) return undefined;
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: params.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      });
    default:
      return undefined;
  }
}

export function applyNicheSchemas(
  result: {
    seoTitle: string;
    metaDescription: string;
    urlSlug: string;
    article: string;
    faq: SEOFaqItem[];
    articleSchemaJsonLd: string;
    faqSchemaJsonLd: string;
    nicheSchemaJsonLd?: string;
  },
  classification?: NicheClassification
) {
  if (!classification) return result;

  const nicheSchema = buildNicheSchemaJsonLd({
    schemaType: classification.suggestedSchema,
    seoTitle: result.seoTitle,
    metaDescription: result.metaDescription,
    urlSlug: result.urlSlug,
    article: result.article,
    faq: result.faq,
  });

  if (nicheSchema && classification.suggestedSchema !== "Article") {
    result.nicheSchemaJsonLd = nicheSchema;
  }

  return result;
}
