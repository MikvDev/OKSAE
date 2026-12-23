export type ProcessStep = {
  number: string;
  title: string;
  description: string;
};

export const processSteps: ProcessStep[] = [
  {
    number: "01",
    title: "Descoberta",
    description: "Entender o problema e os objetivos.",
  },
  {
    number: "02",
    title: "Direção",
    description: "Estabelecer conceito, estrutura e identidade visual.",
  },
  {
    number: "03",
    title: "Desenvolvimento",
    description: "Transformar o projeto em uma experiência funcional.",
  },
  {
    number: "04",
    title: "Entrega",
    description: "Testar, otimizar e publicar.",
  },
];
