import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "bg-bg text-ink border border-border-input hover:bg-surface",
  ghost: "bg-transparent text-ink hover:bg-surface",
  danger: "bg-danger text-on-danger hover:opacity-90",
};
const sizes: Record<Size, string> = { sm: "h-8 px-3", md: "h-10 px-4", lg: "h-12 px-5" };
const iconSizes: Record<Size, string> = { sm: "size-8", md: "size-10", lg: "size-12" };

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  /** Square icon-only button. Must also get an aria-label. */
  icon?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, icon, disabled, className = "", children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors duration-[var(--motion-fast)] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${icon ? iconSizes[size] : sizes[size]} ${className}`}
    >
      {loading && <span aria-hidden className="size-4 animate-spin rounded-pill border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}
