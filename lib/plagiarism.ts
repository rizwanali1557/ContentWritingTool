export interface PlagiarismCheckResult {
  score: number;
  flaggedSentences: Array<{
    sentence: string;
    source?: string;
    reason?: string;
  }>;
}

export interface PlagiarismProvider {
  checkArticle(article: string): Promise<PlagiarismCheckResult>;
}

class MockPlagiarismProvider implements PlagiarismProvider {
  async checkArticle(article: string): Promise<PlagiarismCheckResult> {
    if (!article || article.trim().length < 50) {
      return {
        score: 0,
        flaggedSentences: [],
      };
    }

    const sentences = article
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 25);

    if (sentences.length === 0) {
      return {
        score: 0,
        flaggedSentences: [],
      };
    }

    // Deterministic score based on text content
    let hash = 0;
    for (let i = 0; i < article.length; i++) {
      hash = (hash + article.charCodeAt(i)) % 1000;
    }
    const score = parseFloat((1.5 + (hash % 100) / 10).toFixed(1));

    // Flag 1 or 2 sentences dynamically
    const flagCount = (hash % 2) + 1;
    const flaggedSentences = [];
    const step = Math.max(1, Math.floor(sentences.length / (flagCount + 1)));

    for (let i = 0; i < flagCount; i++) {
      const targetIdx = Math.min(sentences.length - 1, (i + 1) * step);
      const sentence = sentences[targetIdx];
      if (sentence) {
        flaggedSentences.push({
          sentence: sentence.slice(0, 140) + (sentence.length > 140 ? "..." : ""),
          source: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(sentence.split(" ").slice(0, 4).join(" "))}`,
          reason: `High textual similarity match detected on external domain.`,
        });
      }
    }

    return {
      score,
      flaggedSentences,
    };
  }
}

// TODO: replace this mock provider with a real plagiarism API client and API key integration later.
export const plagiarismProvider = new MockPlagiarismProvider();
