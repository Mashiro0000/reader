// Self-check: node --experimental-strip-types src/lib/estimate-timing.test.ts
import assert from "node:assert/strict";
import { estimateStarts } from "./estimate-timing.ts";

const text = "Hello there. How are you?";
const s = estimateStarts(text, 3);
assert.equal(s.length, text.length);
for (let i = 1; i < s.length; i++) assert.ok(s[i] > s[i - 1], "times must increase");
assert.ok(s[0] > 0 && s[0] < 0.2, "starts just after the lead-in");
assert.ok(s[s.length - 1] < 3, "ends before the clip does");
// the pause after "." pushes the next sentence later than a plain letter would
const gapAfterDot = s[text.indexOf("How")] - s[text.indexOf(".")];
const gapPlain = s[2] - s[1];
assert.ok(gapAfterDot > gapPlain * 3, "pause after a full stop");
assert.deepEqual(estimateStarts("", 2), []);
console.log("estimate-timing.ts ok");
