import Reveal from "@/components/ui/Reveal";

export default function About() {
  return (
    <section
      id="sobre"
      className="bg-ivory py-[var(--space-32)] text-graphite"
    >
      <div className="mx-auto grid max-w-[var(--container-width)] gap-12 px-[var(--page-padding)] md:grid-cols-12">
        <p className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral md:col-span-3">
          Sobre
        </p>

        <Reveal className="md:col-span-9">
          <p className="font-editorial text-[length:var(--text-h2)] leading-[1.15] text-graphite">
            Não construímos apenas interfaces.{" "}
            <span className="italic text-mineral">
              Criamos experiências digitais que conectam forma, função e
              propósito.
            </span>
          </p>

          <div className="mt-10 flex max-w-xl flex-col gap-5 text-mineral">
            <p>
              Somos um estúdio independente de design e desenvolvimento web. A
              natureza inspira a nossa forma de compor, a tecnologia orienta a
              precisão, e o design dá expressão a cada detalhe.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
