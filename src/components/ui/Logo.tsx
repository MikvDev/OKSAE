type LogoProps = {
  className?: string;
};

/**
 * Logotipo Oksae: emblema em anel com a árvore de linhas + nome.
 * Usa currentColor, então herda a cor do texto ao redor.
 */
export default function Logo({ className }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 ${className ?? ""}`}>
      <svg
        viewBox="0 0 120 120"
        className="h-8 w-8 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r="55" strokeWidth="3.5" />
        <path d="M60 28 V 66" />
        <path d="M60 46 C 54 40, 52 34, 52 30" />
        <path d="M60 46 C 66 40, 68 34, 68 30" />
        <path d="M60 54 C 50 50, 38 50, 34 42" />
        <path d="M60 54 C 70 50, 82 50, 86 42" />
        <path d="M60 66 C 46 66, 36 74, 32 92" />
        <path d="M60 66 C 74 66, 84 74, 88 92" />
        <path d="M60 66 C 56 80, 54 88, 52 98" />
        <path d="M60 66 C 64 80, 66 88, 68 98" />
      </svg>
      <span className="font-primary text-[1.25rem] font-semibold tracking-[-0.01em]">
        Oksae
      </span>
    </span>
  );
}
