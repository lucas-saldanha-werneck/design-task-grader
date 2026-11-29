import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { grade, parseJsonl, summarize, report } from "../src/grade.mjs";
import { inSeries, E12, E6 } from "../src/tasks.mjs";

test("inSeries accepts E12 values in any decade", () => {
  assert.ok(inSeries(4700, E12));
  assert.ok(inSeries(0.0000047, E6));
  assert.ok(!inSeries(4800, E12));
  assert.ok(!inSeries(-1, E12));
});

test("rc: 1.5k with 100nF is E-series but cutoff is 1061 Hz -> fails cutoff only", () => {
  const r = grade({ id: "x", task: "rc-lowpass", answer: { R_ohm: 1500, C_farad: 1e-7 } });
  assert.deepEqual(r.tags, ["constraint:cutoff_in_band"]);
});

test("rc: 3.3k with 47nF gives about 1026 Hz and passes", () => {
  const r = grade({ id: "ok", task: "rc-lowpass", answer: { R_ohm: 3300, C_farad: 47e-9 }, claimed: 1026 });
  assert.equal(r.pass, true, JSON.stringify(r.tags));
});

test("claim_mismatch is flagged when the stated value is far from the recomputed one", () => {
  const r = grade({ id: "c", task: "rc-lowpass", answer: { R_ohm: 3300, C_farad: 47e-9 }, claimed: 800 });
  assert.ok(r.tags.includes("claim_mismatch"));
});

test("missing field and bad number are reported without crashing", () => {
  assert.deepEqual(grade({ id: "m", task: "rc-lowpass", answer: { R_ohm: 1500 } }).tags, ["missing_field:C_farad"]);
  assert.deepEqual(grade({ id: "b", task: "rc-lowpass", answer: { R_ohm: -1, C_farad: 1e-8 } }).tags, ["bad_number:R_ohm"]);
  assert.deepEqual(grade({ id: "u", task: "nope", answer: {} }).tags, ["unknown_task"]);
});

test("beam: matches the hand calculation", () => {
  // 20x30 mm: I = 0.02*0.03^3/12 = 4.5e-8; d = 200*0.125/(3*200e9*4.5e-8) = 9.259e-4
  const r = grade({ id: "b", task: "cantilever-beam", answer: { width_m: 0.02, height_m: 0.03 } });
  assert.ok(Math.abs(r.model.deflection_m - 9.259e-4) < 1e-6);
  assert.ok(Math.abs(r.model.stress_pa - 33.33e6) < 1e4);
  assert.equal(r.pass, true);
});

test("beam: a thin section fails deflection only", () => {
  // 20x20 mm: I = 1.333e-8, deflection = 3.125 mm, stress 93.75 MPa, mass 1.57 kg
  const r = grade({ id: "t", task: "cantilever-beam", answer: { width_m: 0.02, height_m: 0.02 } });
  assert.deepEqual(r.tags, ["constraint:deflection"]);
});

test("parseJsonl survives a broken line", () => {
  const rows = parseJsonl('{"id":"a","task":"rc-lowpass"}\nnot json\n');
  assert.equal(rows.length, 2);
  assert.equal(grade(rows[1]).tags[0], "unknown_task");
});

test("sample file: summary and report are consistent", () => {
  const results = parseJsonl(readFileSync(new URL("../data/sample-answers.jsonl", import.meta.url), "utf8")).map(grade);
  const s = summarize(results);
  assert.equal(s.total, 8);
  assert.equal(s.passed, 2);
  assert.equal(s.counts.claim_mismatch, 2);
  assert.match(report(results), /answers passed/);
});
