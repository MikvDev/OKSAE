import ButtonAnimatedGradient from "@/components/ui/ButtonAnimatedGradient";
import Reveal from "@/components/ui/Reveal";
import { site } from "@/data/site";

export default function Contact() {
  return (
    <section id="contato" className="relative overflow-hidden bg-graphite py-32 text-ivory md:py-44">
      <div aria-hidden="true" className="contact-orb" />
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <Reveal className="relative z-10">
          
          <div className="grid gap-12 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <h2 className="max-w-4xl text-[clamp(3rem,7vw,6.5rem)] leading-[.96] tracking-[-.07em]">
                Vamos fazer uma ideia <span className="font-editorial font-normal italic text-sage">florescer?</span>
              </h2>
            </div>
            <div className="md:col-span-4">
              <p className="mb-7 max-w-xs text-sm leading-relaxed text-ivory/55">Conte um pouco sobre o que você está imaginando. O primeiro passo começa com uma conversa.</p>
              <ButtonAnimatedGradient href={site.contactUrl} label="Iniciar uma conversa" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
