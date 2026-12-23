/**
 * Símbolo abstrato inspirado em um broto dentro de um círculo.
 */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" />
      <path d="M14 32c5-2 8-6 10-13 2 7 5 11 10 13" />
      <path d="M24 19v14" />
      <path d="M24 25c-5-1-8-4-9-8 5 0 8 3 9 8Z" />
      <path d="M24 28c5-1 8-4 9-8-5 0-8 3-9 8Z" />
    </svg>
  );
}
