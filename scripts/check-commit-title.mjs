import { readFileSync } from "node:fs";

const title = readFileSync(process.argv[2], "utf8").trimStart().split(/\r?\n/, 1)[0];
const conventionalTitle = /^(feat|fix|docs|chore|refactor|style): \S/.test(title);
const generatedTitle = /^(Merge |Revert "|(?:fixup|squash|amend)! )\S/.test(title);

if (!conventionalTitle && !generatedTitle) {
  console.error("Use feat, fix, docs, chore, refactor, or style followed by a short description.");
  console.error("Example: docs: explain quest order");
  process.exitCode = 1;
}
