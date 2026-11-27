"use client";
import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "./button";

export const ACCEPT = ".epub,.pdf,.txt,.html,.docx";

/** Drag-and-drop is a convenience; the button always opens the file picker. */
export function Dropzone({ onFile, progress, error, accept = ACCEPT, hint = "or drop it here. ePub, PDF, TXT, HTML or Word, up to 500 pages." }: {
  onFile: (f: File) => void; progress?: number; error?: string; accept?: string; hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}
      className={`flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-8 text-center ${over ? "border-accent bg-surface" : error ? "border-danger" : "border-border-input"}`}
    >
      <Upload aria-hidden className="size-6 text-muted" />
      <Button variant="secondary" onClick={() => input.current?.click()}>Choose a file</Button>
      <p className="text-xs text-muted">{hint}</p>
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
      {progress !== undefined && (
        <label className="flex w-full flex-col gap-1 text-xs text-muted">
          Uploading… {Math.round(progress * 100)}%
          <progress value={progress} max={1} className="h-2 w-full accent-[var(--accent)]" />
        </label>
      )}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
