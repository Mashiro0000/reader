// Self-check: node --experimental-strip-types src/lib/chunks.test.ts
import assert from "node:assert/strict";
import { chunks, playFrom } from "./chunks.ts";

const sentence = "This is one sentence of about forty chars. ";
const long = sentence.repeat(100).trim(); // ~4,300 chars, one paragraph
const text = `Short intro.\n\n${long}\n\n${"x".repeat(60)} ${"word ".repeat(40).trim()}`;

for (const max of [100, 2500]) {
  const cs = chunks(text, max);
  for (const c of cs) {
    assert.ok(c.end - c.start <= max, `chunk over ${max}`);
    assert.ok(text.slice(c.start, c.end).trim().length > 0, "empty chunk");
  }
  for (let i = 1; i < cs.length; i++) assert.ok(cs[i].start >= cs[i - 1].end, "overlap or out of order");
  // every word is inside some chunk
  for (const m of text.matchAll(/\S+/g)) {
    assert.ok(cs.some((c) => m.index! >= c.start && m.index! + m[0].length <= c.end), `word lost at ${m.index}`);
  }
}
assert.equal(chunks("Short intro.\n\nSecond.").length, 2, "one chunk per paragraph");
// long paragraph splits on sentence ends
const cs = chunks(long, 2500);
assert.ok(cs.length === 2 && long.slice(cs[0].start, cs[0].end).endsWith("."), "split at a sentence end");
// playing starts with the first sentence on its own, and covers the rest of the piece
const para = "Hi. This is the first real sentence. Then a second one follows here and it is long.";
const all = { start: 0, end: para.length };
assert.deepEqual(playFrom(para, all, 0).map((s) => para.slice(s.start, s.end)), ["Hi. This is the first real sentence.", " Then a second one follows here and it is long."]);
assert.deepEqual(playFrom(para, all, 41), [{ start: 41, end: para.length }], "short tail is not split");
assert.deepEqual(playFrom("No sentence end here at all", { start: 0, end: 27 }, 0), [{ start: 0, end: 27 }]);
console.log("chunks.ts ok");
