import Image from "next/image";

export default function Hero() {
  return (
    <section
      id="topo"
      className="hero relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#050605] text-ivory"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-[-7%] z-0 flex w-[66%] items-center justify-center">
        <Image
          src="/images/oksae-organic-glass.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 66vw"
          className="object-contain object-center"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(90deg,#050605_0%,rgb(5_6_5/.97)_30%,rgb(5_6_5/.76)_56%,rgb(5_6_5/.12)_100%),linear-gradient(0deg,#050605_0%,transparent_55%)]"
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
