import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

const BASE =
  "inline-flex items-center justify-center gap-1.5 rounded-md text-sm font-medium " +
  "leading-none tracking-tight transition-colors disabled:cursor-not-allowed " +
  "disabled:opacity-50 whitespace-nowrap";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-signal text-ink px-4 py-2 hover:bg-signal/90",
  secondary: "border border-hairline px-4 py-2 text-paper hover:bg-panel",
  ghost: "px-3 py-1.5 text-ink2 hover:text-paper hover:bg-panel",
};

export default function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={`${BASE} ${VARIANTS[variant]} ${className}`} {...props} />;
}
