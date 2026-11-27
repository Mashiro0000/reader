"use client";
import { ArrowLeft, Mic } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PlayerBar } from "@/components/ui/player-bar";
import { ReadingView } from "@/components/ui/reading-view";
import { VoiceList } from "@/components/ui/voice-list";
import { TextField } from "@/components/ui/field";
import { getDoc, setOffset, type Doc } from "@/lib/docs";
import { listVoices, type ElevenVoice } from "@/lib/eleven-client";
import { getElevenKey, setElevenKey } from "@/lib/eleven-key";
import { useElevenSpeaker } from "@/lib/eleven-speech";
import { DEFAULT_KOKORO, KOKORO_VOICES, kokoroSample, useKokoroDownload, useKokoroSpeaker } from "@/lib/kokoro-speech";
import { paragraphs } from "@/lib/text";
import { SpeedRow, VoiceCarousel } from "@/components/ui/voice-carousel";

// The progress bar's time is estimated from characters (audio is generated piece by piece).
const CHARS_PER_SEC = 15;

function pref(key: string) { try { return localStorage.getItem(key) ?? undefined; } catch { return undefined; } }
function setPref(key: string, v: string) { try { localStorage.setItem(key, v); } catch { /* not important */ } }

type Eleven = { state: "loading" } | { state: "ok"; voices: ElevenVoice[] } | { state: "no_key" } | { state: "error"; message: string };

export function Reader() {
  const id = useSearchParams().get("id") ?? "";
  const [doc, setDoc] = useState<Doc | null | undefined>(undefined);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setDoc(getDoc(id) ?? null), [id]);

  if (doc === undefined) return null;
  if (doc === null) {
    return <EmptyState title="Document not found" body="It may have been deleted, or it was added on another browser."
      action={<Link href="/reader/library" className="text-sm font-semibold text-accent underline">Back to library</Link>} />;
  }
  return <Player doc={doc} />;
}

function useElevenVoices(key: string) {
  const [s, setS] = useState<Eleven>({ state: "loading" });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!key) return setS({ state: "no_key" });
    setS({ state: "loading" });
    listVoices(key)
      .then((voices) => setS({ state: "ok", voices }))
      .catch((e: Error) => setS({ state: "error", message: e.message }));
  }, [key]);
  return s;
}

/** Each person pastes their own key; it's kept on this device only. */
function KeyForm({ onSave }: { onSave: (k: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (value.trim()) onSave(value.trim()); }}>
      <TextField label="Your ElevenLabs API key" type="password" autoComplete="off" spellCheck={false}
        value={value} onChange={(e) => setValue(e.target.value)} placeholder="sk_…"
        help="Free at elevenlabs.io → Developers → API Keys. It stays on this device and only goes to ElevenLabs." />
      <Button type="submit" size="sm" className="self-start" disabled={!value.trim()}>Save key</Button>
    </form>
  );
}

function Player({ doc }: { doc: Doc }) {
  const { text } = doc;
  const words = useMemo(() => paragraphs(text).flatMap((p) => p.words), [text]);
  const [key, setKey] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setKey(getElevenKey()), []);
  const eleven = useElevenVoices(key);
  const saveKey = (k: string) => { setElevenKey(k); setKey(k); };
  const elVoices = eleven.state === "ok" ? eleven.voices : [];

  // A choice is "ko:<id>" (built-in natural voice, the default) or "el:<id>" (ElevenLabs).
  // The device's own robotic voices are left out on purpose.
  const [picked, setPicked] = useState(() => pref("reader.voice2"));
  const choice =
    (picked?.startsWith("ko:") && KOKORO_VOICES.some((v) => `ko:${v.id}` === picked)) ||
    (picked?.startsWith("el:") && elVoices.some((v) => `el:${v.id}` === picked))
      ? picked!
      : `ko:${DEFAULT_KOKORO}`;
  const isEl = choice.startsWith("el:");
  const koVoice = KOKORO_VOICES.find((v) => `ko:${v.id}` === choice);
  const elVoice = elVoices.find((v) => `el:${v.id}` === choice);

  const el = useElevenSpeaker(text, elVoice?.id);
  const ko = useKokoroSpeaker(text, koVoice?.id);
  const active = isEl ? el : ko;
  const download = useKokoroDownload();
  const speaking = active.speaking;

  const [offset, setOff] = useState(doc.offset >= text.length - 1 ? 0 : doc.offset);
  const [speed, setSpeed] = useState(() => Number(pref("reader.speed")) || 1);
  const [previewing, setPreviewing] = useState<string>();
  const previewAudio = useRef<HTMLAudioElement | null>(null);
  const resumeAfterSwitch = useRef(false);

  useEffect(() => setOffset(doc.id, offset), [doc.id, offset]);

  const stopAll = () => { el.stop(); ko.stop(); };
  const play = (from = offset, rate = speed) => {
    stopAll();
    active.start(from, { rate, onOffset: setOff, onDone: () => setOff(text.length) });
  };
  const changeSpeed = (s: number) => { setSpeed(s); setPref("reader.speed", String(s)); if (speaking) play(offset, s); };

  // After switching voice mid-listen, carry on once the new voice is in place.
  useEffect(() => {
    if (!resumeAfterSwitch.current) return;
    resumeAfterSwitch.current = false;
    play();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice]);

  const seekTo = (o: number) => {
    const w = words.find((x) => x.end > o) ?? words[0];
    setOff(w.start);
    if (speaking) play(w.start);
  };

  const stopPreview = () => {
    previewAudio.current?.pause();
    setPreviewing(undefined);
  };
  const preview = (vid: string) => {
    stopAll();
    stopPreview();
    if (previewing === vid) return;
    setPreviewing(vid);
    const playUrl = (url: string) => {
      const a = (previewAudio.current ??= new Audio());
      a.src = url;
      a.onended = () => setPreviewing(undefined);
      a.play().catch(() => setPreviewing(undefined));
    };
    const elv = elVoices.find((v) => `el:${v.id}` === vid);
    if (elv?.previewUrl) return playUrl(elv.previewUrl);
    if (vid.startsWith("ko:")) kokoroSample(vid.slice(3)).then(playUrl).catch(() => setPreviewing(undefined));
  };

  const pick = (vid: string) => {
    if (vid === choice) return;
    resumeAfterSwitch.current = speaking;
    stopAll();
    setPicked(vid);
    setPref("reader.voice2", vid);
  };
  // Tapping a voice card picks it and plays a sample, like trying on a voice.
  const pickAndHear = (vid: string) => { pick(vid); preview(vid); };

  const elList = elVoices.map((v) => ({ id: `el:${v.id}`, name: v.name, accent: v.accent, description: v.description }));
  const koCards = KOKORO_VOICES.map((v) => ({ id: `ko:${v.id}`, name: v.name, description: `${v.accent} · ${v.description}` }));
  const voiceName = koVoice?.name ?? elVoice?.name ?? "Voice";
  const problem = active.error;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex h-header items-center gap-3 border-b border-border bg-bg px-4">
        <Link href="/reader/library" aria-label="Back to library" className="inline-flex size-10 items-center justify-center rounded-md hover:bg-surface">
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="truncate text-sm font-semibold">{doc.title}</h1>
      </header>

      <main className="flex-1 px-4 pb-32 pt-10">
        {download && (
          <div role="status" className="mx-auto mb-6 flex max-w-reading flex-col gap-2 text-sm text-muted">
            {download.text}
            <div aria-hidden className="h-1.5 rounded-pill bg-surface">
              <div className="h-full rounded-pill bg-accent transition-[width]" style={{ width: `${Math.round(download.fraction * 100)}%` }} />
            </div>
          </div>
        )}
        {problem && <p role="alert" className="mx-auto mb-6 max-w-reading text-sm text-danger">{problem}</p>}
        <ReadingView text={text} offset={speaking || offset > 0 ? offset : -1} onSeek={(o) => { seekTo(o); if (!speaking) play(o); }} />
      </main>

      <div className="fixed inset-x-0 bottom-0">
        <PlayerBar
          playing={speaking}
          buffering={active.loading}
          time={offset / CHARS_PER_SEC}
          duration={text.length / CHARS_PER_SEC}
          speed={speed}
          onToggle={() => (speaking ? stopAll() : play(offset >= text.length - 1 ? 0 : offset))}
          onSeek={(t) => seekTo(Math.round(t * CHARS_PER_SEC))}
          onSpeed={changeSpeed}
          extra={
            <Dialog onOpenChange={(o) => { if (!o) stopPreview(); }}>
              <DialogTrigger asChild>
                <Button variant="secondary" size="sm" className="max-w-40 rounded-pill" aria-label={`Voice: ${voiceName}. Change voice`}>
                  <Mic className="size-4 shrink-0" /><span className="truncate">{voiceName}</span>
                </Button>
              </DialogTrigger>
              <DialogContent title="Voice">
                <div className="flex flex-col gap-4">
                  <VoiceCarousel voices={koCards} value={choice} previewing={previewing} onChange={pickAndHear} />
                  <SpeedRow value={speed} onChange={changeSpeed} />
                  <details className="group rounded-2xl bg-surface px-4 [&[open]]:pb-4">
                    <summary className="flex h-14 cursor-pointer list-none items-center justify-between text-base">
                      More voices <span className="text-sm text-muted">ElevenLabs · needs your own key</span>
                    </summary>
                    <div className="flex flex-col gap-2">
                    {eleven.state === "loading" && <p className="text-sm text-muted">Loading voices…</p>}
                    {eleven.state === "no_key" && <KeyForm onSave={saveKey} />}
                    {eleven.state === "error" && (
                      <>
                        <p role="alert" className="text-sm text-danger">{eleven.message}</p>
                        <Button variant="secondary" size="sm" className="self-start" onClick={() => saveKey("")}>Enter a different key</Button>
                      </>
                    )}
                    {eleven.state === "ok" && (
                      <>
                        <VoiceList label="ElevenLabs voices" voices={elList} value={choice} previewing={previewing} onChange={pick} onPreview={preview} />
                        <Button variant="ghost" size="sm" className="self-start" onClick={() => { stopAll(); saveKey(""); }}>Remove my key from this device</Button>
                      </>
                    )}
                    </div>
                  </details>
                </div>
              </DialogContent>
            </Dialog>
          }
        />
      </div>
    </div>
  );
}
