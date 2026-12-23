type LogoProps = {
  className?: string;
};

/**
 * Logotipo Oksae: símbolo da branch de redesign (anel + árvore) + nome.
 */
export default function Logo({ className }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.svg"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        className="h-8 w-8 shrink-0"
      />
      <span className="font-primary text-[1.25rem] font-semibold tracking-[-0.01em]">
        Oksae
      </span>
    </span>
  );
}
