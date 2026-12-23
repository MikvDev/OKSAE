import Reveal from "@/components/ui/Reveal";

export default function About() {
  return (
    <section id="sobre" className="relative overflow-hidden bg-graphite py-32 text-ivory md:py-44">
      <div aria-hidden="true" className="about-glow" />
      {/* Metade esquerda do símbolo da marca, como marca d'água atrás da seção. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-[-14%] top-1/2 z-0 w-[min(80vw,760px)] -translate-y-1/2 opacity-[0.1] [clip-path:inset(0_50%_0_0)] md:left-[-8%]"
      />
      <div className="relative z-10 mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="grid gap-12 md:grid-cols-12 md:items-center">
          <div className="md:col-span-5">
            
            <Reveal>
              <h2 className="text-[clamp(2.5rem,5vw,4.75rem)] font-medium leading-[1.02] tracking-[-.06em]">
                O que é a OKSAE?
              </h2>
            </Reveal>
          </div>
          <div className="md:col-span-6 md:col-start-7">
            <Reveal delay={120}>
              <p className="max-w-xl text-lg leading-relaxed text-ivory/65">
                A OKSAE é um estúdio independente de design e desenvolvimento web. Unimos pensamento estratégico, sensibilidade visual e tecnologia para criar experiências digitais claras, úteis e cheias de personalidade.
              </p>
             
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
