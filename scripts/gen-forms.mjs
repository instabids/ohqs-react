import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const formsJson = readFileSync(path.join(root, "data", "forms.json"), "utf8");
const parsed = JSON.parse(formsJson);
if (!Array.isArray(parsed) || parsed.length !== 47) {
  throw new Error(`Expected 47 OHQS forms in data/forms.json, found ${Array.isArray(parsed) ? parsed.length : "non-array"}`);
}

const out = `// Auto-generated from data/forms.json by scripts/gen-forms.mjs — do not edit by hand.
import type { OhqsForm } from "./ohqs.js";

export const OHQS_FORMS: readonly OhqsForm[] = ${JSON.stringify(parsed)} as unknown as readonly OhqsForm[];
`;

writeFileSync(path.join(root, "src", "forms-data.ts"), out, "utf8");
console.log(`Generated src/forms-data.ts (${parsed.length} OHQS v1 forms)`);
