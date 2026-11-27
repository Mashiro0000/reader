"use client";
import { Check, Play, Square } from "lucide-react";
import { Button } from "./button";

export type Voice = { id: string; name: string; accent?: string; language?: string; description?: string; custom?: boolean };

/** A radiogroup: arrow keys move between voices (native radios), preview buttons are separate. */
export function VoiceList({ voices, value, previewing, onChange, onPreview, label = "Voices" }: {
  voices: Voice[]; value: string; previewing?: string;
  onChange: (id: string) => void; onPreview: (id: string) => void; label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
      {voices.map((v) => {
        const selected = v.id === value;
        return (
          <div key={v.id}
            className={`flex items-center gap-3 rounded-md border p-3 ${selected ? "border-accent" : "border-border hover:bg-surface"}`}>
            <label className="flex flex-1 cursor-pointer items-center gap-3">
              <input type="radio" name={label} value={v.id} checked={selected} onChange={() => onChange(v.id)} className="sr-only peer" />
              <span className="flex size-5 items-center justify-center rounded-pill border border-border-input peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                {selected && <Check aria-hidden className="size-3.5 text-accent" />}
              </span>
              <span>
                <span className="block text-base font-semibold">{v.name}{v.custom && <span className="ml-2 text-xs text-muted">Custom</span>}</span>
                <span className="block text-xs text-muted">{[v.accent, v.language, v.description].filter(Boolean).join(" · ")}</span>
              </span>
            </label>
            <Button variant="ghost" size="sm" icon aria-label={`${previewing === v.id ? "Stop preview of" : "Preview"} ${v.name}`} onClick={() => onPreview(v.id)}>
              {previewing === v.id ? <Square className="size-4" /> : <Play className="size-4" />}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
