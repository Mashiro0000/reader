"use client";
import { Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { deleteDoc, listDocs, type Doc } from "@/lib/docs";

function status(d: Doc) {
  if (d.offset >= d.text.length - 1) return "Finished";
  if (d.offset === 0) return "Not started";
  return `${Math.round((d.offset / d.text.length) * 100)}% listened`;
}

export default function LibraryPage() {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  // localStorage only exists in the browser, so read it after mount
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setDocs(listDocs()), []);

  const remove = (d: Doc) => {
    if (!confirm(`Delete “${d.title}”? This can’t be undone.`)) return;
    deleteDoc(d.id);
    setDocs(listDocs());
  };

  return (
    <>
      <TopBar />
      <main className="mx-auto w-full max-w-content px-4 py-8 lg:px-8">
        <h1 className="mb-6 text-xl">Library</h1>
        {docs && docs.length === 0 && (
          <EmptyState title="Nothing here yet" body="Use Import to paste some text. It’ll show up here, ready to play." />
        )}
        <ul className="flex flex-col divide-y divide-border">
          {docs?.map((d) => (
            <li key={d.id} className="flex flex-col gap-2 py-5">
              <Link href={`/reader/doc/?id=${d.id}`} className="text-lg hover:underline">{d.title}</Link>
              <p className="line-clamp-1 text-sm text-muted">
                {d.text.split("\n").map((l) => l.trim()).find((l) => l && !d.title.startsWith(l.replace(/…$/, ""))) ?? ""}
              </p>
              <p className="text-xs text-muted">{status(d)}</p>
              <div className="mt-1 flex gap-2">
                <Link href={`/reader/doc/?id=${d.id}`}
                  className="inline-flex h-10 items-center gap-2 rounded-pill bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover">
                  <Play className="size-4" />{d.offset > 0 && d.offset < d.text.length - 1 ? "Resume" : "Play"}
                </Link>
                <Button variant="ghost" icon aria-label={`Delete ${d.title}`} onClick={() => remove(d)}><Trash2 className="size-4" /></Button>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-12 text-center text-xs text-muted">Reader version {process.env.NEXT_PUBLIC_APP_VERSION}</p>
      </main>
    </>
  );
}
