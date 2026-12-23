import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { services } from "@/data/services";

export default function Services() {
  return (
    <section id="servicos" className="relative overflow-hidden bg-[#090b0a] py-28 text-ivory md:py-40">
      <div aria-hidden="true" className="services-orb" />
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="mb-5 font-label text-[var(--text-micro)] uppercase tracking-[.2em] text-sage">03 / Como podemos ajudar</p>
            <SectionHeading eyebrow="" title="Boas ideias merecem crescer." description="Do primeiro esboço à experiência final, construímos cada etapa com intenção." />
          </div>
          <div className="md:col-span-6 md:col-start-7">
            <ul className="border-t border-ivory/20">
              {services.map((service, index) => (
                <li key={service.title} className="border-b border-ivory/20">
                  <Reveal delay={index * 100}>
                    <div className="group flex items-start justify-between gap-6 py-7">
                      <div>
                        <div className="mb-3 font-label text-[10px] tracking-[.2em] text-sage">0{index + 1}</div>
                        <h3 className="text-2xl tracking-tight">{service.title}</h3>
                        <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory/50">{service.items.join(" · ")}</p>
                      </div>
                      <ArrowUpRight aria-hidden="true" className="mt-2 h-5 w-5 shrink-0 text-ivory/40 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-sage" />
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
