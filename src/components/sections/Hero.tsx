import { site } from "@/data/site";

export default function Hero() {
  return (
    <section
      id="topo"
      className="hero relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#050605] text-ivory"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 z-0 flex w-full items-center justify-center md:right-[2%] md:w-[58%]"
      >
        <img
          src="/images/oksae-organic-core.svg"
          alt=""
          width="1400"
          height="788"
          fetchPriority="high"
          decoding="async"
          className="h-auto w-[min(100%,760px)] object-contain opacity-75 md:opacity-95"
        />
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] bg-[linear-gradient(90deg,#050605_0%,rgb(5_6_5/.96)_28%,rgb(5_6_5/.72)_54%,rgb(5_6_5/.12)_100%),linear-gradient(0deg,#050605_0%,transparent_55%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[var(--container-width)] flex-1 flex-col justify-center px-[var(--page-padding)] pb-24 pt-36">
        <div className="max-w-5xl">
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
          </div>
        </div>
      </div>
    </section>
  );
}
