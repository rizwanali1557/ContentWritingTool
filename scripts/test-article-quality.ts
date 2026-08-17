/**
 * Sample article quality test with the improved write-article prompt.
 * Run: npx tsx scripts/test-article-quality.ts
 */
import { config } from "dotenv";
import { existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = resolve(rootDir, ".env");

if (!existsSync(envPath)) {
  console.error(`Missing .env at ${envPath}`);
  process.exit(1);
}

config({ path: envPath });

async function main() {
  await import("./setup-test-env");
  const { client, CLAUDE_MODEL } = await import("../lib/claude");

  const title = "Best Exercises to Gain Muscle at Home";
  const language = "English (US)";
  const length = "medium";
  const type = "Informative";
  const tone = "Professional";
  const style = "Professional";

  const selectedKeywords = ["home muscle building exercises", "build muscle at home", "home workout for muscle gain", "bodyweight exercises for muscle"];
  const primaryKws = selectedKeywords.slice(0, 3);
  const secondaryKws = selectedKeywords.slice(3);

  const outline = [
    {
      heading: "## Why Home Training Works for Building Muscle",
      level: 2,
      brief: "Dispel common myths about home workouts and explain the physiological principles that make muscle growth possible without gym equipment.",
      bulletPoints: [
        "Progressive overload is achievable at home through rep manipulation, tempo, and unilateral variations",
        "Muscle responds to mechanical tension and metabolic stress — both achievable with bodyweight",
        "Research comparing home vs. gym training outcomes for hypertrophy"
      ]
    },
    {
      heading: "## The 6 Best Exercises for Home Muscle Gain",
      level: 2,
      brief: "Cover the most effective exercises covering all major muscle groups.",
      bulletPoints: [
        "Push-up progressions (standard, archer, pseudo-planche)",
        "Pull-up / inverted row variations",
        "Pike push-ups and handstand push-ups for shoulders",
        "Bulgarian split squats and single-leg variations for legs",
        "Dips and tricep variations",
        "Core and posterior chain — glute bridges, hollow holds"
      ]
    },
    {
      heading: "## Programming Your Home Muscle-Building Routine",
      level: 2,
      brief: "Give a practical framework for weekly training structure and progression.",
      bulletPoints: [
        "Sample 3-day full-body split vs 4-day upper/lower",
        "How to track and apply progressive overload without weights",
        "Recovery, sleep, and protein targets for maximum gains"
      ]
    }
  ];

  const competitorReview = {
    competitorsCover: ["Generic exercise lists", "Basic beginner routines", "Gym-equipment alternatives"],
    contentGaps: [
      "No explanation of how to apply progressive overload at home",
      "Missing specific rep/set schemes and programming frameworks",
      "Lack of discussion on tempo and time-under-tension as a progression tool",
      "No guidance on nutrition targets to support home muscle growth"
    ],
    differentiationAngle: "This article will stand out by providing a structured, progressive programming framework — not just an exercise list — backed by the physiology of why bodyweight training genuinely builds muscle. Readers will leave with a concrete routine and a system for continuing to progress."
  };

  const wordTargets: Record<string, string> = { short: "600–900", medium: "1,200–1,600", long: "2,000–2,500" };
  const wordTarget = wordTargets[length];

  const systemPrompt = `You are a senior ${style} writer producing publication-ready content for a high-authority website. You write with expertise, clarity, and originality. Your writing feels human — not AI-generated.`;

  const userPrompt = `# Article Brief

**Title:** ${title}
**Language:** ${language}
**Target Length:** ${wordTarget} words
**Article Type:** ${type}
**Tone:** ${tone}
**Style:** ${style}

## Primary Keywords (weave naturally — 1-2 times per major section, never forced)
${primaryKws.join(", ")}

## Secondary Keywords (sprinkle organically where contextually relevant)
${secondaryKws.join(", ")}

## Final Outline (follow this section structure EXACTLY — use these headings verbatim)
${JSON.stringify(outline, null, 2)}

## Competitor Content Gaps to Address
Our article MUST address these gaps that competitors miss:
${competitorReview.contentGaps.map((g, i) => `${i + 1}. ${g}`).join("\n")}

## Differentiation Angle
${competitorReview.differentiationAngle}

---

# WRITING REQUIREMENTS — follow every rule below

1. **STRUCTURE**: Follow the outline section order exactly. Use the exact H2/H3 headings from the outline. Begin with a compelling introduction (hook the reader in the first sentence, state what the article covers) and end with a strong, specific conclusion — not a generic summary.

2. **QUALITY RULES**:
   - NEVER open with clichés like "In today's fast-paced world", "In an era of...", "It goes without saying", or "In conclusion, it is clear that".
   - Every section must include at least one concrete example, real comparison, specific number, or illustrative scenario — no vague generalities.
   - Vary sentence length deliberately: mix short, punchy sentences with longer analytical ones. Avoid flat, uniform rhythm.
   - Do NOT repeat the same sentence openers or transition words across paragraphs (e.g., avoid starting multiple paragraphs with "When it comes to...", "Additionally,", or "Furthermore,").
   - Write with a confident, direct, expert voice suited to the specified Tone. Avoid hedging phrases like "it could be argued that" or "one might say" unless the tone calls for it.

3. **KEYWORD USE**: Incorporate primary keywords naturally within the body — do not keyword-stuff. Secondary keywords may appear where they fit. Never force a keyword into an unnatural position.

4. **FORMAT**: Write in clean Markdown. Use # for the H1 title, ## for H2 sections, ### for H3 subsections. Use bullet lists or numbered lists only where they genuinely aid comprehension — not as padding.

5. **LENGTH**: Aim for the target word count range. Do not cut off mid-article. Write all sections from the outline.

Now write the complete, publication-ready article:`;

  console.log("=== Article Quality Test ===");
  console.log(`Topic: ${title}`);
  console.log(`Params: ${tone} tone | ${style} style | ${type} | ${length}\n`);
  console.log("Generating article...\n");

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 6144,
    temperature: 0.82,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const block = response.content[0];
  const article = block.type === "text" ? block.text : "";
  const wordCount = article.split(/\s+/).filter(Boolean).length;

  console.log("━".repeat(60));
  console.log(article);
  console.log("\n" + "━".repeat(60));
  console.log(`Word count: ~${wordCount}`);
  console.log(`Tokens used: ${response.usage.input_tokens} in / ${response.usage.output_tokens} out`);
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
