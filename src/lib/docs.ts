// Documents saved in this browser.
// shortcut: localStorage only (one device, ~5 MB total); move to IndexedDB or a database when you add accounts.

export type Doc = { id: string; title: string; text: string; createdAt: number; offset: number };

const KEY = "reader.docs";

export function listDocs(): Doc[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Doc[];
  } catch {
    return [];
  }
}

function save(docs: Doc[]) {
  // Throws QuotaExceededError when storage is full; callers show that to the user.
  localStorage.setItem(KEY, JSON.stringify(docs));
}

export function getDoc(id: string): Doc | undefined {
  return listDocs().find((d) => d.id === id);
}

/** Title is the first non-empty line, like the original. */
export function titleFrom(text: string) {
  const line = text.trim().split("\n")[0].trim();
  return line.length > 80 ? line.slice(0, 79) + "…" : line;
}

/** Pasted text is titled by its first line; files pass their own title (the file name). */
export function addDoc(text: string, title?: string): Doc {
  const clean = text.replace(/\r\n?/g, "\n").trim();
  // randomUUID only exists in secure contexts (https, localhost, the apps); fall back elsewhere.
  const id = crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const doc: Doc = { id, title: title?.trim() || titleFrom(clean), text: clean, createdAt: Date.now(), offset: 0 };
  save([doc, ...listDocs()]);
  return doc;
}

export function setOffset(id: string, offset: number) {
  try {
    save(listDocs().map((d) => (d.id === id ? { ...d, offset } : d)));
  } catch {
    /* progress is nice-to-have; never break playback over it */
  }
}

export function deleteDoc(id: string) {
  save(listDocs().filter((d) => d.id !== id));
}
