import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { processSteps } from "@/data/process";

export default function Process() {
  return (
    <section id="processo" className="bg-graphite py-[var(--space-32)] text-ivory">
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <SectionHeading eyebrow="Processo" title="Como trabalhamos" />

        <ol className="relative mt-16 grid gap-12 md:grid-cols-4 md:gap-6">
          {/* Linha que conecta as etapas (apenas desktop) */}
          <span
            aria-hidden="true"
            className="absolute left-0 right-0 top-5 hidden h-px bg-ivory/15 md:block"
          />

          {processSteps.map((step, index) => (
            <li key={step.number} className="relative list-none md:pr-6">
              <Reveal delay={index * 120} className="flex flex-col gap-4">
                <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-sage bg-graphite font-label text-[var(--text-small)] text-sage">
                  {step.number}
                </span>
                <h3 className="mt-2 text-[length:var(--text-h3)]">{step.title}</h3>
                <p className="text-ivory/65">{step.description}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
