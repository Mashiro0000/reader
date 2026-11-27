import Link from "next/link";
import { ImportDialog } from "./import-dialog";

export function TopBar() {
  return (
    <header className="sticky top-0 z-10 flex h-header items-center gap-4 border-b border-border bg-bg px-4 lg:px-8">
      <Link href="/reader/library" className="text-lg font-bold">Reader</Link>
      <nav aria-label="Main" className="flex-1">
        <Link href="/reader/library" className="text-sm font-semibold">Library</Link>
      </nav>
      <ImportDialog />
    </header>
  );
}
