export const UNIVERSAL_ARTICLE_RULES = `
UNIVERSAL ARTICLE GENERATION RULES:

1. HEADING HIERARCHY
   - Use one H1 title, H2 for main sections, and H3 for sub-points.
   - Never promote sub-points to H2 if they logically belong under another H2.
   - Each major H2 section should open with 2-3 intro sentences before bullets or H3s.

2. META DESCRIPTION
   - Always output a meta description at the top wrapped in [META] and [/META].
   - It should be 150-160 characters, include the primary keyword naturally, and summarize the article's core value to the reader.

3. KEYWORD USAGE (PRIMARY KEYWORD)
   - Identify the primary keyword/topic for the article from the Keywords step.
   - Include it naturally in the title, the meta description, the intro within the first 100 words, at least once more in the body, and in the conclusion.
   - Use the primary keyword around 3-5 times overall; never force it into a sentence if it breaks flow.
   - If an exact phrase feels forced, use a close variant or synonym instead.
   - Do not keyword-stuff. Prioritize readability and natural phrasing.

4. AVOID WORD REPETITION
   - Track overused words and phrases such as "consistent," "genuinely," "essentially," "comprehensive," "dive into," "in today's world," and "at the end of the day".
   - If a word or phrase appears in the last 2-3 paragraphs, use a synonym or rephrase.
   - Avoid repeating the same sentence opener on 3+ consecutive paragraphs.

5. READABILITY & SIMPLE LANGUAGE
   - Use conversational plain English, even for technical topics.
   - Replace heavy words with everyday alternatives: "utilize" → "use", "facilitate" → "help", "endeavor" → "try".
   - Explain any necessary technical term immediately after using it.
   - Target roughly grade 7-9 reading level.

6. SENTENCE & PARAGRAPH RHYTHM
   - Mix short punchy sentences with longer explanatory ones.
   - Keep paragraphs short: 2-4 lines max.
   - Use rhetorical questions and direct reader address ("you") throughout.

7. USER INTENT + SEARCH ALIGNMENT
   - Infer likely search intent from the topic and satisfy that intent within the first 2-3 paragraphs.
   - Answer the core question clearly and early; do not bury it under long preamble.
   - Include supporting subtopics and People Also Ask-style questions naturally.

8. STRUCTURE & FORMATTING
   - Include a short Quick Summary near the top for skimmers.
   - Add a Key Takeaways section near the end in bullet form.
   - Use real bullet points, not em-dashes.
   - Use tables for comparing 2+ items, options, or approaches.
   - Add at least one short, relevant real-world example or mini-scenario in each major section.

9. TONE
   - Use a friendly-expert tone: confident, approachable, and helpful.
   - Avoid robotic or overly academic phrasing.
   - Qualify uncertain claims honestly when the topic is genuinely debated or unclear.

10. ENGAGEMENT / ANTI-BORING CHECK
   - If 3+ consecutive paragraphs are purely explanatory, revise one to include a question, example, or reader address.
   - Vary section openers and avoid repeating the same lead-in phrase for every major section.

PERSISTENCE RULES:
- Apply these rules globally to every generated or rewritten article, across all niches and topics.
- Preserve any existing [META] block and article structure when rewriting. Do not strip it out.
`;
