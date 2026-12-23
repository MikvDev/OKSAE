import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { projects } from "@/data/projects";

export default function Projects() {
  return (
    <section id="projetos" className="bg-ivory py-[var(--space-32)] text-graphite">
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <SectionHeading
          eyebrow="Projetos"
          title="Trabalhos selecionados"
        />

        <div className="mt-16 flex flex-col gap-16">
          {projects.map((project, index) => {
            const reversed = index % 2 === 1;
            return (
              <Reveal key={project.name}>
                <article
                  className={`grid items-center gap-10 md:grid-cols-12 ${reversed ? "md:[&>div:first-child]:order-2" : ""}`}
                >
                  <div className="flex aspect-[4/3] items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-mineral/50 bg-[#e8e4d8] md:col-span-7">
                    <span className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral">
                      Imagem do projeto
                    </span>
                  </div>

                  <div className="flex flex-col gap-5 md:col-span-5">
                    <div className="flex items-center gap-3">
                      <span className="font-label text-[var(--text-micro)] text-mineral">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="font-label text-[var(--text-micro)] uppercase tracking-[0.14em] text-mineral">
                        {project.category}
                      </span>
                      {project.placeholder && (
                        <span className="rounded-full border border-terracotta px-2 py-0.5 font-label text-[10px] uppercase tracking-wider text-terracotta">
                          Placeholder
                        </span>
                      )}
                    </div>

                    <h3 className="text-[length:var(--text-h3)]">{project.name}</h3>
                    <p className="text-mineral">{project.description}</p>

                    {project.technologies && project.technologies.length > 0 && (
                      <p className="font-label text-[var(--text-small)] text-mineral">
                        {project.technologies.join(" · ")}
                      </p>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
