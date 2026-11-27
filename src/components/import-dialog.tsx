"use client";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTrigger } from "./ui/dialog";
import { Dropzone } from "./ui/dropzone";
import { addDoc } from "@/lib/docs";
import { ACCEPT, extractText, titleFromFile } from "@/lib/import-file";

const MAX_CHARS = 2_000_000;
const onlyUrls = (s: string) => s.trim().split(/\s+/).every((w) => /^https?:\/\/\S+$/i.test(w));

/** One place to add anything: a file or a box that takes text (links come later). */
export function ImportDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [fileError, setFileError] = useState<string>();
  const id = useId();

  const [reading, setReading] = useState<string>();

  const create = (body: string, title?: string, onError = setError) => {
    if (!body.trim()) return onError("There’s no text in that to read.");
    if (body.length > MAX_CHARS) return onError("That’s too long (over 2 million characters). Split it into smaller parts.");
    try {
      const doc = addDoc(body, title);
      setOpen(false);
      setText("");
      router.push(`/reader/doc/?id=${doc.id}`);
    } catch {
      onError("The app’s storage is full. Delete something from your library and try again.");
    }
  };

  const submit = () => {
    if (onlyUrls(text)) return setError("Importing from links isn’t built yet. Open the page, copy its text and paste it here.");
    create(text);
  };

  const onFile = async (f: File) => {
    setFileError(undefined);
    setReading(f.name);
    try {
      create(await extractText(f), titleFromFile(f.name), setFileError);
    } catch (e) {
      setFileError(e instanceof Error ? e.message : "Couldn’t read that file.");
    } finally {
      setReading(undefined);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(undefined); setFileError(undefined); }}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="rounded-pill"><Plus className="size-4" />Import</Button>
      </DialogTrigger>
      <DialogContent title="Import">
        <div className="flex flex-col gap-4">
          <Dropzone onFile={onFile} error={fileError} accept={ACCEPT}
            hint="PDF, Word, PowerPoint, ePub, OpenDocument, HTML or text" />
          {reading && <p role="status" className="text-sm text-muted">Reading {reading}…</p>}
          <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-border" />OR<span className="h-px flex-1 bg-border" /></div>
          <div className="flex flex-col gap-1">
            <label htmlFor={id} className="sr-only">Text to listen to</label>
            <textarea id={id} value={text} onChange={(e) => { setText(e.target.value); setError(undefined); }}
              placeholder="Paste or type text here…" aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-err` : undefined}
              className={`min-h-32 max-h-[50vh] w-full rounded-md border bg-bg px-3 py-2 text-base [field-sizing:content] placeholder:text-muted ${error ? "border-danger" : "border-border-input"}`} />
            {error && <p id={`${id}-err`} role="alert" className="text-xs text-danger">{error}</p>}
          </div>
          <Button className="self-end rounded-pill" disabled={!text.trim()} onClick={submit}>Add to library</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
