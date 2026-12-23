import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { services } from "@/data/services";

export default function Services() {
  return (
    <section id="servicos" className="bg-graphite py-[var(--space-32)] text-ivory">
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <SectionHeading
          eyebrow="Serviços"
          title="O que fazemos"
          description="Da primeira ideia à publicação, cuidamos da forma e da funcionalidade."
        />

        <ul className="mt-16 grid border-t border-ivory/15 md:grid-cols-3">
          {services.map((service, index) => (
            <li
              key={service.title}
              className="border-b border-ivory/15 md:border-b-0 md:border-l md:first:border-l-0"
            >
              <Reveal delay={index * 120} className="flex h-full flex-col gap-8 py-10 md:px-8 md:first:pl-0">
                <div className="flex items-start justify-between">
                  <service.icon aria-hidden="true" strokeWidth={1.5} className="h-8 w-8 text-sage" />
                  <span className="font-label text-[var(--text-micro)] text-ivory/50">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3 className="text-[length:var(--text-h3)]">{service.title}</h3>

                <ul className="mt-auto flex flex-col text-ivory/70">
                  {service.items.map((item) => (
                    <li key={item} className="border-t border-ivory/10 py-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
