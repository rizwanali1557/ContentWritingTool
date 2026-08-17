/**
 * Allow tsx scripts to import server-only modules (nicheClassifier, citationVerifier, etc.)
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

try {
  const serverOnlyPath = require.resolve("server-only");
  require.cache[serverOnlyPath] = {
    id: serverOnlyPath,
    filename: serverOnlyPath,
    loaded: true,
    exports: {},
  } as unknown as NodeModule;
} catch {
  // server-only not installed — Next.js bundles it internally
}
