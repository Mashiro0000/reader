import { FileText, Link2, File, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { Button } from "./button";

export type DocCardProps = {
  href: string;
  title: string;
  source: "text" | "url" | "file";
  meta: string;
  /** 0–1 */
  progress?: number;
  status?: "ready" | "processing" | "failed";
  onRetry?: () => void;
};

const icons = { text: FileText, url: Link2, file: File };

export function DocCard({ href, title, source, meta, progress = 0, status = "ready", onRetry }: DocCardProps) {
  const Icon = icons[source];
  const pct = Math.round(progress * 100);
  return (
    <div className="group relative flex gap-3 rounded-md border border-border bg-surface-raised p-4 transition-shadow duration-[var(--motion-fast)] hover:shadow-card">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        {/* The title link covers the card; the menu button sits above it, not inside it. */}
        <Link href={href} className="line-clamp-2 text-base font-semibold after:absolute after:inset-0 after:rounded-md">
          {title}
        </Link>
        <p className="text-xs text-muted">{meta}</p>
        {status === "processing" && (
          <p className="mt-2 flex items-center gap-2 text-xs text-muted">
            <span aria-hidden className="size-3 animate-spin rounded-pill border-2 border-current border-t-transparent" />
            Preparing…
          </p>
        )}
        {status === "failed" && (
          <p className="relative mt-2 flex items-center gap-2 text-xs text-danger">
            Couldn’t read this file.
            {onRetry && <button type="button" onClick={onRetry} className="font-semibold underline">Retry</button>}
          </p>
        )}
        {status === "ready" && (
          <div className="mt-3 h-1 rounded-pill bg-surface" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${pct}% listened`}>
            <div className="h-full rounded-pill bg-accent" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
      <Button variant="ghost" size="sm" icon aria-label={`More actions for ${title}`} className="relative">
        <MoreHorizontal className="size-4" />
      </Button>
    </div>
  );
}
