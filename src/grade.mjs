import { tasks } from "./tasks.mjs";

// Grade one candidate answer: { task, id, answer: {...}, claimed: number? }
// Failure tags:
//   unknown_task, missing_field, bad_number   (input problems)
//   constraint:<id>                           (a design rule was broken)
//   claim_mismatch                            (the answer's own claimed value
//                                              differs from the recomputed one by > 2%)
export function grade(entry) {
  const task = tasks[entry.task];
  if (!task) return { id: entry.id, pass: false, tags: ["unknown_task"], model: null };
  const tags = [];
  for (const f of task.fields) {
    if (!(f in (entry.answer ?? {}))) tags.push(`missing_field:${f}`);
    else if (!Number.isFinite(entry.answer[f]) || entry.answer[f] <= 0) tags.push(`bad_number:${f}`);
  }
  if (tags.length) return { id: entry.id, task: entry.task, pass: false, tags, model: null };

  const model = task.model(entry.answer);
  for (const c of task.constraints) {
    if (!c.check(entry.answer, model)) tags.push(`constraint:${c.id}`);
  }
  if (entry.claimed !== undefined) {
    const real = model[task.claim];
    if (Math.abs(entry.claimed - real) / real > 0.02) tags.push("claim_mismatch");
  }
  return { id: entry.id, task: entry.task, pass: tags.length === 0, tags, model };
}

export function parseJsonl(text) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => {
    try { return JSON.parse(l); }
    catch { return { id: `line-${i + 1}`, task: "__invalid_json__" }; }
  });
}

export function summarize(results) {
  const counts = {};
  for (const r of results) for (const t of r.tags) counts[t] = (counts[t] ?? 0) + 1;
  const passed = results.filter((r) => r.pass).length;
  return { total: results.length, passed, failed: results.length - passed, counts };
}

export function report(results) {
  const s = summarize(results);
  const lines = [`# Grading report`, ``, `${s.passed}/${s.total} answers passed.`, ``,
    `| id | task | result | tags |`, `|---|---|---|---|`];
  for (const r of results) {
    lines.push(`| ${r.id} | ${r.task ?? "-"} | ${r.pass ? "PASS" : "FAIL"} | ${r.tags.join(", ") || "-"} |`);
  }
  const tagRows = Object.entries(s.counts).sort((a, b) => b[1] - a[1]);
  if (tagRows.length) {
    lines.push(``, `## Failure tags`, ``);
    for (const [t, n] of tagRows) lines.push(`- ${t}: ${n}`);
  }
  return lines.join("\n") + "\n";
}
