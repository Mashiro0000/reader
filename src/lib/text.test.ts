// Self-check: node --experimental-strip-types src/lib/text.test.ts
import assert from "node:assert/strict";
import { paragraphs, sentences, findSpan } from "./text.ts";

const t = "Hello there. How are you?\nStill here.\n\nNew para! End";
const ps = paragraphs(t);
assert.equal(ps.length, 2);
assert.equal(t.slice(ps[0].start, ps[0].end), "Hello there. How are you?\nStill here.");
assert.equal(t.slice(ps[1].words[0].start, ps[1].words[0].end), "New");
assert.deepEqual(ps[0].words.map((w) => t.slice(w.start, w.end)), ["Hello", "there.", "How", "are", "you?", "Still", "here."]);

const ss = sentences(t);
assert.deepEqual(ss.map((s) => t.slice(s.start, s.end).trim()), ["Hello there.", "How are you?", "Still here.", "New para!", "End"]);

const words = ps.flatMap((p) => p.words);
assert.equal(findSpan(words, t.indexOf("are")), 3);
assert.equal(findSpan(words, t.indexOf("are") + 2), 3);
assert.equal(findSpan(words, 5), -1); // the space after "Hello"
assert.equal(findSpan(words, 999), -1);
assert.equal(findSpan(ss, t.indexOf("you")), 1);
console.log("text.ts ok");
