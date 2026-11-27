"use client";
import { X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Kind = "info" | "success" | "error";
type Item = { id: number; kind: Kind; text: string };

const Ctx = createContext<(kind: Kind, text: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

let next = 0;

/** Errors stay until closed and are announced assertively; others leave after 5 s. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const close = (id: number) => setItems((xs) => xs.filter((x) => x.id !== id));
  const show = useCallback((kind: Kind, text: string) => {
    const id = next++;
    setItems((xs) => [...xs, { id, kind, text }]);
    if (kind !== "error") setTimeout(() => close(id), 5000);
  }, []);
  const list = (kinds: Kind[]) => items.filter((i) => kinds.includes(i.kind)).map((i) => (
    <div key={i.id} className="flex items-center gap-3 rounded-md bg-ink px-4 py-3 text-sm text-bg shadow-pop">
      <span className="flex-1">{i.text}</span>
      <button type="button" aria-label="Dismiss" onClick={() => close(i.id)} className="rounded-sm"><X className="size-4" /></button>
    </div>
  ));
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="fixed bottom-24 left-1/2 z-50 flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
        <div aria-live="polite" className="flex flex-col gap-2">{list(["info", "success"])}</div>
        <div aria-live="assertive" className="flex flex-col gap-2">{list(["error"])}</div>
      </div>
    </Ctx.Provider>
  );
}
