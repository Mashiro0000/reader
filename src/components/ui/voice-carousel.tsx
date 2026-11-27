"use client";
import { Loader2, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

export type CarouselVoice = { id: string; name: string; description: string };

/**
 * Swipeable voice cards (scroll-snap) with dots. Tapping a card selects it and plays a sample.
 * Keyboard: it's a radiogroup, so ←/→ move between voices.
 */
export function VoiceCarousel({ voices, value, previewing, onChange }: {
  voices: CarouselVoice[]; value: string; previewing?: string; onChange: (id: string) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [centred, setCentred] = useState(Math.max(0, voices.findIndex((v) => v.id === value)));

  // Scroll the selected card to the middle when the picker opens or the choice changes.
  useEffect(() => {
    const i = voices.findIndex((v) => v.id === value);
    strip.current?.children[i]?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [value, voices]);

  // Which card is in the middle, for the dots.
  const onScroll = () => {
    const s = strip.current;
    if (!s) return;
    const mid = s.scrollLeft + s.clientWidth / 2;
    let best = 0, dist = Infinity;
    [...s.children].forEach((c, i) => {
      const el = c as HTMLElement;
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    setCentred(best);
  };

  const onKey = (e: KeyboardEvent) => {
    const i = voices.findIndex((v) => v.id === value);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = voices[(i + step + voices.length) % voices.length];
    onChange(next.id);
    (strip.current?.children[voices.indexOf(next)] as HTMLElement | undefined)?.focus();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div ref={strip} role="radiogroup" aria-label="Natural voices" onScroll={onScroll} onKeyDown={onKey}
        className="flex w-full snap-x snap-mandatory gap-3 overflow-x-auto px-[calc(50%-5rem)] py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {voices.map((v) => {
          const on = v.id === value;
          return (
            <button key={v.id} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
              aria-label={`${v.name}: ${v.description}`} onClick={() => onChange(v.id)}
              className={`relative flex size-40 shrink-0 snap-center flex-col items-center justify-center gap-1 rounded-[28px] border transition-all duration-[var(--motion-base)]
                ${on ? "scale-100 border-accent bg-gradient-to-b from-surface-raised to-surface shadow-pop" : "scale-90 border-border bg-surface opacity-70"}`}>
              <span className="text-xl font-semibold">{v.name}</span>
              <span className="px-3 text-center text-xs text-muted">{v.description}</span>
              {on && (
                <span aria-hidden className="absolute bottom-3 text-accent">
                  {previewing === v.id ? <Loader2 className="size-4 animate-spin" /> : <Volume2 className="size-4" />}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div aria-hidden className="flex gap-2">
        {voices.map((v, i) => (
          <span key={v.id} className={`size-1.5 rounded-pill ${i === centred ? "bg-ink" : "bg-border-input"}`} />
        ))}
      </div>
    </div>
  );
}

const SPEED_LABELS: [number, string][] = [
  [0.5, "Very slow"], [0.75, "Slow"], [1, "Normal"], [1.25, "Fast"], [1.5, "Faster"], [2, "Very fast"], [3, "3×"], [4, "4×"],
];

/** A settings-style row: label on the left, a native select on the right. */
export function SpeedRow({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const options = SPEED_LABELS.some(([s]) => s === value) ? SPEED_LABELS : [...SPEED_LABELS, [value, `${value}×`] as [number, string]];
  return (
    <label className="flex h-14 items-center justify-between rounded-2xl bg-surface px-4 text-base">
      Speed
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="cursor-pointer bg-transparent text-right text-muted">
        {options.map(([s, name]) => <option key={s} value={s}>{name}</option>)}
      </select>
    </label>
  );
}
