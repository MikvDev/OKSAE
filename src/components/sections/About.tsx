import Reveal from "@/components/ui/Reveal";

export default function About() {
  return (
    <section
      id="sobre"
      className="bg-ivory py-[var(--space-32)] text-graphite"
    >
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="grid gap-12 border-t border-mineral/30 pt-8 md:grid-cols-12">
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

            <div className="mt-12 grid gap-10 md:grid-cols-2 md:items-end">
              <p className="max-w-xl text-mineral">
                Somos um estúdio independente de design e desenvolvimento web. A
                natureza inspira a nossa forma de compor, a tecnologia orienta a
                precisão, e o design dá expressão a cada detalhe.
              </p>

              <div
                aria-hidden="true"
                className="flex aspect-[4/5] items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-mineral/50 bg-[#e8e4d8]"
              >
                <span className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral">
                  Foto da equipe
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
