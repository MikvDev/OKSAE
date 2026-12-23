export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <img
      src="/images/oksae-symbol.png"
      alt="Símbolo da OKSAE"
      width={100}
      height={100}
      className={className}
      decoding="async"
    />
  );
}
