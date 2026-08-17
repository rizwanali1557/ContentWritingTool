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

async function runTestAction(actionName: string, payload: any) {
  const { client, CLAUDE_MODEL } = await import("../lib/claude");
  
  let systemPrompt = "You are a helpful assistant.";
  let userPrompt = "";
  let maxTokens = 2048;

  switch (actionName) {
    case "brainstorm":
      systemPrompt = "You are an expert SEO content strategist and search intent researcher. Return a comprehensive research brief.";
      userPrompt = `Generate a comprehensive SEO research snapshot for the article topic: "${payload.title}".
Content details:
- Language: English (US)
- Length: medium
- Type: Informative
- Tone: Professional
- Style: Technical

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
      userPrompt = `Given the topic "${payload.title}" and this research snapshot:
${payload.researchSnapshot}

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
      break;

    case "query-mapping":
      systemPrompt = "You are an expert search intent specialist who outputs strict JSON. Return only the JSON list.";
      userPrompt = `Given these selected keywords: ${JSON.stringify(payload.selectedKeywords)}

Map each keyword to a search intent (Informational, Commercial, Navigational, Transactional) and suggest a section/heading in the article where it should be covered.
Return ONLY a valid JSON array in this format:
[
  { "keyword": "keyword or phrase", "intent": "Informational", "suggestedSection": "Heading Title" }
]`;
      break;

    case "competitor-review":
      systemPrompt = "You are a competitive content analyst who outputs strict JSON.";
      userPrompt = `Given the topic "${payload.title}", this research snapshot:
${payload.researchSnapshot}
And this query map:
${JSON.stringify(payload.queryMapping)}

Identify competitor content coverage, content gaps, and an angle of differentiation.
Return ONLY a valid JSON object in this format:
{
  "competitorsCover": ["Topic A", "Topic B"],
  "contentGaps": ["Gap A", "Gap B"],
  "differentiationAngle": "Your article will differentiate by..."
}`;
      break;

    case "section-planning":
      systemPrompt = "You are a professional editor outlining an article. Output strict JSON.";
      userPrompt = `Given the topic "${payload.title}", language "English (US)", length "medium", type "Informative", tone "Professional", style "Technical".
Keywords: ${JSON.stringify(payload.selectedKeywords)}
Query mapping: ${JSON.stringify(payload.queryMapping)}
Competitor review: ${JSON.stringify(payload.competitorReview)}

Propose exactly 3 key sections/headings for the article. Each section needs a clear heading and a one-line description.
Return ONLY a JSON array in this format:
[
  { "id": "section-1", "heading": "Heading Title", "description": "One line description." }
]`;
      break;

    case "final-outline":
      systemPrompt = "You are a meticulous content architect who outputs strict JSON.";
      userPrompt = `Given the article details and the following list of sections:
${JSON.stringify(payload.sectionPlan)}

Expand each section into a detailed outline: specify the heading (must keep or format with proper H2/H3 syntax e.g. "## Heading" or "### Subheading"), level (2 for H2, 3 for H3), a brief content brief, and 2-4 bullet points of what each subsection will discuss. Keep the brief and bullet points concise.
Return ONLY a JSON array in this format:
[
  {
    "heading": "## Heading Title",
    "level": 2,
    "brief": "Short brief.",
    "bulletPoints": ["bullet point 1", "bullet point 2"]
  }
]`;
      maxTokens = 4000;
      break;

    case "write-article":
      systemPrompt = "You are a world-class professional writer. Write a comprehensive, SEO-optimized, highly engaging article based on the outline.";
      userPrompt = `Write the full article now based on the detailed outline.
Article Details:
- Title: ${payload.title}
- Language: English (US)
- Length: short
- Type: Informative
- Tone: Professional
- Style: Technical

Keywords to naturally include: ${JSON.stringify(payload.selectedKeywords)}
Outline:
${JSON.stringify(payload.outline)}

Write a short draft (about 400 words) in Markdown format for testing. Use H1 (#), H2 (##) and H3 (###) headers. Make sure it is highly engaging, flows naturally, incorporates all key concepts.`;
      maxTokens = 3000;
      break;

    case "suggest-internal-links":
      systemPrompt = "You are an SEO link-building assistant. Output strict JSON.";
      userPrompt = `Given this article draft:
${payload.articleDraft}

And this list of internal URLs to insert:
${payload.internalLinkInput}

Suggest 3-5 internal links where these URLs can be naturally inserted.
Identify:
1. The exact anchor text to use.
2. The URL.
3. The 0-based paragraph index in the article draft (paragraphs are separated by blank lines).
4. The reason why this insertion fits the context.

Return ONLY a JSON array in this format:
[
  { "anchorText": "matched phrase in text", "url": "http://example.com", "paragraphIndex": 2, "reason": "Reason for suggestion" }
]`;
      break;

    case "repurpose":
      systemPrompt = "You are an expert social media manager and copywriter.";
      userPrompt = `Repurpose this article draft into an engaging professional LinkedIn post. Include a strong hook, key takeaways, and hashtags. Keep the tone professional yet approachable.
Article Draft:
${payload.articleDraft}`;
      break;

    case "fact-check":
      systemPrompt = "You are a professional fact-checker. Output strict JSON.";
      userPrompt = `Given this article draft:
${payload.articleDraft}

And the research snapshot:
${payload.researchSnapshot}

Scan the draft for any claims, statistics, or metrics. Check if they are supported by the research data, or if they are unsupported assertions/generalizations.
Flag any claims that seem unsupported or need verification. Give the sentence and the reason.
Return ONLY a JSON array in this format:
[
  { "sentence": "flagged sentence containing claim", "reason": "No evidence found for this statistic in research brief." }
]`;
      break;

    default:
      throw new Error(`Unknown action: ${actionName}`);
  }

  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: maxTokens,
    temperature: 0.7,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const block = response.content[0];
  const text = block.type === "text" ? block.text : "";
  const cleanedText = text.replace(/```json/i, "").replace(/```/g, "").trim();
  return cleanedText;
}

async function main() {
  await import("./setup-test-env");
  console.log("=== End-to-end AI Validation Test ===");

  const title = "Impact of AI Coding Assistants";

  // Step 1: Brainstorm
  console.log("\n[Step 1] Running Brainstorm Brief...");
  const brainstormResult = await runTestAction("brainstorm", { title });
  console.log("Brainstorm Output (Snapshot):");
  console.log(brainstormResult.slice(0, 300) + "...\n");

  // Step 2: Keywords
  console.log("[Step 2] Running Keywords generation...");
  const keywordsResultRaw = await runTestAction("keywords", { title, researchSnapshot: brainstormResult });
  console.log("Keywords Output:");
  console.log(keywordsResultRaw);
  const keywordsResult = JSON.parse(keywordsResultRaw);
  const selectedKeywords = [...keywordsResult.primary, ...keywordsResult.secondary.slice(0, 2)];
  console.log("Selected Keywords:", selectedKeywords);

  // Step 3: Query Mapping
  console.log("\n[Step 3] Running Query Mapping...");
  const queryMappingRaw = await runTestAction("query-mapping", { selectedKeywords });
  console.log("Query Mapping Output:");
  console.log(queryMappingRaw);
  const queryMapping = JSON.parse(queryMappingRaw);

  // Step 4: Competitor Review
  console.log("\n[Step 4] Running Competitor Review...");
  const competitorReviewRaw = await runTestAction("competitor-review", { title, researchSnapshot: brainstormResult, queryMapping });
  console.log("Competitor Review Output:");
  console.log(competitorReviewRaw);
  const competitorReview = JSON.parse(competitorReviewRaw);

  // Step 5: Section Planning
  console.log("\n[Step 5] Running Section Planning...");
  const sectionPlanRaw = await runTestAction("section-planning", { title, selectedKeywords, queryMapping, competitorReview });
  console.log("Section Plan Output:");
  console.log(sectionPlanRaw);
  const sectionPlan = JSON.parse(sectionPlanRaw);

  // Step 6: Final Outline
  console.log("\n[Step 6] Running Final Outline...");
  const outlineRaw = await runTestAction("final-outline", { sectionPlan });
  console.log("Outline Output:");
  console.log(outlineRaw);
  const outline = JSON.parse(outlineRaw);

  // Step 7: Write Article
  console.log("\n[Step 7] Running Article Drafting...");
  const articleDraft = await runTestAction("write-article", { title, selectedKeywords, outline });
  console.log("Article Draft Output:");
  console.log(articleDraft.slice(0, 300) + "...\n");

  // Step 8: SEO Extras - Internal Linking suggestions
  console.log("[Step 8] Running Internal Linking suggestions...");
  const internalLinkInput = "/blog/software-productivity, Developer Productivity\n/services/custom-software, Custom Apps";
  const internalLinkRaw = await runTestAction("suggest-internal-links", { articleDraft, internalLinkInput });
  console.log("Internal Linking Output:");
  console.log(internalLinkRaw);

  // Step 9: Multi-Format Output - Repurpose
  console.log("\n[Step 9] Running Repurpose for LinkedIn...");
  const repurposedLinkedIn = await runTestAction("repurpose", { articleDraft });
  console.log("LinkedIn Output:");
  console.log(repurposedLinkedIn.slice(0, 200) + "...\n");

  // Step 10: Quality Check - Fact Check
  console.log("[Step 10] Running Fact-Checking scan...");
  const factCheckRaw = await runTestAction("fact-check", { articleDraft, researchSnapshot: brainstormResult });
  console.log("Fact-Check Output:");
  console.log(factCheckRaw);

  console.log("\n=========================================");
  console.log("=== End-to-end Validation SUCCESSFUL! ===");
  console.log("=========================================");
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
