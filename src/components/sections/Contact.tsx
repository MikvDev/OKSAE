import Button from "@/components/ui/Button";
import Reveal from "@/components/ui/Reveal";
import { site } from "@/data/site";

export default function Contact() {
  return (
    <section
      id="contato"
      className="bg-ivory py-[var(--space-32)] text-graphite"
    >
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <Reveal className="grid gap-10 border-t border-mineral/30 pt-8 md:grid-cols-12 md:items-end">
          <div className="flex flex-col gap-6 md:col-span-8">
            <p className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral">
              Contato
            </p>
            <h2 className="text-[length:var(--text-h1)]">
              Vamos criar algo interessante?
            </h2>
          </div>

          <div className="flex flex-col items-start gap-6 md:col-span-4 md:items-end">
            <p className="max-w-xs text-mineral md:text-right">
              Tem um projeto em mente? Vamos conversar.
            </p>
            <Button href={site.contactUrl} variant="primary">
              Iniciar uma conversa
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
