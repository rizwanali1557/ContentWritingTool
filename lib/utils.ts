export function countWords(text: string): number {
  if (!text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

export function estimateReadingTime(wordCount: number): string {
  const minutes = Math.ceil(wordCount / 200);
  return `${minutes} min read`;
}

export function formatVolume(volume: number): string {
  if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(1)}M`;
  if (volume >= 1_000) return `${(volume / 1_000).toFixed(1)}K`;
  return volume.toString();
}

export function getDifficultyLabel(difficulty: number): {
  label: string;
  color: string;
} {
  if (difficulty < 30) return { label: "Easy", color: "bg-accent/20 text-accent" };
  if (difficulty < 50) return { label: "Medium", color: "bg-warning/20 text-warning" };
  if (difficulty < 70) return { label: "Hard", color: "bg-orange-500/20 text-orange-400" };
  return { label: "Very Hard", color: "bg-danger/20 text-danger" };
}

export function calculateKeywordDensity(
  content: string,
  keywords: string[]
): Record<string, number> {
  const words = content.toLowerCase().split(/\s+/).filter(Boolean);
  const total = words.length || 1;
  const densities: Record<string, number> = {};

  for (const kw of keywords) {
    const kwWords = kw.toLowerCase().split(/\s+/);
    let count = 0;
    for (let i = 0; i <= words.length - kwWords.length; i++) {
      const slice = words.slice(i, i + kwWords.length).join(" ");
      if (slice === kwWords.join(" ")) count++;
    }
    densities[kw] = parseFloat(((count / total) * 100).toFixed(2));
  }

  return densities;
}

export function calculateSeoScore(densities: Record<string, number>): number {
  const values = Object.values(densities);
  if (!values.length) return 0;
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.max(0, Math.min(100, Math.round(100 - Math.abs(avg - 1.5) * 25)));
}

export function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
