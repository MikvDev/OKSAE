import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import { site } from "@/data/site";

export default function Contact() {
  return (
    <section id="contato" className="relative overflow-hidden bg-[#0b0d0b] py-32 text-ivory md:py-44">
      <div aria-hidden="true" className="contact-orb" />
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <Reveal className="relative z-10">
          <p className="mb-7 font-label text-[var(--text-micro)] uppercase tracking-[.2em] text-sage">05 / Próximo passo</p>
          <div className="grid gap-12 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <h2 className="max-w-4xl text-[clamp(3rem,7vw,6.5rem)] leading-[.96] tracking-[-.07em]">
                Vamos fazer uma ideia <span className="font-editorial font-normal italic text-sage">florescer?</span>
              </h2>
            </div>
            <div className="md:col-span-4">
              <p className="mb-7 max-w-xs text-sm leading-relaxed text-ivory/55">Conte um pouco sobre o que você está imaginando. O primeiro passo começa com uma conversa.</p>
              <a href={site.contactUrl} className="group inline-flex items-center gap-3 rounded-full bg-[#505A3D] px-6 py-3.5 text-sm font-medium text-[#F1EFE5] transition-colors duration-200 hover:bg-[#414A32]">
                Iniciar uma conversa <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
