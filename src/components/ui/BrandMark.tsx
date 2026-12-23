/**
 * Símbolo oficial da OKSAE.
 * Usa uma tag img nativa para servir o arquivo público diretamente,
 * sem passar pelo componente/otimizador de imagens do Next.js.
 */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <img
      src="/images/oksae-symbol.webp"
      alt="Símbolo da OKSAE"
      width={100}
      height={100}
      className={className}
      decoding="async"
    />
  );
}
