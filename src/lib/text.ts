// Splits chapter text into paragraphs, words and sentences, keeping character offsets
// into the original string. Offsets are what audio alignment and progress use.

export type Span = { start: number; end: number };
export type Paragraph = Span & { words: Span[] };

export function paragraphs(text: string): Paragraph[] {
  const out: Paragraph[] = [];
  for (const m of text.matchAll(/[^\n]+(?:\n(?!\n)[^\n]+)*/g)) {
    const start = m.index!;
    const words = [...m[0].matchAll(/\S+/g)].map((w) => ({ start: start + w.index!, end: start + w.index! + w[0].length }));
    out.push({ start, end: start + m[0].length, words });
  }
  return out;
}

export function sentences(text: string): Span[] {
  return [...text.matchAll(/[^.!?\n]+(?:[.!?]+["”’)\]]*)?/g)]
    .filter((m) => m[0].trim())
    .map((m) => ({ start: m.index!, end: m.index! + m[0].length }));
}

/** Index of the span containing offset, or -1. Spans must be sorted and non-overlapping. */
export function findSpan(spans: Span[], offset: number): number {
  let lo = 0, hi = spans.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (offset < spans[mid].start) hi = mid - 1;
    else if (offset >= spans[mid].end) lo = mid + 1;
    else return mid;
  }
  return -1;
}
