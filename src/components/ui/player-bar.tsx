"use client";
import * as Slider from "@radix-ui/react-slider";
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Button } from "./button";

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];

function clock(s: number) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
}
function spoken(s: number) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return m ? `${m} minute${m === 1 ? "" : "s"} ${r} seconds` : `${r} seconds`;
}

export function Scrubber({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  return (
    <Slider.Root value={[value]} max={max || 1} step={1} onValueChange={([v]) => onChange(v)}
      className="relative flex h-5 w-full touch-none items-center select-none">
      <Slider.Track className="relative h-1 grow rounded-pill bg-surface">
        <Slider.Range className="absolute h-full rounded-pill bg-accent" />
      </Slider.Track>
      <Slider.Thumb aria-label="Position" aria-valuetext={`${spoken(value)} of ${spoken(max)}`}
        className="block size-3.5 rounded-pill bg-accent transition-transform duration-[var(--motion-fast)] hover:scale-125" />
    </Slider.Root>
  );
}

export function SpeedControl({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <label className="inline-flex items-center gap-1 text-sm font-semibold">
      <span className="sr-only">Speed</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="h-8 rounded-md bg-transparent px-2 hover:bg-surface">
        {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
      </select>
    </label>
  );
}

type Props = {
  playing: boolean;
  buffering?: boolean;
  disabled?: boolean;
  time: number;
  duration: number;
  speed: number;
  onToggle: () => void;
  onSeek: (t: number) => void;
  onSpeed: (s: number) => void;
  /** Extra controls at the right end, e.g. the voice chip. */
  extra?: ReactNode;
};

export function PlayerBar({ playing, buffering, disabled, time, duration, speed, onToggle, onSeek, onSpeed, extra }: Props) {
  // Space toggles, arrows skip, unless typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (disabled || el.closest("input, textarea, select, [contenteditable], [role=slider], button")) return;
      if (e.code === "Space") { e.preventDefault(); onToggle(); }
      if (e.code === "ArrowLeft") onSeek(Math.max(0, time - 15));
      if (e.code === "ArrowRight") onSeek(Math.min(duration, time + 15));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [disabled, time, duration, onToggle, onSeek]);

  return (
    // Phones: progress on top, buttons below. md and up: one row (md:contents flattens the button row).
    <section aria-label="Player"
      className="flex flex-col gap-1 border-t border-border bg-surface-raised px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-pop md:h-player md:flex-row md:items-center md:gap-3 md:py-0">
      <div className="flex items-center gap-2 md:order-2 md:flex-1">
        <span className="w-10 text-right text-xs tabular-nums text-muted">{clock(time)}</span>
        <Scrubber value={time} max={duration} onChange={onSeek} />
        <span className="w-10 text-xs tabular-nums text-muted">{clock(duration)}</span>
      </div>
      <div className="flex items-center justify-between md:contents">
        <div className="flex items-center gap-2 md:order-1">
          <Button variant="ghost" icon aria-label="Back 15 seconds" disabled={disabled} onClick={() => onSeek(Math.max(0, time - 15))}>
            <RotateCcw className="size-5" />
          </Button>
          <Button icon size="lg" className="rounded-pill" aria-label={playing ? "Pause" : "Play"} aria-pressed={playing}
            loading={buffering} disabled={disabled} onClick={onToggle}>
            {!buffering && (playing ? <Pause className="size-5" /> : <Play className="size-5" />)}
          </Button>
          <Button variant="ghost" icon aria-label="Forward 15 seconds" disabled={disabled} onClick={() => onSeek(Math.min(duration, time + 15))}>
            <RotateCw className="size-5" />
          </Button>
        </div>
        <div className="flex min-w-0 items-center gap-2 md:order-3">
          <SpeedControl value={speed} onChange={onSpeed} />
          {extra}
        </div>
      </div>
    </section>
  );
}
