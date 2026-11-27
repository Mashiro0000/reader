// Runs the Kokoro voice model off the main thread so the app stays responsive while speech is generated.
// Messages in:  { type: "say", id, text, voice, device }
// Messages out: { type: "progress", file, loaded, total } while downloading (first use only),
//               { type: "audio", id, wav, duration, ms } or { type: "error", id, message }
import { env } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
env.backends.onnx.wasm!.wasmPaths = "/ort/"; // the runtime ships inside the app (scripts/copy-runtime.mjs)

type Device = "webgpu" | "wasm";
let tts: Promise<KokoroTTS> | null = null;
let loadedFor: Device | null = null;

function load(device: Device) {
  if (tts && loadedFor === device) return tts;
  loadedFor = device;
  tts = KokoroTTS.from_pretrained(MODEL, {
    // GPU: full-precision model (~325 MB) runs fast. CPU: 8-bit model (~90 MB). Downloaded once, then cached.
    dtype: device === "webgpu" ? "fp32" : "q8",
    device,
    progress_callback: (p) => {
      if (p.status === "progress") self.postMessage({ type: "progress", file: p.file, loaded: p.loaded, total: p.total });
    },
  }).catch((e) => { tts = null; loadedFor = null; throw e; }); // allow a retry after a failed download
  return tts;
}

self.onmessage = async (e: MessageEvent<{ type: "say"; id: number; text: string; voice: string; device: Device }>) => {
  const { id, text, voice, device } = e.data;
  try {
    const model = await load(device);
    const t0 = performance.now();
    const audio = await model.generate(text, { voice: voice as keyof typeof model.voices });
    const ms = Math.round(performance.now() - t0);
    const wav = audio.toWav();
    self.postMessage({ type: "audio", id, wav, duration: audio.audio.length / audio.sampling_rate, ms }, { transfer: [wav] });
  } catch (err) {
    self.postMessage({ type: "error", id, message: err instanceof Error ? err.message : String(err) });
  }
};
