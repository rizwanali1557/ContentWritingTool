/**
 * Manual test for citation verification.
 * Run: npm run test:citations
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

const SAMPLE_ARTICLE = `# How to Build Muscle at Home

## What the Research Actually Says

A 2019 study published in the Journal of Human Kinetics found that bodyweight training
produces comparable hypertrophy to gym-based resistance training when volume is matched.

Research shows that progressive overload remains the primary driver of muscle growth,
with studies reporting gains of 20–30% in strength over 8–12 week programs.

According to the American College of Sports Medicine, adults should perform resistance
training at least two days per week for muscular health.

> **The takeaway:** You do not need a gym to build muscle — consistency and progression
> matter more than equipment.

## Movement Progression Ladder

| Pattern | Beginner | Intermediate | Advanced |
|---------|----------|--------------|----------|
| Push | Knee push-up | Standard push-up | Decline push-up |
| Pull | Table row | Inverted row | Pull-up |
`;

async function main() {
  await import("./setup-test-env");
  const { articleNeedsCitationCheck } = await import("../lib/citation-config");
  const { verifyCitations } = await import("../lib/citationVerifier");

  console.log("=== Citation Verifier Test ===\n");
  console.log(".env path:", envPath);
  console.log("Pre-check needs verification:", articleNeedsCitationCheck(SAMPLE_ARTICLE));

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    console.error(
      "ANTHROPIC_API_KEY not loaded from .env — check that it is set in:",
      envPath
    );
    process.exit(1);
  }

  console.log("API key loaded:", apiKey.slice(0, 12) + "...\n");
  console.log("Calling verifyCitations (web_search enabled)...\n");

  const start = Date.now();
  const result = await verifyCitations(SAMPLE_ARTICLE);
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);

  console.log(`Completed in ${elapsed}s\n`);
  console.log("Skipped:", result.skipped, result.skipReason ?? "");
  console.log("Unavailable:", result.unavailable ?? false);
  if (result.warning) console.log("Warning:", result.warning);
  console.log("\n--- Verified citations ---");
  console.log(JSON.stringify(result.verifiedCitations, null, 2));
  console.log("\n--- Softened claims ---");
  console.log(JSON.stringify(result.softenedClaims, null, 2));
  console.log("\n--- Flagged for review ---");
  console.log(JSON.stringify(result.flaggedForReview, null, 2));
  console.log("\n--- Revised article excerpt (first 600 chars) ---");
  console.log(result.revisedArticle.slice(0, 600) + "...\n");

  const hasJournalClaim = SAMPLE_ARTICLE.includes("Journal of Human Kinetics");
  const stillHasFakeJournal = result.revisedArticle.includes("Journal of Human Kinetics");
  if (hasJournalClaim && stillHasFakeJournal) {
    console.log(
      "NOTE: Journal of Human Kinetics claim may still be present — check softenedClaims"
    );
  } else if (hasJournalClaim) {
    console.log("OK: Journal of Human Kinetics claim was revised or verified");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
