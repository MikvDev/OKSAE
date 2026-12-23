/**
 * Símbolo oficial da OKSAE: árvore estilizada dentro de um círculo.
 * O traço é mantido em currentColor para funcionar sobre fundos claros e escuros.
 */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role="img"
      aria-label="Símbolo da OKSAE"
    >
      <circle cx="50" cy="50" r="44" />
      <path d="M50 82V43" />
      <path d="M50 59C39 55 31 48 25 37" />
      <path d="M50 58C61 54 69 46 75 34" />
      <path d="M50 48C40 42 35 33 34 22" />
      <path d="M50 47C61 41 66 32 67 21" />
      <path d="M50 37C45 29 44 21 47 14" />
      <path d="M50 37C56 29 57 21 54 14" />
      <path d="M50 70C40 68 32 63 25 55" />
      <path d="M50 70C60 68 68 63 75 55" />
      <path d="M25 37L17 32" />
      <path d="M75 34L83 29" />
      <path d="M34 22L27 16" />
      <path d="M67 21L74 15" />
    </svg>
  );
}
