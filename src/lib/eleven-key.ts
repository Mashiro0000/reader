// Each person's own ElevenLabs API key, kept only on their device and sent only to ElevenLabs.
const KEY = "reader.elevenKey";

export function getElevenKey(): string {
  try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}

export function setElevenKey(k: string) {
  try {
    if (k) localStorage.setItem(KEY, k);
    else localStorage.removeItem(KEY);
  } catch { /* private mode: the key just won't be remembered */ }
}
