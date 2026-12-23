import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  tone?: "ivory" | "graphite";
  className?: string;
};

/** Bordas arredondadas, bordas sutis, sem sombras pesadas. */
export default function Card({
  children,
  tone = "ivory",
  className = "",
}: CardProps) {
  const toneClasses =
    tone === "graphite"
      ? "bg-graphite text-ivory border-ivory/15"
      : "bg-ivory text-graphite border-mineral/30";

  return (
    <div
      className={`rounded-[var(--radius-md)] border p-8 md:p-10 ${toneClasses} ${className}`}
    >
      {children}
    </div>
  );
}
