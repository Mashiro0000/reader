"use client";
// ElevenLabs voices: audio and exact per-character timings come from the API (with the user's own key).
import { useClipSpeaker, type Synth } from "./clip-speech";
import { MAX_CHUNK, synthesize } from "./eleven-client";
import { getElevenKey } from "./eleven-key";

const elevenSynth: Synth = async (voiceId, text, previousText, nextText) => {
  const key = getElevenKey();
  if (!key) throw new Error("Add your ElevenLabs key under Voice first.");
  const { audio, starts } = await synthesize(key, voiceId, text, previousText, nextText);
  const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
  return { blob: new Blob([bytes], { type: "audio/mpeg" }), starts };
};

export const useElevenSpeaker = (text: string, voiceId: string | undefined) => useClipSpeaker(text, voiceId, elevenSynth, MAX_CHUNK);
