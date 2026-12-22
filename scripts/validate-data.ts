import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateDataset } from "../src/lib/validateData";

const root = resolve(import.meta.dirname, "..");
const entries: unknown = JSON.parse(
  readFileSync(resolve(root, "src/data/story-entries.json"), "utf8"),
);
const overrides: unknown = JSON.parse(readFileSync(resolve(root, "data/overrides.json"), "utf8"));

const result = validateDataset(entries, overrides);
if (!result.valid) {
  console.error(`Dataset validation FAILED (${result.errors.length} errors):`);
  for (const err of result.errors.slice(0, 50)) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log("Timeline validation passed.");
