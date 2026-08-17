/**
 * Manual test for niche topic classification.
 * Run: npm run test:niche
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

const SAMPLES = [
  {
    label: "Health (YMYL)",
    topic: "benefits and risks of intermittent fasting for weight loss",
    primaryKeyword: "intermittent fasting weight loss",
  },
  {
    label: "Tech / Software (freshness-sensitive)",
    topic: "best project management software for remote teams in 2026",
    primaryKeyword: "best project management software",
  },
  {
    label: "Lifestyle (general)",
    topic: "how to organize a small apartment on a budget",
    primaryKeyword: "organize small apartment",
  },
];

async function main() {
  await import("./setup-test-env");
  const { classifyTopic } = await import("../lib/nicheClassifier");
  const { NICHE_LABELS, INTENT_LABELS, SCHEMA_LABELS } = await import(
    "../lib/niche-labels"
  );

  console.log("=== Niche Classifier Test ===\n");
  console.log(".env path:", envPath);
  console.log(`Testing ${SAMPLES.length} sample topics...\n`);

  let passed = 0;

  for (const sample of SAMPLES) {
    console.log(`--- ${sample.label} ---`);
    console.log(`Topic: ${sample.topic}`);

    const start = Date.now();
    const { classification, tokensUsed } = await classifyTopic({
      topic: sample.topic,
      primaryKeyword: sample.primaryKeyword,
    });
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);

    console.log(`Niche:              ${NICHE_LABELS[classification.niche]} (${classification.niche})`);
    console.log(`YMYL:               ${classification.isYMYL}`);
    console.log(`Freshness-sensitive: ${classification.freshnessSensitive}`);
    console.log(`Search intent:      ${INTENT_LABELS[classification.searchIntent]}`);
    console.log(`Suggested schema:   ${SCHEMA_LABELS[classification.suggestedSchema]}`);
    console.log(`Reasoning:          ${classification.reasoning}`);
    console.log(`Tokens: ${tokensUsed} | Time: ${elapsed}s\n`);

    if (classification.niche && classification.searchIntent && classification.suggestedSchema) {
      passed++;
    }
  }

  console.log(`=== Results: ${passed}/${SAMPLES.length} classifications returned valid fields ===`);
  if (passed < SAMPLES.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
