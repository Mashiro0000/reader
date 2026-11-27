import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Common = { label: string; help?: string; error?: string };

const box = "w-full rounded-md border bg-bg px-3 text-base text-ink placeholder:text-muted disabled:opacity-50";

function Meta({ id, help, error }: { id: string; help?: string; error?: string }) {
  return (
    <>
      {help && <p id={`${id}-help`} className="text-xs text-muted">{help}</p>}
      {error && <p id={`${id}-error`} className="text-xs text-danger">{error}</p>}
    </>
  );
}

function describedBy(id: string, help?: string, error?: string) {
  return [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

export function TextField({ label, help, error, className = "", ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <input
        id={id}
        {...rest}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        className={`${box} h-10 ${error ? "border-danger" : "border-border-input"}`}
      />
      <Meta id={id} help={help} error={error} />
    </div>
  );
}

export function TextArea({ label, help, error, className = "", ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <textarea
        id={id}
        {...rest}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        className={`${box} max-h-[60vh] min-h-32 py-2 [field-sizing:content] ${error ? "border-danger" : "border-border-input"}`}
      />
      <Meta id={id} help={help} error={error} />
    </div>
  );
}
