import { Suspense } from "react";
import { Reader } from "./reader";

// /reader/doc/?id=… — the id is read in the browser (the app is static files), so that part sits in Suspense.
export default function DocPage() {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted">Loading…</p>}>
      <Reader />
    </Suspense>
  );
}
