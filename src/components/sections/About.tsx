import Reveal from "@/components/ui/Reveal";

export default function About() {
  return (
    <section id="sobre" className="relative overflow-hidden bg-[#080a08] py-32 text-ivory md:py-44">
      <div aria-hidden="true" className="about-glow" />
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="grid gap-12 md:grid-cols-12 md:items-center">
          <div className="md:col-span-5">
            <p className="mb-7 font-label text-[var(--text-micro)] uppercase tracking-[.2em] text-sage">01 / O que é a OKSAE?</p>
            <Reveal>
              <h2 className="text-[clamp(2.5rem,5vw,4.75rem)] font-medium leading-[1.02] tracking-[-.06em]">
                Forma, função
                <br />
                <span className="font-editorial font-normal italic text-sage">e intenção.</span>
              </h2>
            </Reveal>
          </div>
          <div className="md:col-span-6 md:col-start-7">
            <Reveal delay={120}>
              <p className="max-w-xl text-lg leading-relaxed text-ivory/65">
                A OKSAE é um estúdio independente de design e desenvolvimento web. Unimos pensamento estratégico, sensibilidade visual e tecnologia para criar experiências digitais claras, úteis e cheias de personalidade.
              </p>
              <div className="mt-12 grid grid-cols-2 gap-4">
                <div className="rounded-full border border-ivory/20 px-5 py-7 text-center text-sm text-ivory/75">
                  Design com propósito
                </div>
                <div className="rounded-full border border-ivory/20 px-5 py-7 text-center text-sm text-ivory/75">
                  Tecnologia cuidadosa
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
