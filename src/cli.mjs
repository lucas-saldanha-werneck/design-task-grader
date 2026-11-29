#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { grade, parseJsonl, report } from "./grade.mjs";

const file = process.argv[2];
if (!file) {
  console.error("usage: node src/cli.mjs <answers.jsonl>");
  process.exit(2);
}
const results = parseJsonl(readFileSync(file, "utf8")).map(grade);
process.stdout.write(report(results));
process.exit(results.every((r) => r.pass) ? 0 : 1);
