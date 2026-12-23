import Card from "@/components/ui/Card";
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

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {services.map((service, index) => (
            <Reveal key={service.title} delay={index * 120}>
              <Card tone="graphite" className="flex h-full flex-col gap-8">
                <service.icon aria-hidden="true" strokeWidth={1.5} className="h-9 w-9 text-sage" />
                <h3 className="text-[length:var(--text-h3)]">{service.title}</h3>
                <ul className="mt-auto flex flex-col gap-3 text-ivory/70">
                  {service.items.map((item) => (
                    <li key={item} className="flex items-center gap-3">
                      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-sage" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
