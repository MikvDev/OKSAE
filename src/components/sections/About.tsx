import Reveal from "@/components/ui/Reveal";
import AboutModel from "@/components/ui/AboutModel";

export default function About() {
  return (
    <section id="sobre" className="relative overflow-hidden bg-graphite py-32 text-ivory md:py-44">
      <div aria-hidden="true" className="about-glow" />
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="grid gap-12 md:grid-cols-12 md:items-center">
          <div className="md:col-span-5">
            
            <Reveal>
              <h2 className="text-[clamp(2.5rem,5vw,4.75rem)] font-medium leading-[1.02] tracking-[-.06em]">
                O que é a OKSAE?
              </h2>
            </Reveal>
            <Reveal delay={200}>
              <AboutModel className="mt-12" />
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
