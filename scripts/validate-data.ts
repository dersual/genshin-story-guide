import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateDataset } from "../src/lib/validateData";

const root = resolve(import.meta.dirname, "..");
const metadata: unknown = JSON.parse(readFileSync(resolve(root, "src/data/metadata.json"), "utf8"));
const entries: unknown = JSON.parse(
  readFileSync(resolve(root, "src/data/story-entries.json"), "utf8"),
);
const overrides: unknown = JSON.parse(readFileSync(resolve(root, "data/overrides.json"), "utf8"));

const result = validateDataset(metadata, entries, overrides);
if (!result.valid) {
  console.error(`Dataset validation FAILED (${result.errors.length} errors):`);
  for (const err of result.errors.slice(0, 50)) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

const count = Array.isArray(entries) ? entries.length : 0;
console.log(`Dataset validation PASSED (${count} Story Entries).`);
