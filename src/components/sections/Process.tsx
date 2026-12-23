import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { processSteps } from "@/data/process";

export default function Process() {
  return (
    <section id="processo" className="bg-[#050605] py-28 text-ivory md:py-36">
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-5 font-label text-[var(--text-micro)] uppercase tracking-[.2em] text-sage">04 / Nosso processo</p>
            <SectionHeading eyebrow="" title="Simples por natureza." />
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-ivory/50">Um caminho colaborativo, transparente e pensado para chegar ao que realmente importa.</p>
        </div>
        <ol className="mt-16 grid gap-10 border-t border-ivory/20 pt-7 sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((step, index) => (
            <li key={step.number}>
              <Reveal delay={index * 90} className="flex h-full flex-col">
                <span className="font-label text-xs text-sage">{step.number} <span className="text-ivory/25">/ 04</span></span>
                <h3 className="mt-9 text-2xl">{step.title}</h3>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory/50">{step.description}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
