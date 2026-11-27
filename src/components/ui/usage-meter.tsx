export function UsageMeter({ used, limit }: { used: number; limit: number }) {
  const left = Math.max(0, limit - used);
  const state = left === 0 ? "empty" : left / limit < 0.1 ? "low" : "normal";
  const fill = { normal: "bg-accent", low: "bg-warning", empty: "bg-danger" }[state];
  const fmt = (n: number) => n.toLocaleString("en");
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm tabular-nums" id="usage-label">
        {fmt(used)} of {fmt(limit)} characters used this month
      </p>
      {/* <meter> for assistive tech; the drawn bar is decorative */}
      <meter className="sr-only" min={0} max={limit} value={Math.min(used, limit)} low={limit * 0.9} high={limit * 0.9} aria-labelledby="usage-label" />
      <div aria-hidden className="h-2 rounded-pill bg-surface">
        <div className={`h-full rounded-pill ${fill}`} style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
      </div>
      {state === "low" && <p className="text-xs text-warning">Almost at your limit. New audio stops when it runs out; replays stay free.</p>}
      {state === "empty" && <p className="text-xs text-danger">Limit reached. Audio you already made still plays. Raise the limit in Account or wait for next month.</p>}
    </div>
  );
}
