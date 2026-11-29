// Property tests for the RUO compliance gate (workers/src/lib/compliance.ts), which
// decides whether a draft may move toward publishing. Two copies exist (workers and
// apps/mission-control); they must never disagree.
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { runComplianceGate } from "../src/lib/compliance.ts";
import { runComplianceGate as runComplianceGateMc } from "../../apps/mission-control/src/lib/atlas/compliance.ts";

const HARD_FAIL_WORDS = [
  "take", "inject", "dose", "dosage", "mg", "mcg", "cycle", "stack", "protocol", "use this", "for you",
  "treat", "cure", "heal", "therapy", "medical", "doctor", "patient", "disease", "inflammation", "pain",
  "sleep", "anxiety", "depression", "fat loss", "weight loss", "muscle growth",
  "anti-aging", "wrinkle", "skin", "hair growth", "glow", "beauty", "cosmetic",
  "results", "transformation", "testimonial", "lost 10", "gained 5",
  "targeting", "retarget", "lookalike", "facebook ads", "meta ads", "paid ads", "ad set",
];
const SAFE_WORDS = ["purity", "tested", "lot", "shipping", "storage", "research", "vial", "batch", "lab", "99%", "HPLC"];
const word = fc.constantFrom(...SAFE_WORDS);
const filler = fc.array(word, { maxLength: 12 }).map((w) => w.join(" "));
const randomCase = (s: string, mask: number) =>
  [...s].map((c, i) => ((mask >> (i % 30)) & 1 ? c.toUpperCase() : c.toLowerCase())).join("");
const anyText = fc.oneof(
  fc.string({ maxLength: 200 }),
  fc.array(fc.constantFrom(...SAFE_WORDS, ...HARD_FAIL_WORDS, "RUO", "COA", "Janoshik", "https://janoshik.com/tests/123", "not for human", "\n"), { maxLength: 20 }).map((w) => w.join(" ")),
);
const property = fc.oneof(fc.constantFrom("store", "huh", "paco", "other"), fc.string({ maxLength: 8 }));

test("store: a hard-fail word anywhere (any case) => failed, even with RUO framing", () => {
  fc.assert(
    fc.property(fc.constantFrom(...HARD_FAIL_WORDS), filler, filler, fc.integer(), (bad, pre, post, mask) => {
      const text = `Research use only (RUO). ${pre} ${randomCase(bad, mask)} ${post} purity tested.`;
      assert.equal(runComplianceGate("store", text).status, "failed", text);
    }),
    { numRuns: 5000, seed: 31 },
  );
});

test("store: passed => RUO framing present, no hard-fail word, COA refs backed by a Janoshik link or 'pendiente'", () => {
  fc.assert(
    fc.property(anyText, (text) => {
      if (runComplianceGate("store", text).status !== "passed") return;
      assert.match(text, /\b(RUO|research use only|not for human)\b/i);
      for (const bad of HARD_FAIL_WORDS) assert.ok(!new RegExp(`\\b${bad}\\b`, "i").test(text), bad);
      if (/\b(COA|certificate of analysis|Janoshik)\b/i.test(text)) {
        assert.ok(/https?:\/\/(?:www\.)?janoshik\.com\/\S+/i.test(text) || /\bpendiente\b/i.test(text), text);
      }
    }),
    { numRuns: 10000, seed: 32 },
  );
});

test("store: text without RUO / research-use framing never passes", () => {
  fc.assert(
    fc.property(filler, (text) => {
      fc.pre(!/\b(RUO|research use only|not for human)\b/i.test(text));
      assert.equal(runComplianceGate("store", text).status, "failed");
    }),
    { numRuns: 3000, seed: 33 },
  );
});

test("the workers and mission-control copies of the gate return identical results", () => {
  fc.assert(
    fc.property(property, anyText, (p, text) => {
      assert.deepEqual(runComplianceGate(p, text), runComplianceGateMc(p, text));
    }),
    { numRuns: 10000, seed: 34 },
  );
});

// COUNTEREXAMPLE (2026-11-29): the gate keys on the exact string "store". Any other
// spelling ("Store", "store ", "STORE") skips the RUO gate and passes, even with dosing text.
// Documented, not changed: whether to normalize/deny unknown properties is Sam's call.
test("property name variants of 'store' still get the RUO gate", { todo: "gate is fail-open for unknown property names" }, () => {
  for (const p of ["Store", "store ", "STORE"]) {
    assert.equal(runComplianceGate(p, "inject 5 mg daily").status, "failed", JSON.stringify(p));
  }
});

// COUNTEREXAMPLE (2026-11-29): Sam's PACO copy rule bans "pending"/"pendiente" (use
// "Notify me" / "Avisarme"), but this gate PASSES store drafts that say "COA pendiente"
// and its pass/fail notes recommend "pendiente". Documented, not changed.
test("store drafts saying 'COA pendiente' do not pass (PACO copy rule)", { todo: "gate predates the no-pending rule; needs Sam's call" }, () => {
  assert.equal(runComplianceGate("store", "Research use only. Purity tested. COA pendiente.").status, "failed");
});
