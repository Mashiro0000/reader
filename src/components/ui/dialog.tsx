"use client";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./button";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

/** Centered dialog on md+, bottom sheet below. Radix handles focus trap, Esc and returning focus. */
export function DialogContent({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 bg-overlay/50" />
      <D.Content
        // no description: tell Radix explicitly so it doesn't warn
        {...(description ? {} : { "aria-describedby": undefined })}
        className="fixed inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-lg bg-surface-raised p-6 shadow-pop md:inset-auto md:left-1/2 md:top-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-lg"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <D.Title className="text-lg">{title}</D.Title>
            {description && <D.Description className="text-sm text-muted">{description}</D.Description>}
          </div>
          <D.Close asChild>
            <Button variant="ghost" size="sm" icon aria-label="Close"><X className="size-4" /></Button>
          </D.Close>
        </div>
        {children}
      </D.Content>
    </D.Portal>
  );
}
