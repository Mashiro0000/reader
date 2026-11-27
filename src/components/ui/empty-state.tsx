import type { ReactNode } from "react";

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[360px] flex-col items-center gap-2 py-12 text-center">
      <h2 className="text-lg">{title}</h2>
      <p className="text-sm text-muted">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
