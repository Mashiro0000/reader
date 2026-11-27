// Calls the public ElevenLabs API straight from the app with the user's own key (ElevenLabs allows this: CORS *).
// No server of ours is involved, so the same code runs on the web, in the Windows app and in the Android app.

const API = "https://api.elevenlabs.io";
export const MODEL = "eleven_multilingual_v2";
export const MAX_CHUNK = 2500; // characters per request (chunks.ts splits text to fit)

export type ElevenVoice = { id: string; name: string; accent?: string; description?: string; previewUrl?: string };

/** Turns an ElevenLabs error into a short message the reader can act on. */
async function explain(res: Response) {
  const body = await res.json().catch(() => null);
  const detail = body?.detail?.message ?? body?.detail?.status ?? body?.detail ?? "";
  if (res.status === 401) return "ElevenLabs rejected this API key. Check it and try again.";
  if (res.status === 429) return "ElevenLabs is busy or you hit your plan’s limit. Wait a moment and try again.";
  if (/quota|credits/i.test(String(detail))) return "You’re out of ElevenLabs credits for this month.";
  return `ElevenLabs error ${res.status}${detail ? `: ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`;
}

async function call(path: string, key: string, init: RequestInit = {}) {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { ...init, headers: { "xi-api-key": key, ...init.headers } });
  } catch {
    throw new Error("Couldn’t reach ElevenLabs. Check your internet connection.");
  }
  if (!res.ok) throw new Error(await explain(res));
  return res.json();
}

export async function listVoices(key: string): Promise<ElevenVoice[]> {
  const { voices } = (await call("/v2/voices?page_size=100", key)) as {
    voices: { voice_id: string; name?: string; description?: string | null; preview_url?: string | null; labels?: Record<string, string> }[];
  };
  return voices.map((v) => ({
    id: v.voice_id,
    name: v.name ?? v.voice_id,
    accent: v.labels?.accent,
    description: v.labels?.description ?? v.description ?? undefined,
    previewUrl: v.preview_url ?? undefined,
  }));
}

/** Speech for one piece of text plus the start time (seconds) of every character in it. */
export async function synthesize(key: string, voiceId: string, text: string, previousText: string, nextText: string) {
  const data = (await call(`/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`, key, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: MODEL, previous_text: previousText.slice(-300), next_text: nextText.slice(0, 300) }),
  })) as { audio_base64: string; alignment?: { character_start_times_seconds: number[] } | null };
  return { audio: data.audio_base64, starts: data.alignment?.character_start_times_seconds ?? [] };
}
