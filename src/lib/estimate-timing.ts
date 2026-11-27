// Kokoro returns audio without word timings, so the start time of each character is estimated:
// time is shared out by character, with extra weight after punctuation where the voice pauses.
// Generated a sentence or two at a time, the estimate stays close to the real words.

const LEAD = 0.08; // seconds of quiet before the first word
const TAIL = 0.15; // and after the last
const PAUSE: Record<string, number> = { ",": 3, ";": 4, ":": 4, ".": 6, "!": 6, "?": 6, "\n": 4 };

export function estimateStarts(text: string, duration: number): number[] {
  const weights = [...text].map((c) => 1 + (PAUSE[c] ?? 0));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const span = Math.max(0, duration - LEAD - TAIL);
  const starts: number[] = [];
  let acc = 0;
  for (const w of weights) {
    starts.push(LEAD + (acc / total) * span);
    acc += w;
  }
  return starts;
}
