import Button from "@/components/ui/Button";
import Reveal from "@/components/ui/Reveal";
import { site } from "@/data/site";

export default function Contact() {
  return (
    <section
      id="contato"
      className="bg-ivory py-[var(--space-32)] text-graphite"
    >
      <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-[var(--page-padding)] text-center">
        <p className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral">
          Contato
        </p>
        <h2 className="text-[length:var(--text-h1)]">
          Vamos criar algo interessante?
        </h2>
        <p className="max-w-md text-mineral">
          Tem um projeto em mente? Vamos conversar.
        </p>
        <Button href={site.contactUrl} variant="primary" className="mt-4">
          Iniciar uma conversa
        </Button>
      </Reveal>
    </section>
  );
}
