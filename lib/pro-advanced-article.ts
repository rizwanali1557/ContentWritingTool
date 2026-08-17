import type { ProResearchResult } from "@/types/advanced-article";

export interface SerpProvider {
  fetchResearch(topic: string, options?: {
    language?: string;
    length?: string;
    type?: string;
    tone?: string;
    style?: string;
  }): Promise<ProResearchResult>;
}

class MockSerpProvider implements SerpProvider {
  async fetchResearch(
    topic: string,
    options?: {
      language?: string;
      length?: string;
      type?: string;
      tone?: string;
      style?: string;
    }
  ): Promise<ProResearchResult> {
    const normalizedTopic = topic.trim();
    const toneLabel = options?.tone && options.tone !== "Auto" ? options.tone : "professional";
    const lengthLabel = options?.length ?? "medium";
    const typeLabel = options?.type ?? "Informative";
    const styleLabel = options?.style ?? "Professional";
    const languageLabel = options?.language ?? "English (US)";
    return {
      topic: normalizedTopic,
      topResults: [
        {
          title: `${normalizedTopic} ${typeLabel.toLowerCase()} guide`,
          url: "https://example.com/guide",
          snippet: `A practical overview of ${normalizedTopic} with actionable points and examples.`,
        },
        {
          title: `${normalizedTopic} best practices`,
          url: "https://example.com/best-practices",
          snippet: `Common approaches and proven techniques related to ${normalizedTopic}.`,
        },
      ],
      peopleAlsoAsk: [
        `How does ${normalizedTopic} work in ${languageLabel}?`,
        `What are the common mistakes with ${normalizedTopic}?`,
        `What makes ${normalizedTopic} different for ${typeLabel.toLowerCase()} content?`,
      ],
      suggestedSubheadings: [
        `What to know before you start (${toneLabel})`,
        `Common mistakes to avoid`,
        `Practical examples for ${styleLabel.toLowerCase()} writing`,
        `${lengthLabel} length structure`,
      ],
      contentGaps: [
        `Missing a troubleshooting section for ${normalizedTopic}`,
        `Missing a comparison table tailored to ${typeLabel.toLowerCase()} content`,
        `Missing audience-specific guidance for ${languageLabel}`,
      ],
      citations: [
        { title: `${normalizedTopic} overview`, url: "https://example.com/overview" },
      ],
    };
  }
}

const provider = new MockSerpProvider();

export async function getProResearch(
  topic: string,
  options?: {
    language?: string;
    length?: string;
    type?: string;
    tone?: string;
    style?: string;
  }
): Promise<ProResearchResult> {
  return provider.fetchResearch(topic, options);
}
