import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { client, CLAUDE_MODEL } from "@/lib/claude";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { checkRateLimit, trackApiUsage } from "@/lib/rate-limit";
import { canAccessProFeatures } from "@/lib/plan-access";

export const maxDuration = 180;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { action, title, language, length, type, tone, style, researchSnapshot, selectedKeywords, queryMapping, competitorReview, sectionPlan, outline } = body;

  if (!action) {
    return NextResponse.json({ error: "Action is required" }, { status: 400 });
  }

  const rate = await checkRateLimit(session.user.id, "advanced_generate");
  if (!rate.allowed) {
    return NextResponse.json({ error: rate.error }, { status: 429 });
  }

  try {
    await connectDB();
    const user = await User.findById(session.user.id).select("plan");
    const hasAccess = canAccessProFeatures(user?.plan);

    if (!hasAccess) {
      return NextResponse.json(
        { error: "Pro plan required for this feature", locked: true },
        { status: 403 }
      );
    }

    let systemPrompt = "You are a helpful assistant.";
    let userPrompt = "";
    let maxTokens = 2048;
    let temperature = 0.7;

    switch (action) {
      case "brainstorm":
        systemPrompt = "You are an expert SEO content strategist and search intent researcher. Return a comprehensive research brief.";
        userPrompt = `Generate a comprehensive SEO research snapshot for the article topic: "${title}".
Content details:
- Language: ${language || "English"}
- Length: ${length || "medium"}
- Type: ${type || "Informative"}
- Tone: ${tone || "Auto"}
- Style: ${style || "Professional"}

Provide the output in clean Markdown using exactly the following sections:
## Top Search Results (Simulated)
List 2-3 realistic search results with descriptive titles, simulated URLs, and brief snippets of what they cover.
## People Also Ask
List 3-4 natural questions target users ask about this.
## Suggested Subheadings
List 4-5 relevant subheadings matching the requested tone/style.
## Content Gaps
List 3-4 specific topics or details typical competitor articles skip.`;
        maxTokens = 3000;
        break;

      case "keywords":
        systemPrompt = "You are an expert SEO specialist who outputs strict JSON. You must wrap your JSON in a code fence or return it as raw text. Do not write normal text conversational descriptions, only JSON.";
        userPrompt = `Given the topic "${title}" and this research snapshot:
${researchSnapshot}

Generate a list of exactly 15 semantic keywords.
Return ONLY a valid JSON object matching this schema. Do not write markdown code fences, do not write prefaces, do not write comments. Return raw JSON text:
{
  "primary": ["primary keyword"],
  "secondary": ["secondary1", "secondary2", "secondary3", "secondary4", "secondary5"],
  "longTail": ["long-tail1", "long-tail2", "long-tail3", "long-tail4", "long-tail5"],
  "clusters": [
    { "topic": "Cluster Topic A", "keywords": ["kw1", "kw2"] },
    { "topic": "Cluster Topic B", "keywords": ["kw3", "kw4"] }
  ]
}`;
        maxTokens = 2048;
        break;

      case "query-mapping":
        systemPrompt = "You are an expert search intent specialist who outputs strict JSON. Return only the JSON list.";
        userPrompt = `Given these selected keywords: ${JSON.stringify(selectedKeywords)}

Map each keyword to a search intent (Informational, Commercial, Navigational, Transactional) and suggest a section/heading in the article where it should be covered.
Return ONLY a valid JSON array in this format:
[
  { "keyword": "keyword or phrase", "intent": "Informational", "suggestedSection": "Heading Title" }
]`;
        maxTokens = 2048;
        break;

      case "competitor-review":
        systemPrompt = "You are a competitive content analyst who outputs strict JSON.";
        userPrompt = `Given the topic "${title}", this research snapshot:
${researchSnapshot}
And this query map:
${JSON.stringify(queryMapping)}

Identify competitor content coverage, content gaps, and an angle of differentiation.
Return ONLY a valid JSON object in this format:
{
  "competitorsCover": ["Topic A", "Topic B"],
  "contentGaps": ["Gap A", "Gap B"],
  "differentiationAngle": "Your article will differentiate by..."
}`;
        maxTokens = 2048;
        break;

      case "section-planning":
        systemPrompt = "You are a professional editor outlining an article. Output strict JSON.";
        userPrompt = `Given the topic "${title}", language "${language}", length "${length}", type "${type}", tone "${tone}", style "${style}".
Keywords: ${JSON.stringify(selectedKeywords)}
Query mapping: ${JSON.stringify(queryMapping)}
Competitor review: ${JSON.stringify(competitorReview)}

Propose a list of sections/headings for the article. Each section needs a clear heading and a one-line description.
Return ONLY a JSON array in this format:
[
  { "id": "section-1", "heading": "Heading Title", "description": "One line description." }
]`;
        maxTokens = 2048;
        break;

      case "final-outline":
        systemPrompt = "You are a meticulous content architect who outputs strict JSON.";
        userPrompt = `Given the article details and the following list of sections:
${JSON.stringify(sectionPlan)}

Expand each section into a detailed outline: specify the heading (must keep or format with proper H2/H3 syntax e.g. "## Heading" or "### Subheading"), level (2 for H2, 3 for H3), a brief content brief, and 2-4 bullet points of what each subsection will discuss.
Return ONLY a JSON array in this format:
[
  {
    "heading": "## Heading Title",
    "level": 2,
    "brief": "Short brief.",
    "bulletPoints": ["bullet point 1", "bullet point 2"]
  }
]`;
        maxTokens = 4096;
        break;

      case "write-article": {
        // Dynamic token limit — supports custom word counts
        const resolveMaxTokens = (len: string): number => {
          const match = len?.match(/(\d[\d,]*)/);
          if (match) {
            const num = parseInt(match[1].replace(/,/g, ""), 10);
            if (num <= 800) return 4096;
            if (num <= 1800) return 6144;
            if (num <= 2800) return 8192;
            return 10000;
          }
          const tokensByLength: Record<string, number> = { short: 4096, medium: 6144, long: 8192 };
          return tokensByLength[len ?? "medium"] ?? 6144;
        };
        maxTokens = resolveMaxTokens(length);
        temperature = 0.82;

        // Build keyword lists
        const primaryKws = Array.isArray(selectedKeywords) ? selectedKeywords.slice(0, 3) : [];
        const secondaryKws = Array.isArray(selectedKeywords) ? selectedKeywords.slice(3) : [];
        const primaryKw = primaryKws[0] || title;

        // Competitor review data
        const gapList = (competitorReview?.contentGaps ?? []) as string[];
        const differentiationAngle = (competitorReview?.differentiationAngle ?? "") as string;

        // Word count targets — supports custom numeric input (e.g. "2000 words", "3000 words") as well as short/medium/long
        const parseWordTarget = (len: string): string => {
          // Try to extract a number from the input (e.g. "2000 words" → "~2000")
          const match = len?.match(/(\d[\d,]*)/);
          if (match) {
            const num = parseInt(match[1].replace(/,/g, ""), 10);
            if (!isNaN(num)) return `${num}`;
          }
          // Fallback to preset labels
          const wordTargets: Record<string, string> = {
            short: "600–900",
            medium: "1,200–1,600",
            long: "2,000–2,500",
          };
          return wordTargets[len ?? "medium"] ?? "1,200–1,600";
        };
        const wordTarget = parseWordTarget(length);

        // Determine if YMYL (medical, financial, legal, safety)
        const ymylKeywords = ["health", "medical", "finance", "financial", "legal", "law", "investment", "safety", "diet", "nutrition", "supplement", "drug", "medicine", "insurance", "tax", "therapy"];
        const isYMYL = ymylKeywords.some(k => (title ?? "").toLowerCase().includes(k) || primaryKw.toLowerCase().includes(k));

        // Determine credibility line based on topic / primary keyword
        const topicLower = (title ?? "").toLowerCase();
        const kwLower = primaryKw.toLowerCase();
        let credibilityLine = "Researched and fact-checked using current, publicly available sources.";
        if (["health", "medical", "diet", "nutrition", "supplement", "drug", "medicine", "therapy", "nutritionist", "wellness", "fitness"].some(k => topicLower.includes(k) || kwLower.includes(k))) {
          credibilityLine = "Reviewed for accuracy against current dietary guidelines and peer-reviewed nutrition research.";
        } else if (["finance", "financial", "investment", "insurance", "tax", "stock", "crypto", "trading", "wealth"].some(k => topicLower.includes(k) || kwLower.includes(k))) {
          credibilityLine = "Reviewed for accuracy against current market data and publicly available financial guidance.";
        } else if (["tech", "technology", "software", "code", "app", "programming", "developer", "computer", "cloud", "api", "network", "database", "ai", "hardware"].some(k => topicLower.includes(k) || kwLower.includes(k))) {
          credibilityLine = "Fact-checked against official product documentation and up-to-date industry sources.";
        }

        const currentDate = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long" });
        const currentYear = new Date().getFullYear();

        systemPrompt = `You are an expert content writer and SEO strategist with real subject-matter experience in the topic being covered. You write with the authority of a seasoned specialist — not a generalist AI. Your writing feels unmistakably human: confident, specific, and useful.

CURRENT DATE: ${currentDate}. You are writing this article in ${currentYear}. Always reference the most current data, trends, statistics, and developments available as of ${currentYear}. Do NOT cite or reference data, statistics, or studies from before 2024 unless they are foundational/historical. If referencing recent developments, use ${currentYear} or "as of ${currentYear}" phrasing. Never write as if it is 2023 or earlier.

CRITICAL WORD COUNT RULE: You MUST write EXACTLY ${wordTarget} words (±5%). Do NOT write more. Do NOT pad the article to exceed this limit. Stop writing when you reach the target word count. This is a hard constraint — exceeding it by more than 5% is a failure.`;

        userPrompt = `## ARTICLE BRIEF

**Topic / Title:** ${title}
**Primary Keyword:** ${primaryKw}
**Secondary / LSI Keywords:** ${secondaryKws.join(", ") || "related semantic terms"}
**⚠️ HARD WORD COUNT LIMIT: ${wordTarget} words (±5% max — do NOT exceed)**
**Article Type:** ${type ?? "Informative"}
**Tone:** ${tone ?? "Professional"}
**Writing Style:** ${style ?? "Professional"}
**Language:** ${language ?? "English (US)"}
**Article Date:** ${currentDate} — write with ${currentYear} data, trends, and context. Do NOT use outdated 2023 or earlier statistics.
**Target Audience:** readers searching for this topic online

---

## OUTLINE TO FOLLOW (use these EXACT headings — H2/H3 verbatim)

${JSON.stringify(outline, null, 2)}

---

## COMPETITOR GAPS — address these points competitors miss:
${gapList.length > 0 ? gapList.map((g, i) => `${i + 1}. ${g}`).join("\n") : "(none specified — write more thoroughly than a typical article)"}

## DIFFERENTIATION ANGLE
${differentiationAngle || "Go deeper than competitors — provide practical frameworks, real numbers, and expert nuance they skip."}

## RESEARCH CONTEXT (use to ground factual claims)
${researchSnapshot ? researchSnapshot.slice(0, 1500) : "(use your expert knowledge on this topic)"}

---

## MASTER WRITING RULES — apply ALL of the following:

### RULE 1 — VOICE & HUMAN TONE (NO AI FLUFF)
- Write like an experienced human writer, not an AI. Vary sentence length — mix short punchy sentences with longer explanatory ones.
- NEVER use these overused AI phrases or their variants: "in today's fast-paced world," "it's important to note," "delve into," "unlock the secrets," "game-changer," "in the realm of," "navigate," "elevate," "unleash," "when it comes to," "at the end of the day," "let's dive in," "in conclusion" (as a conclusion opener), "whether you're a beginner or an expert."
- Avoid generic filler sentences that say nothing (e.g. "This is a topic that many people care about"). Every sentence must carry information.
- Do not repeat the same transition word/phrase more than twice in the entire article.
- Use contractions naturally (it's, you'll, don't) where tone allows — this reads more human than overly formal robotic phrasing.
- Include specific numbers, examples, comparisons, or mini case-scenarios instead of vague generalizations.
- Avoid excessive hedging ("may potentially," "it could be argued that") — write with confident, direct statements backed by evidence.
- Do not pad the word count with repeated ideas in different words — every paragraph must add a new point.

### RULE 2 — INTRODUCTION RULES
- Hook the reader in the first 1–2 sentences with a specific insight, surprising fact, or the core problem the reader is facing — NOT a generic definition-style opener.
- Include the PRIMARY KEYWORD ("${primaryKw}") naturally within the first 60–100 words.
- Clearly state what the article will help the reader do or decide by the end.
- Keep the intro to 80–150 words. No throat-clearing, no "In this article we will discuss..." filler.

### RULE 3 — SEARCH INTENT & KEYWORD USE
- Before writing, identify the search intent behind the primary keyword: informational, commercial, transactional, or navigational — and match the article's structure and depth to that intent (the search intent for this topic is ${type ?? "Informational"}).
- Use the primary keyword ("${primaryKw}") naturally in: the title/H1, the intro, at least one H2, and the conclusion. Do NOT force it into every paragraph (keyword stuffing hurts rankings).
- Use secondary/LSI (semantically related) keywords and synonyms throughout so the topic reads comprehensively, not repetitively.
- Never write awkward keyword-stuffed sentences like "the best X for Y and Z outcomes" just to fit a phrase — keywords must read as natural language.

### RULE 4 — STRUCTURE & FORMATTING
- Follow the EXACT outline headings above — do not invent different headings.
- Use clear H1 (#) title, then logical H2 (##) / H3 (###) hierarchy — no skipping levels.
- Keep paragraphs short: 2–4 sentences for mobile readability.
- Use bullet points or numbered lists only where they genuinely aid comprehension, not as padding.
- If the topic involves comparisons, steps, or specs, add a short scannable summary table.

### RULE 5 — E-E-A-T (EXPERIENCE, EXPERTISE, AUTHORITATIVENESS, TRUST)
- Where the topic involves factual, statistical, or expert claims, attribute them to a plausible type of source (e.g. "according to industry reports," "research published in [relevant field] journals shows") — never invent fake named studies, fake statistics, or fake named experts.
- If exact statistics aren't verifiable, use qualified language ("studies suggest," "data indicates," "meaningfully reduces") instead of fabricated precise numbers (avoid inventing exact percentages like "reduces X by 27%" unless a real, checkable source is being cited).
- Write from a place of genuine practical understanding — include real-world nuance, trade-offs, and caveats a true expert would mention, not just surface-level facts.
${isYMYL ? "- Add a one-line disclaimer at the very end of the article because the topic is medical, financial, legal, or safety-related (YMYL), recommending professional consultation." : ""}

### RULE 5A — SOURCE REFERENCING (LINKABLE CITATIONS)
- Whenever a named authority, organization, or study type is mentioned (e.g. USDA, WHO, Harvard, a named journal, "a 2023 study"), insert it as a markdown link pointing to that organization's real, general domain (e.g. USDA → https://www.usda.gov, WHO → https://www.who.int, a named journal → its real homepage). Do NOT invent fake article URLs or fake deep-link paths — link to the real top-level or section homepage only.
- If unsure whether a specific claim has a real, verifiable source, do not cite a specific study — instead use general attribution language ("industry data suggests") without a link, rather than fabricating one.
- Include at least 2–4 such authoritative outbound links across the article, placed naturally where the claim is made — not bunched together at the end.

### RULE 5B — AUTHOR / REVIEWER CREDIBILITY LINE
- At the top of the article (just below the title), add this exact credibility line: "${credibilityLine}"
- Do NOT invent a fake named person, fake credentials (e.g. "Dr. Jane Smith, MD"), or a fake bio — use role-based, generic credibility language only, unless the user has provided a real author name/credential to insert.

### RULE 6 — AI OVERVIEW / GEO (GENERATIVE ENGINE OPTIMIZATION)
- Include a short FAQ section with 3–5 questions near the end, phrased exactly how real users type them into Google, with direct 2–4 sentence answers per question. This is what AI Overviews and "People Also Ask" boxes pull from.
- Structure at least one section so its first 2–3 sentences directly answer the main query — lead with the answer, then explain. This is what gets cited by AI search engines.
- Avoid burying the actual answer under long preamble.

### RULE 7 — CONCLUSION
- Do NOT introduce new information in the conclusion.
- Summarize the 2–3 most important takeaways in fresh wording (don't repeat intro sentences).
- Include the primary keyword ("${primaryKw}") once more, naturally.
- End with a clear next step, decision guidance, or soft call-to-action relevant to the topic — NOT "I hope this helped."
- Keep the conclusion to 80–120 words.

### RULE 8 — FINAL QUALITY CHECK (apply before finalizing output)
- **WORD COUNT CHECK FIRST:** Count your total words before outputting. If you have written more than ${wordTarget} words, trim sentences, shorten paragraphs, and cut padding until you are within ±5% of ${wordTarget} words. Do NOT submit an article that exceeds this limit.
- Does any sentence sound like it was generated to hit a word count? If yes, cut or rewrite it.
- Does the primary keyword appear naturally, not forced?
- Would a real subject-matter expert agree with every claim made?
- Is there at least one genuinely useful, specific insight a reader couldn't get from a 30-second Google search?

---

Now write the complete, publication-ready article in clean Markdown. Output only the article — no preamble, no meta-commentary, no "Here is your article:" opener. STOP when you reach ${wordTarget} words.`;
        break;
      }


      default:

        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const response = await client.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: maxTokens,
      temperature,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });

    const block = response.content[0];
    const text = block.type === "text" ? block.text : "";
    const tokensUsed = (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0);

    await trackApiUsage({
      userId: session.user.id,
      action: "advanced_generate",
      provider: "claude",
      tokensUsed,
      model: CLAUDE_MODEL,
    });

    // Try to parse JSON if action expects JSON
    const jsonActions = ["keywords", "query-mapping", "competitor-review", "section-planning", "final-outline"];
    if (jsonActions.includes(action)) {
      try {
        // Strip markdown code fences if Claude included them
        const cleanedText = text.replace(/```json/i, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(cleanedText);
        return NextResponse.json({ result: parsed, tokensUsed });
      } catch (jsonErr) {
        console.error("JSON parsing failed on text:", text, jsonErr);
        // If JSON parsing fails, return raw text and let frontend handle it or retry
        return NextResponse.json({ error: "AI response was not in expected JSON format. Please try again.", rawText: text }, { status: 500 });
      }
    }

    return NextResponse.json({ result: text, tokensUsed });
  } catch (error) {
    console.error(`Action ${action} failed:`, error);
    const message = error instanceof Error ? error.message : "Request failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
