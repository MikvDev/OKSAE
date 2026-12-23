import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "text";

const base =
  "inline-flex items-center gap-2 font-medium transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]";

const variants: Record<Variant, string> = {
  primary:
    "rounded-full bg-[#505A3D] px-6 py-3 text-[#F1EFE5] hover:bg-[#414A32]",
  secondary:
    "rounded-full border border-ivory/30 px-6 py-3 text-ivory hover:border-ivory/70",
  text: "text-current underline-offset-[6px] hover:underline",
};

type ButtonProps = {
  href: string;
  variant?: Variant;
  children: ReactNode;
  className?: string;
  external?: boolean;
};

export default function Button({
  href,
  variant = "primary",
  children,
  className = "",
  external = false,
}: ButtonProps) {
  const externalProps = external
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <a
      href={href}
      className={`${base} ${variants[variant]} ${className}`}
      {...externalProps}
    >
      {children}
      {variant === "text" && <span aria-hidden="true">→</span>}
    </a>
  );
}
