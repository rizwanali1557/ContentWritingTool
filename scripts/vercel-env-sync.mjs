import { readFileSync } from "fs";
import { spawnSync } from "child_process";
import { join } from "path";

const PRODUCTION_URL =
  "https://content-writing-dashboard-rlycwy98d-rizwanali1557s-projects.vercel.app";

const envPath = join(process.cwd(), ".env");
const raw = readFileSync(envPath, "utf8");
const vars = {};

for (const line of raw.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx < 1) continue;
  const name = trimmed.slice(0, idx).trim();
  const value = trimmed.slice(idx + 1).trim();
  if (name) vars[name] = value;
}

vars.NEXTAUTH_URL = PRODUCTION_URL;

function addEnv(name, value, target) {
  const result = spawnSync(
    process.platform === "win32" ? "vercel.cmd" : "vercel",
    ["env", "add", name, target, "--force", "--sensitive"],
    { input: value, encoding: "utf8", shell: true, stdio: ["pipe", "pipe", "pipe"] }
  );
  if (result.status !== 0) {
    const err =
      [result.stderr, result.stdout].filter(Boolean).join("\n").trim() ||
      `exit ${result.status}`;
    throw new Error(`${name} (${target}): ${err}`);
  }
  console.log(`OK ${name} (${target})`);
}

for (const [name, value] of Object.entries(vars)) {
  for (const target of ["production", "preview"]) {
    addEnv(name, value, target);
  }
}

console.log("All environment variables synced.");
