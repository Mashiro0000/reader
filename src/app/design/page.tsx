"use client";
// Design system check: every primitive in isolation, with its states. Not linked from the app.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField, TextArea } from "@/components/ui/field";
import { Dialog, DialogTrigger, DialogContent } from "@/components/ui/dialog";
import { DocCard } from "@/components/ui/doc-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Dropzone } from "@/components/ui/dropzone";
import { ReadingView } from "@/components/ui/reading-view";
import { PlayerBar } from "@/components/ui/player-bar";
import { VoiceList, type Voice } from "@/components/ui/voice-list";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { SidebarNav } from "@/components/ui/sidebar-nav";
import { UsageMeter } from "@/components/ui/usage-meter";
import { paragraphs } from "@/lib/text";

const SAMPLE = `The lighthouse keeper kept a notebook of every ship that passed. Most nights the entries were short: a name, a time, the colour of the hull. On foggy nights he wrote longer ones, guessing at what he could only hear.

Years later his granddaughter found the notebooks in a tin box. She read them aloud to her son, who fell asleep before the third ship. She kept reading anyway.`;

const VOICES: Voice[] = [
  { id: "a", name: "Harbour", accent: "British", language: "English" },
  { id: "b", name: "Meadow", accent: "American", language: "English" },
  { id: "c", name: "My narrator", language: "English", custom: true },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-border py-8">
      <h2 className="text-lg">{title}</h2>
      {children}
    </section>
  );
}

function ToastDemo() {
  const toast = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => toast("success", "Added to your library.")}>Success toast</Button>
      <Button variant="secondary" onClick={() => toast("error", "Couldn’t reach that page. Check the link and try again.")}>Error toast</Button>
    </div>
  );
}

export default function DesignPage() {
  const words = useMemo(() => paragraphs(SAMPLE).flatMap((p) => p.words), []);
  const [i, setI] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [voice, setVoice] = useState("a");
  const [previewing, setPreviewing] = useState<string>();

  // Fake playback: ~3 words a second at 1×.
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setI((x) => (x + 1 >= words.length ? (setPlaying(false), -1) : x + 1)), 330 / speed);
    return () => clearInterval(t);
  }, [playing, speed, words.length]);

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col lg:flex-row">
        <SidebarNav />
        <main className="mx-auto w-full max-w-content flex-1 px-4 pb-32 pt-8 lg:px-8">
          <h1 className="text-xl">Design system</h1>
          <p className="text-sm text-muted">Every primitive and its states. Colours come from tokens.json.</p>

          <Section title="Buttons">
            <div className="flex flex-wrap items-center gap-2">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Delete</Button>
              <Button disabled>Disabled</Button>
              <Button loading>Saving</Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <Button icon aria-label="Add"><Plus className="size-5" /></Button>
              <Button variant="secondary">Continue with Google</Button>
            </div>
          </Section>

          <Section title="Fields">
            <div className="grid gap-4 md:grid-cols-2">
              <TextField label="Email" type="email" placeholder="you@example.com" help="We’ll send a sign-in link." />
              <TextField label="Link" type="url" defaultValue="ftp://example" error="Paste a link that starts with https://" />
              <TextArea label="Text" placeholder="Paste or type anything you want to hear" className="md:col-span-2" />
            </div>
          </Section>

          <Section title="Dialog">
            <Dialog>
              <DialogTrigger asChild><Button className="self-start"><Plus className="size-4" />Add</Button></DialogTrigger>
              <DialogContent title="Add something to listen to">
                <div className="flex flex-col gap-2">
                  <Button variant="secondary">Write or paste text</Button>
                  <Button variant="secondary">Paste a link</Button>
                  <Button variant="secondary">Upload a file</Button>
                </div>
              </DialogContent>
            </Dialog>
          </Section>

          <Section title="Library cards">
            <div className="grid gap-3 md:grid-cols-2">
              <DocCard href="#" title="The lighthouse notebooks" source="file" meta="PDF · 42 pages" progress={0.38} />
              <DocCard href="#" title="Why tides are not the same everywhere" source="url" meta="Article · 9 min" progress={0} />
              <DocCard href="#" title="Field notes, spring" source="text" meta="Text" status="processing" />
              <DocCard href="#" title="scan_0042.pdf" source="file" meta="PDF" status="failed" onRetry={() => {}} />
            </div>
            <EmptyState title="Nothing here yet" body="Add a document, a link or some text and it will show up here, ready to play."
              action={<Button><Plus className="size-4" />Add</Button>} />
          </Section>

          <Section title="Upload">
            <div className="grid gap-4 md:grid-cols-2">
              <Dropzone onFile={() => {}} />
              <Dropzone onFile={() => {}} progress={0.62} error="That file has 612 pages. Split it into parts of 500 pages or fewer." />
            </div>
          </Section>

          <Section title="Reading view">
            <p className="text-sm text-muted">Press play below. Click any word to jump there.</p>
            <ReadingView text={SAMPLE} offset={i >= 0 ? words[i].start : -1}
              onSeek={(o) => { setI(words.findIndex((w) => w.end > o)); setPlaying(true); }} />
          </Section>

          <Section title="Voices">
            <div className="max-w-md">
              <VoiceList voices={VOICES} value={voice} previewing={previewing} onChange={setVoice}
                onPreview={(id) => setPreviewing((p) => (p === id ? undefined : id))} />
            </div>
          </Section>

          <Section title="Usage">
            <div className="grid max-w-md gap-6">
              <UsageMeter used={41200} limit={200000} />
              <UsageMeter used={185000} limit={200000} />
              <UsageMeter used={200000} limit={200000} />
            </div>
          </Section>

          <Section title="Toasts"><ToastDemo /></Section>
        </main>
      </div>
      <div className="fixed inset-x-0 bottom-0">
        <PlayerBar playing={playing} time={Math.max(0, i) * 0.33} duration={words.length * 0.33} speed={speed}
          onToggle={() => setPlaying((p) => !p)} onSeek={(t) => setI(Math.min(words.length - 1, Math.round(t / 0.33)))} onSpeed={setSpeed} />
      </div>
    </ToastProvider>
  );
}
