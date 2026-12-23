export default function Hero() {
  return (
    <section
      id="topo"
      className="hero relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-graphite text-ivory"
    >
      {/* Fundo em vídeo. Com prefers-reduced-motion, o CSS troca por um poster estático. */}
      <video
        className="hero-video absolute inset-0 -z-10 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster="/video/forest-poster.jpg"
        aria-hidden="true"
        tabIndex={-1}
      >
        <source src="/video/forest.webm" type="video/webm" />
        <source src="/video/forest.mp4" type="video/mp4" />
      </video>

      {/* Véu e degradê para garantir contraste do texto sobre a floresta */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-graphite via-graphite/50 to-graphite/30"
      />

      <div className="mx-auto w-full max-w-[var(--container-width)] px-[var(--page-padding)] pb-28 pt-40">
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
