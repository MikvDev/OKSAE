/**
 * Projetos do portfólio da OKSAE.
 *
 * Para adicionar um trabalho, inclua um item em `projects`.
 * - `projectType` aceita apenas: "PROJETO CONCEITUAL", "PROJETO AUTORAL" ou "PROJETO PARA CLIENTE".
 * - `caseStudyUrl` é opcional. Sem ele, o card não vira link.
 * - `image` é opcional. Sem ele, o card usa a composição visual padrão.
 *
 * Os itens abaixo são MODELOS vazios. Não representam clientes, resultados
 * nem depoimentos. Substitua pelos projetos reais quando forem publicados.
 */
export type ProjectType =
  | "PROJETO CONCEITUAL"
  | "PROJETO AUTORAL"
  | "PROJETO PARA CLIENTE";

export type Project = {
  id: string;
  name: string;
  category: string;
  projectType: ProjectType;
  description: string;
  specialties: string[];
  image?: string;
  caseStudyUrl?: string;
};

export const projects: Project[] = [
  {
    id: "projeto-01",
    name: "Nome do projeto",
    category: "Categoria ou segmento",
    projectType: "PROJETO CONCEITUAL",
    description: "Descrição breve da proposta da marca.",
    specialties: ["Especialidade"],
  },
  {
    id: "projeto-02",
    name: "Nome do projeto",
    category: "Categoria ou segmento",
    projectType: "PROJETO AUTORAL",
    description: "Descrição breve da proposta da marca.",
    specialties: ["Especialidade"],
  },
  {
    id: "projeto-03",
    name: "Nome do projeto",
    category: "Categoria ou segmento",
    projectType: "PROJETO PARA CLIENTE",
    description: "Descrição breve da proposta da marca.",
    specialties: ["Especialidade"],
  },
];
