import Image from "next/image";

/**
 * Símbolo oficial da OKSAE.
 * A imagem é servida sem passar pelo otimizador do Next para preservar o arquivo original.
 */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/images/oksae-symbol.webp"
      alt=""
      width={100}
      height={100}
      unoptimized
      className={className}
      aria-hidden="true"
    />
  );
}
