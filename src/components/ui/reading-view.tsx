"use client";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { paragraphs, findSpan, type Paragraph } from "@/lib/text";
import { Button } from "./button";

type Props = {
  text: string;
  /** Character offset being spoken, or -1 when nothing is playing. */
  offset: number;
  onSeek: (offset: number) => void;
};

/**
 * The text with the current paragraph and word highlighted (as the original does).
 * Paragraphs are memoised so a word change re-renders at most two of them, not the whole chapter.
 */
export function ReadingView({ text, offset, onSeek }: Props) {
  const paras = useMemo(() => paragraphs(text), [text]);
  const root = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);

  // Follow the current word unless the reader scrolled away on purpose.
  useEffect(() => {
    if (away || offset < 0) return;
    root.current?.querySelector('[data-current="true"]')?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [offset, away]);

  return (
    <div ref={root} onWheel={() => setAway(true)} onTouchMove={() => setAway(true)}
      className="mx-auto max-w-reading font-serif text-read text-ink">
      {paras.map((p) => {
        const here = offset >= p.start && offset < p.end;
        return <Para key={p.start} text={text} p={p} active={here ? findSpan(p.words, offset) : -2} onSeek={onSeek} />;
      })}
      {away && offset >= 0 && (
        <div className="sticky bottom-4 flex justify-center">
          <Button variant="secondary" size="sm" className="shadow-pop" onClick={() => setAway(false)}>Back to current</Button>
        </div>
      )}
    </div>
  );
}

/** active: index of the current word, -1 = this paragraph but between words, -2 = not this paragraph. */
const Para = memo(function Para({ text, p, active, onSeek }: {
  text: string; p: Paragraph; active: number; onSeek: (o: number) => void;
}) {
  const current = active > -2;
  return (
    <p data-current={current && active === -1 ? true : undefined}
      className={`group relative -mx-3 mb-4 rounded-md px-3 py-1 transition-colors duration-[var(--motion-fast)] ${current ? "bg-highlight-soft" : ""}`}>
      {/* one keyboard stop per paragraph, not per word */}
      <button type="button" onClick={() => onSeek(p.start)}
        className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:-left-2 focus-visible:-top-7 focus-visible:rounded-sm focus-visible:bg-ink focus-visible:px-2 focus-visible:text-xs focus-visible:text-bg">
        Play from here
      </button>
      {p.words.map((w, i) => {
        const gap = text.slice(w.end, p.words[i + 1]?.start ?? w.end);
        return (
          <span key={w.start}>
            <span
              data-current={i === active || undefined}
              onClick={() => onSeek(w.start)}
              className={`cursor-pointer rounded-sm ${i === active ? "bg-highlight" : "hover:bg-surface"}`}
            >
              {text.slice(w.start, w.end)}
            </span>
            {gap.includes("\n") ? <br /> : gap}
          </span>
        );
      })}
    </p>
  );
});
