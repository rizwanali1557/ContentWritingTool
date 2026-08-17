import { generateContent } from "./claude";
import { PRESERVE_MARKDOWN_FORMAT, normalizeMarkdown } from "./content-format";
import { UNIVERSAL_ARTICLE_RULES } from "./universal-content-rules";
import { countWords } from "./utils";

const AI_PHRASES = `BANNED AI phrases (never use): Furthermore, Moreover, In conclusion, It is important to note, Additionally, delve, landscape, tapestry, navigate, comprehensive, crucial, pivotal, testament, underscores, highlights, multifaceted, realm, harness, leverage, "In today's world", "At the end of the day", "plays a vital role", "serves as a", "it's worth noting"`;

const HUMAN_STYLE = `- Completely restructure every sentence — not synonym swaps
- Mix very short sentences with longer uneven ones (high burstiness)
- Use contractions where natural: don't, it's, won't, we've
- Avoid formulaic lists, parallel structure, and polished transitions
- Vary paragraph length — some tight, some sprawling
- Keep language conversational and easy to skim; target roughly grade 7-9 reading
  level
- Avoid heavy or academic words; use everyday alternatives like "basically",
  "complete", "really", "hurt/damage", "supports"
- Use proper H2/H3 headings and real bullet points when helpful
- Keep paragraphs short (2-4 lines max)
- Add at least one short relatable example or mini-scenario per major section
- Use rhetorical questions and direct reader address ("you") for engagement
- Avoid keyword-stuffed phrasing; preserve SEO meaning while keeping flow natural
- Do NOT use fake "humanizer" filler phrases: honestly, look, you know, the thing is, right?, "And yeah"
- Do NOT use words detectors flag: delve, landscape, tapestry, navigate, comprehensive, crucial, pivotal, furthermore, moreover
- Keep every fact accurate — change structure and wording only`;

function pass1Prompt(text: string, tone?: string): string {
  return `You are a skilled human blogger. Rewrite the text below so NO AI detector (Copyleaks, GPTZero, Originality) flags it.

${UNIVERSAL_ARTICLE_RULES}

${PRESERVE_MARKDOWN_FORMAT}

${HUMAN_STYLE}
${AI_PHRASES}

Tone: ${tone || "informal, conversational — like a journalist writing for a general audience"}

TEXT TO REWRITE:
${text}

Output ONLY the rewritten article. No intro, no "Here is":`;
}

function pass2Prompt(text: string, tone?: string): string {
  return `This article might still read too polished or AI-like. Rewrite it AGAIN to sound MORE human — messier rhythm, more personality, less formal.

${UNIVERSAL_ARTICLE_RULES}

${PRESERVE_MARKDOWN_FORMAT}

${HUMAN_STYLE}

Tone: ${tone || "casual blog post"}

TEXT:
${text}

Final human version (output only the article):`;
}

/** Split long articles by ## sections for Claude token limits */
function splitBySections(text: string): string[] {
  const words = countWords(text);
  if (words <= 1800) return [text];

  const parts = text.split(/(?=^##\s)/m).filter(Boolean);
  if (parts.length <= 1) return [text];

  const chunks: string[] = [];
  let current = "";

  for (const part of parts) {
    const next = current ? `${current}\n\n${part}` : part;
    if (countWords(next) <= 1800) {
      current = next;
    } else {
      if (current) chunks.push(current.trim());
      current = part;
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}

async function claudeHumanizeChunk(
  text: string,
  tone?: string,
  label = "chunk"
): Promise<string> {
  console.log(`[ClaudeHumanize] ${label}: pass 1 — deep rewrite`);
  const pass1 = normalizeMarkdown(
    await generateContent(pass1Prompt(text, tone), 8192)
  );

  console.log(`[ClaudeHumanize] ${label}: pass 2 — burstiness polish`);
  const pass2 = normalizeMarkdown(
    await generateContent(pass2Prompt(pass1, tone), 8192)
  );

  return pass2;
}

/**
 * Aggressive 2-pass Claude humanize — primary defense against Copyleaks.
 * Always run AFTER WriteHuman (or standalone if no API key).
 */
export async function claudeDeepHumanize(
  text: string,
  tone?: string
): Promise<string> {
  const sections = splitBySections(text.trim());

  console.log(
    `[ClaudeHumanize] starting (${sections.length} section(s), ${countWords(text)} words)`
  );

  if (sections.length === 1) {
    const result = await claudeHumanizeChunk(text, tone, "full");
    console.log("[ClaudeHumanize] complete");
    return result;
  }

  const results: string[] = [];
  for (let i = 0; i < sections.length; i++) {
    results.push(
      await claudeHumanizeChunk(sections[i], tone, `section-${i + 1}/${sections.length}`)
    );
  }

  console.log("[ClaudeHumanize] complete (all sections)");
  return results.join("\n\n");
}
