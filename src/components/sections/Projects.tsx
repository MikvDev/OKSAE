import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { projects } from "@/data/projects";

const artStyles = ["project-art--one", "project-art--two", "project-art--three"];

export default function Projects() {
  return (
    <section id="projetos" className="bg-[#050605] py-28 text-ivory md:py-40">
      <div className="mx-auto max-w-[var(--container-width)] px-[var(--page-padding)]">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-5 font-label text-[var(--text-micro)] uppercase tracking-[.2em] text-sage">02 / Explorações</p>
            <SectionHeading eyebrow="" title="Projetos em construção" />
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-ivory/50">
            Um espaço para ideias, experiências e trabalhos que estão tomando forma.
          </p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-12 md:auto-rows-[minmax(190px,1fr)]">
          {projects.map((project, index) => (
            <Reveal key={project.name} delay={index * 100} className={index === 0 ? "md:col-span-7 md:row-span-2" : "md:col-span-5"}>
              <article className="group h-full">
                <div className={`project-art ${artStyles[index % artStyles.length]} relative flex min-h-[250px] h-full items-center justify-center overflow-hidden rounded-sm p-8 md:min-h-[300px]`}>
                  <div aria-hidden="true" className="project-art__grain" />
                  {index === 0 ? (
                    <div className="relative z-10 flex h-64 w-44 -rotate-6 flex-col rounded-[2rem] border border-white/40 bg-[#111b17] p-3 shadow-2xl transition-transform duration-700 group-hover:-rotate-2 group-hover:scale-105">
                      <div className="mb-4 h-2 w-12 self-center rounded-full bg-white/20" />
                      <div className="font-label text-[9px] text-white/55">OKSAE / DIGITAL</div>
                      <div className="mt-auto font-editorial text-3xl italic leading-none text-white">Ideas<br />take root.</div>
                      <div className="mt-5 h-16 rounded-xl border border-white/15 bg-white/10" />
                    </div>
                  ) : index === 1 ? (
                    <div className="relative z-10 w-full max-w-sm -rotate-3 border border-white/20 bg-[#151a16] p-5 shadow-2xl transition-transform duration-700 group-hover:rotate-0">
                      <div className="flex justify-between text-[9px] uppercase tracking-widest text-white/50"><span>Digital presence</span><span>2026</span></div>
                      <div className="mt-10 font-editorial text-4xl italic text-white">A quieter<br />kind of bold.</div>
                      <div className="mt-8 h-px bg-white/20" />
                      <div className="mt-3 flex justify-between text-[9px] text-white/50"><span>Concept / 02</span><span>Explore ↗</span></div>
                    </div>
                  ) : (
                    <div className="relative z-10 flex items-center justify-center transition-transform duration-700 group-hover:scale-110">
                      <div className="h-40 w-40 rounded-full border border-white/50" />
                      <div className="absolute h-32 w-32 rounded-full bg-[#b2c79a]/80 blur-[1px]" />
                      <div className="absolute h-24 w-24 translate-x-12 translate-y-8 rounded-full bg-[#3430a8]/90 mix-blend-screen blur-sm" />
                    </div>
                  )}
                  <span className="absolute bottom-5 left-5 z-10 font-label text-[10px] uppercase tracking-[.2em] text-white/65">Estudo visual · {String(index + 1).padStart(2, "0")}</span>
                </div>
                <div className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <h3 className="text-lg">{project.name}</h3>
                    <p className="mt-1 text-sm text-ivory/45">{project.description}</p>
                  </div>
                  <ArrowUpRight aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-sage transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                </div>
              </article>
            </Reveal>
          ))}
        </div>
        <p className="mt-10 text-xs text-ivory/35">Os cards acima são estudos visuais e placeholders — não representam projetos entregues.</p>
      </div>
    </section>
  );
}
