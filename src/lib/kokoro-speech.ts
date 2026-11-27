"use client";
// Built-in natural voices (Kokoro, Apache-2.0): free, no account or key. Downloaded once on first play, then kept.
// - Android app: native engine (sherpa-onnx) in NativeVoicePlugin.java: fast on a phone's processor.
// - Windows app / browsers: kokoro-js in a web worker, on the graphics card when there is one.
import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { useEffect, useState } from "react";
import { useClipSpeaker, type Synth } from "./clip-speech";
import { estimateStarts } from "./estimate-timing";

const native = typeof window !== "undefined" && Capacitor.isNativePlatform();

// Phone and desktop both use Kokoro v1.0. sid = the voice's number in the phone model (kokoro-multi-lang-v1_0).
export const KOKORO_VOICES = [
  { id: "af_heart", sid: 3, name: "Heart", accent: "American", description: "warm, natural (recommended)" },
  { id: "af_bella", sid: 2, name: "Bella", accent: "American", description: "bright, lively" },
  { id: "af_nicole", sid: 6, name: "Nicole", accent: "American", description: "soft, calm" },
  { id: "bf_emma", sid: 21, name: "Emma", accent: "British", description: "clear, steady" },
  { id: "am_michael", sid: 16, name: "Michael", accent: "American", description: "male, relaxed" },
  { id: "bm_george", sid: 26, name: "George", accent: "British", description: "male, measured" },
];
export const DEFAULT_KOKORO = KOKORO_VOICES[0].id;

// One-time download progress, shown above the text.
export type Download = { fraction: number; text: string } | null;
const listeners = new Set<(d: Download) => void>();
let download: Download = null;
function emit(d: Download) { download = d; listeners.forEach((l) => l(d)); }
const mb = (bytes: number) => Math.round(bytes / 1e6);

/* ---------- Android: native engine ---------- */

type NativeVoice = {
  speak(o: { text: string; sid: number }): Promise<{ path: string; duration: number; ms: number }>;
  addListener(e: "progress", f: (p: { loaded: number; total: number }) => void): Promise<PluginListenerHandle>;
};
const NativeVoice = registerPlugin<NativeVoice>("NativeVoice");
let nativeListening = false;

async function nativeSynth(voice: string, text: string) {
  if (!nativeListening) {
    nativeListening = true;
    NativeVoice.addListener("progress", ({ loaded, total }) =>
      emit({ fraction: total ? loaded / total : 0, text: `Downloading the voice, one time only (${mb(loaded)} of ${mb(total)} MB)…` }));
  }
  const sid = KOKORO_VOICES.find((v) => v.id === voice)?.sid ?? 3;
  try {
    const r = await NativeVoice.speak({ text, sid });
    if (download) emit(null);
    console.info(`[voice] phone made ${r.duration.toFixed(1)}s of speech in ${(r.ms / 1000).toFixed(1)}s`);
    const blob = await (await fetch(Capacitor.convertFileSrc(r.path))).blob();
    return { blob, starts: estimateStarts(text, r.duration) };
  } catch (e) {
    emit(null);
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(/download|server|host|connect|timeout/i.test(msg)
      ? "Couldn’t download the voice. Check your internet connection (needed once), then press play again."
      : `The voice couldn’t read this part: ${msg}`);
  }
}

/* ---------- Windows app / browsers: web worker ---------- */

type Reply = { type: "audio"; id: number; wav: ArrayBuffer; duration: number; ms: number } | { type: "error"; id: number; message: string }
  | { type: "progress"; file: string; loaded: number; total: number };

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, { resolve: (r: { wav: ArrayBuffer; duration: number }) => void; reject: (e: Error) => void }>();
const files = new Map<string, { loaded: number; total: number }>();

// Graphics card when there is one (about real time on a laptop), otherwise the processor (about 3x slower).
// A "reader.voiceDevice" setting in localStorage overrides it (for testing).
async function pickDevice(): Promise<"webgpu" | "wasm"> {
  try {
    const forced = localStorage.getItem("reader.voiceDevice");
    if (forced === "wasm" || forced === "webgpu") return forced;
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
    return gpu && (await gpu.requestAdapter()) ? "webgpu" : "wasm";
  } catch {
    return "wasm";
  }
}
let device: "webgpu" | "wasm" = "wasm";
const deviceReady = native ? Promise.resolve(device) : pickDevice().then((d) => (device = d));

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./kokoro.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<Reply>) => {
    const m = e.data;
    if (m.type === "progress") {
      files.set(m.file, { loaded: m.loaded, total: m.total });
      let loaded = 0, total = 0;
      files.forEach((f) => { loaded += f.loaded; total += f.total; });
      emit({ fraction: total ? loaded / total : 0, text: `Downloading the voice, one time only (${mb(loaded)} of ${mb(total)} MB)…` });
      return;
    }
    if (download) emit(null); // first reply means the model is ready
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.type === "audio") {
      console.info(`[voice] ${device} made ${m.duration.toFixed(1)}s of speech in ${(m.ms / 1000).toFixed(1)}s`);
      p?.resolve(m);
    } else p?.reject(new Error(/fetch|network|Failed to/i.test(m.message)
      ? "Couldn’t download the voice. Check your internet connection (needed once), then press play again."
      : `The voice couldn’t read this part: ${m.message}`));
  };
  worker.onerror = () => {
    pending.forEach((p) => p.reject(new Error("The voice engine stopped. Press play to try again.")));
    pending.clear();
    worker?.terminate();
    worker = null;
    emit(null);
  };
  return worker;
}

const webSynth = (voice: string, text: string) =>
  deviceReady.then(() => new Promise<{ wav: ArrayBuffer; duration: number }>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ type: "say", id, text, voice, device });
  })).then(({ wav, duration }) => ({ blob: new Blob([wav], { type: "audio/wav" }), starts: estimateStarts(text, duration) }));

/* ---------- shared ---------- */

const kokoroSynth: Synth = (voice, text) => (native ? nativeSynth(voice, text) : webSynth(voice, text));

/** Pieces of ~300 characters: short enough to start quickly and keep the estimated highlight close. */
export const useKokoroSpeaker = (text: string, voice: string | undefined) => useClipSpeaker(text, voice, kokoroSynth, 300);

/** The one-time voice download progress, or null. */
export function useKokoroDownload() {
  const [d, setD] = useState<Download>(download);
  useEffect(() => { listeners.add(setD); return () => { listeners.delete(setD); }; }, []);
  return d;
}

/** A short sample in the given voice (voice preview). Resolves with a playable URL. */
export async function kokoroSample(voice: string) {
  const { blob } = await kokoroSynth(voice, "Hi! This is how I sound reading your text.", "", "");
  return URL.createObjectURL(blob);
}
