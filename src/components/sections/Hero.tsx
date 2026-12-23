import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { site } from "@/data/site";

export default function Hero() {
  return (
    <section
      id="topo"
      className="hero relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#050605] text-ivory"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center opacity-30"
        style={{ backgroundImage: "url('/video/forest-poster.jpg')" }}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#050605_0%,rgb(5_6_5/.88)_48%,rgb(5_6_5/.38)_100%),linear-gradient(0deg,#050605_0%,transparent_65%)]" />
      <div aria-hidden="true" className="hero-orb hero-orb--green" />
      <div aria-hidden="true" className="hero-orb hero-orb--blue" />

      <div className="mx-auto flex w-full max-w-[var(--container-width)] flex-1 flex-col justify-center px-[var(--page-padding)] pb-24 pt-36">
        <div className="max-w-5xl">
          <p className="mb-8 flex items-center gap-3 font-label text-[var(--text-micro)] uppercase tracking-[0.22em] text-sage">
            <span className="h-px w-8 bg-sage" />
            Estúdio independente · Design & tecnologia
          </p>
          <h1 className="max-w-4xl text-[clamp(3rem,7vw,6.5rem)] font-medium leading-[.91] tracking-[-.075em]">
            Digital, com
            <br />
            <span className="font-editorial font-normal italic text-[#b4c09a]">raízes.</span>
            <br />
            Feito para crescer.
          </h1>
          <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md text-base leading-relaxed text-ivory/65 md:text-lg">
              Design e desenvolvimento web para marcas que querem transformar boas ideias em experiências memoráveis.
            </p>
            <a
              href={site.contactUrl}
              className="group inline-flex w-fit items-center gap-3 rounded-full bg-[#505A3D] px-6 py-3.5 text-sm font-medium text-[#F1EFE5] transition-colors duration-200 hover:bg-[#414A32]"
            >
              Vamos conversar
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[var(--container-width)] items-center justify-between px-[var(--page-padding)] pb-8 text-[10px] uppercase tracking-[.2em] text-ivory/40">
        <span>Design que cria conexões</span>
        <a href="#sobre" className="flex items-center gap-2 transition-colors hover:text-ivory">
          Explore o estúdio <ArrowDownRight aria-hidden="true" className="h-4 w-4" />
        </a>
        <span className="hidden sm:block">01 — 06</span>
      </div>
    </section>
  );
}
