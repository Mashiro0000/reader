"use client";
// Plays generated speech piece by piece (ElevenLabs or the built-in Kokoro voices) and reports the
// character being spoken, from per-character start times that each voice engine supplies.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chunks, playFrom } from "./chunks";
import type { Span } from "./text";

// iPhones only let audio start straight from a tap. Playing this silent clip during the tap
// "unlocks" the audio element, so the real audio can start after the speech is generated.
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

/** Speech for one piece of text: the audio, and the start time (seconds) of each character of `text`. */
export type Synth = (voice: string, text: string, previousText: string, nextText: string) => Promise<{ blob: Blob; starts: number[] }>;

type Clip = { url: string; starts: number[] };
type Opts = { rate: number; onOffset: (o: number) => void; onDone: () => void };

/** Index of the last start time <= t (binary search), or 0. */
function charAt(starts: number[], t: number) {
  let lo = 0, hi = starts.length - 1, ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

/** `synth` must be a stable (module-level) function. */
export function useClipSpeaker(text: string, voice: string | undefined, synth: Synth, maxChunk: number) {
  const pieces = useMemo(() => chunks(text, maxChunk), [text, maxChunk]);
  // shortcut: audio is cached in memory while the document is open; reopening it generates it again
  // (for ElevenLabs that re-bills). Upgrade: keep clips in IndexedDB keyed by voice + text.
  const cache = useRef(new Map<string, Promise<Clip>>());
  const audio = useRef<HTMLAudioElement | null>(null);
  const gen = useRef(0);
  const raf = useRef(0);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const clip = useCallback(({ start, end }: Span): Promise<Clip> => {
    const id = `${voice}:${start}:${end}`;
    let p = cache.current.get(id);
    if (!p) {
      p = synth(voice!, text.slice(start, end), text.slice(Math.max(0, start - 300), start), text.slice(end, end + 300))
        .then(({ blob, starts }) => ({ url: URL.createObjectURL(blob), starts }));
      p.catch(() => cache.current.delete(id)); // let a failed piece be retried
      cache.current.set(id, p);
    }
    return p;
  }, [text, voice, synth]);

  const stop = useCallback(() => {
    gen.current++;
    cancelAnimationFrame(raf.current);
    audio.current?.pause();
    setSpeaking(false);
    setLoading(false);
  }, []);

  const start = useCallback((from: number, { rate, onOffset, onDone }: Opts) => {
    stop();
    if (!voice) return;
    const my = gen.current;
    setError(undefined);
    setSpeaking(true);
    const a = (audio.current ??= new Audio());
    if (!a.src) { a.src = SILENCE; a.play().catch(() => {}); }

    // First sentence on its own so the first sound comes quickly, then the rest of the piece, then later pieces.
    const k = pieces.findIndex((p) => p.end > from);
    const list = k < 0 ? [] : [...playFrom(text, pieces[k], Math.max(from, pieces[k].start)), ...pieces.slice(k + 1)];

    const play = async (i: number, at: number) => {
      if (i >= list.length) { setSpeaking(false); onDone(); return; }
      setLoading(true);
      let c: Clip;
      try {
        c = await clip(list[i]);
      } catch (e) {
        if (gen.current === my) { setError((e as Error).message); setSpeaking(false); setLoading(false); }
        return;
      }
      if (gen.current !== my) return;
      if (i + 1 < list.length) clip(list[i + 1]).catch(() => {}); // prepare the next piece while this one plays
      const base = list[i].start;
      a.src = c.url;
      a.playbackRate = rate;
      a.onloadedmetadata = () => { a.currentTime = c.starts[Math.max(0, at - base)] ?? 0; };
      a.onended = () => { if (gen.current === my) play(i + 1, list[i + 1]?.start ?? 0); };
      try {
        await a.play();
      } catch {
        if (gen.current === my) { setError("The app couldn’t start the audio. Press play again."); setSpeaking(false); }
        return;
      } finally {
        if (gen.current === my) setLoading(false);
      }
      let last = -1;
      const update = () => {
        if (gen.current !== my) return;
        const o = base + charAt(c.starts, a.currentTime);
        if (o !== last && !/\s/.test(text[o] ?? " ")) { last = o; onOffset(o); }
      };
      // rAF for a smooth word-by-word highlight; timeupdate (~4/s) keeps it moving when the window is in the background.
      a.ontimeupdate = update;
      const tick = () => { update(); if (gen.current === my) raf.current = requestAnimationFrame(tick); };
      tick();
    };

    play(0, from);
  }, [clip, pieces, stop, text, voice]);

  // Stop on leave; free the audio blobs.
  useEffect(() => {
    const c = cache.current;
    return () => {
      stop();
      c.forEach((p) => p.then((x) => URL.revokeObjectURL(x.url)).catch(() => {}));
      c.clear();
    };
  }, [stop, voice]);

  return { speaking, loading, error, start, stop };
}
