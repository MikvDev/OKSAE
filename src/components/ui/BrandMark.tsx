import Image from "next/image";

/**
 * Símbolo oficial da OKSAE.
 * Usa o arquivo de marca fornecido pelo usuário, sem redesenhar o traço.
 */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/images/oksae-symbol.webp"
      alt="Símbolo da OKSAE"
      width={200}
      height={200}
      className={className}
      aria-hidden="true"
    />
  );
}
