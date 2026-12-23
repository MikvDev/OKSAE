/**
 * Símbolo provisório: duas curvas que se entrelaçam.
 * Substitua pelo símbolo final da marca quando ele estiver definido.
 */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 16c4-9 8-9 12 0s8 9 12 0" />
      <path d="M4 16c4 9 8 9 12 0s8-9 12 0" opacity="0.55" />
    </svg>
  );
}
