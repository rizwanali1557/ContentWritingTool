export function isPaidAccessEnforced(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = [
    env.ENFORCE_PAID_FEATURES,
    env.NEXT_PUBLIC_ENFORCE_PAID_FEATURES,
  ]
    .filter(Boolean)
    .join(" ")
    .trim()
    .toLowerCase();

  return raw === "true" || raw === "1" || raw === "yes";
}

export function isProPlan(plan?: string | null): boolean {
  const normalized = (plan ?? "free").toString().trim().toLowerCase();
  return ["pro", "business", "premium", "enterprise"].includes(normalized);
}

export function canAccessProFeatures(plan?: string | null, env: NodeJS.ProcessEnv = process.env): boolean {
  if (!isPaidAccessEnforced(env)) {
    return true;
  }

  return isProPlan(plan);
}
