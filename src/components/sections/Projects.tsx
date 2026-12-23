import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import { projects, type Project } from "@/data/projects";

const visualVariants = ["project-art--one", "project-art--two", "project-art--three"];

/** Composição visual padrão de cada card, com acabamento translúcido. */
function ProjectVisual({ index }: { index: number }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="absolute h-[58%] w-[56%] rounded-2xl border border-ivory/25 bg-ivory/[0.12] shadow-[0_18px_40px_rgb(20_24_16/.22)] backdrop-blur-sm transition-transform duration-700 group-hover:scale-[1.04]" style={{ transform: `translate(${index * -6}%, -6%)` }} />
      <div className="absolute h-[34%] w-[30%] translate-x-[26%] translate-y-[18%] rounded-full bg-sage/50 blur-[1px] transition-transform duration-700 group-hover:scale-[1.04]" />
    </div>
  );
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const number = String(index + 1).padStart(2, "0");
  const content = (
    <>
      <div
        className={`project-art ${visualVariants[index % visualVariants.length]} ${index === 0 ? "aspect-[4/5]" : "aspect-[4/3]"} relative flex w-full overflow-hidden rounded-sm transition-[filter] duration-500 group-hover:brightness-[0.94]`}
      >
        {project.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={project.image} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
        ) : (
          <ProjectVisual index={index} />
        )}
      </div>
      <div className="flex items-start justify-between gap-4 pt-5">
        <div>
          <p className="font-label text-[10px] uppercase tracking-[.2em] text-sage">
            Projeto {number} · {project.projectType}
          </p>
          <h3 className="mt-2 text-lg">{project.name}</h3>
          <p className="mt-1 text-sm text-ivory/55">{project.category}</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory/65">{project.description}</p>
          <p className="mt-3 text-xs text-ivory/50">{project.specialties.join(" · ")}</p>
        </div>
        {project.caseStudyUrl && (
          <ArrowUpRight
            aria-hidden="true"
            className="mt-1 h-5 w-5 shrink-0 text-sage transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        )}
      </div>
    </>
  );

  return (
    <article className="group">
      {project.caseStudyUrl ? (
        <a href={project.caseStudyUrl} className="block">
          {content}
        </a>
      ) : (
        <div>{content}</div>
      )}
    </article>
  );
}

export default function Projects() {
  return (
    <section id="projetos" className="bg-graphite py-28 text-ivory md:py-40">
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <h2 className="text-[length:var(--text-h2)]">Ideias que ganharam forma.</h2>
          <p className="max-w-sm text-sm leading-relaxed text-ivory/50">
            Cada projeto nasce de uma identidade, uma intenção e uma experiência que merece ser construída.
          </p>
        </div>

        <div className="mt-14 grid gap-10 md:grid-cols-12 md:gap-5">
          {projects.slice(0, 1).map((project) => (
            <Reveal key={project.id} className="md:col-span-7">
              <ProjectCard project={project} index={0} />
            </Reveal>
          ))}
          <div className="flex flex-col gap-10 md:col-span-5 md:gap-5">
            {projects.slice(1).map((project, index) => (
              <Reveal key={project.id} delay={(index + 1) * 100}>
                <ProjectCard project={project} index={index + 1} />
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
