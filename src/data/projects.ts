/**
 * Projetos do estúdio.
 *
 * Os itens abaixo são PLACEHOLDERS. Não representam trabalhos reais.
 * Substitua por projetos verdadeiros (com imagem, link e tecnologias)
 * e remova o campo `placeholder` quando isso acontecer.
 */
export type Project = {
  name: string;
  category: string;
  description: string;
  technologies?: string[];
  href?: string;
  image?: string;
  placeholder: boolean;
};

export const projects: Project[] = [
  {
    name: "Projeto em breve 01",
    category: "Categoria",
    description: "Descrição curta do projeto.",
    technologies: [],
    placeholder: true,
  },
  {
    name: "Projeto em breve 02",
    category: "Categoria",
    description: "Descrição curta do projeto.",
    technologies: [],
    placeholder: true,
  },
  {
    name: "Projeto em breve 03",
    category: "Categoria",
    description: "Descrição curta do projeto.",
    technologies: [],
    placeholder: true,
  },
];
