import ShaderBackground from "@/components/ui/ShaderBackground";

export default function Hero() {
  return (
    <section
      id="topo"
      className="hero relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-graphite text-ivory"
    >
      {/* Fundo animado em WebGL (shader) no lugar do vídeo. */}
      <ShaderBackground className="absolute inset-0 -z-10 h-full w-full" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-graphite/90 via-graphite/40 to-graphite/15"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[var(--container-width)] flex-col items-center px-[var(--page-padding)] pb-28 pt-40 text-center">
        <h1 className="max-w-4xl text-[length:var(--text-display)]">
          Digital experiences,{" "}
          <span className="font-editorial font-normal italic text-sage">
            thoughtfully
          </span>{" "}
          made.
        </h1>

        <p className="mt-6 max-w-xl text-[1.0625rem] text-ivory/80">
          Design, desenvolvimento e experiências digitais com propósito.
        </p>
      </div>
    </section>
  );
}
