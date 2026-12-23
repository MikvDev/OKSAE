import LogoAnimada from "./LogoAnimada";

/**
 * Símbolo da marca: a árvore dentro do círculo.
 *
 * Cor — usa o verde da própria marca (#7d8a50) em vez de herdar `currentColor`.
 * Os dois chamadores passam `text-sage` (--color-sage #a4aa91); sobre o marfim da
 * página (#f1eee5) isso dá 2.07:1, abaixo do mínimo de 3:1 da WCAG 1.4.11 para
 * elementos gráficos. O verde da marca dá 3.22:1 sobre o marfim e 4.07:1 sobre o
 * grafite do rodapé (#222722) — passa nos dois fundos em que o símbolo aparece.
 *
 * Tamanho — continua vindo do `className` do chamador (h-7 w-7). O viewBox
 * acompanha a arte, então o símbolo preenche a caixa sem sobra morta.
 */
export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <LogoAnimada
      color="#7d8a50"
      size={28}
      duration={0.9}
      name="OKSAE"
      className={className}
      showName={false}
    />
  );
}
