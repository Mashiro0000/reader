import { paragraphs, sentences, type Span } from "./text.ts";

/**
 * Splits text into request-sized pieces: one per paragraph, and long paragraphs split
 * at sentence ends (or, for a monster sentence, at a space) so no piece exceeds `max`.
 * Pieces cover every word, in order, and never overlap.
 */
export function chunks(text: string, max = 2500): Span[] {
  const out: Span[] = [];
  const push = (start: number, end: number) => {
    while (end - start > max) {
      const cut = text.lastIndexOf(" ", start + max);
      const at = cut > start ? cut : start + max;
      out.push({ start, end: at });
      start = at;
      while (text[start] === " ") start++;
    }
    if (end > start) out.push({ start, end });
  };
  for (const p of paragraphs(text)) {
    if (p.end - p.start <= max) { push(p.start, p.end); continue; }
    let start = p.start, end = p.start;
    for (const s of sentences(text.slice(p.start, p.end))) {
      const sEnd = p.start + s.end;
      if (sEnd - start > max && end > start) { push(start, end); start = end; }
      end = sEnd;
    }
    push(start, p.end);
  }
  return out;
}

/**
 * Where to start playing piece `p` from offset `from`: the first sentence on its own (so the first sound
 * comes quickly), then the rest of the piece. Sentences shorter than `min` chars are kept with the next one.
 */
export function playFrom(text: string, p: Span, from: number, min = 20, max = 160): Span[] {
  const m = /[.!?\n]/.exec(text.slice(from + min, Math.min(p.end, from + max)));
  const cut = m ? from + min + m.index + 1 : p.end;
  return cut < p.end - min ? [{ start: from, end: cut }, { start: cut, end: p.end }] : [{ start: from, end: p.end }];
}
