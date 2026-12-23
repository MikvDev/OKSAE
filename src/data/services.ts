import { PenTool, Code2, Sparkles, type LucideIcon } from "lucide-react";

export type Service = {
  title: string;
  icon: LucideIcon;
  items: string[];
  detail: string;
};

export const services: Service[] = [
  {
    title: "Web Design",
    icon: PenTool,
    items: [
      "UX/UI Design",
      "Design de interfaces",
      "Prototipação",
      "Design responsivo",
    ],
    detail: "Interfaces pensadas para guiar o olhar, com hierarquia clara, composição refinada e telas que se adaptam a qualquer dispositivo.",
  },
  {
    title: "Desenvolvimento Web",
    icon: Code2,
    items: [
      "Sites institucionais",
      "Landing pages",
      "Aplicações web",
      "Interfaces responsivas",
    ],
    detail: "Estruturas modulares e bem organizadas, com código limpo e fácil de manter, prontas para crescer junto com o seu negócio.",
  },
  {
    title: "Experiências Digitais",
    icon: Sparkles,
    items: [
      "Design systems",
      "Experiências interativas",
      "Otimização visual e funcional",
    ],
    detail: "Interações e movimentos que conectam marca e pessoas, com elementos visuais que respondem ao toque e à rolagem.",
  },
];
