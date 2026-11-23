import type { StaticImageData } from "next/image";
import homescopeSg from "../../../../public/homescope-sg.png";
import nexopsControl from "../../../../public/nexops-control.png";
import learnFePath from "../../../../public/learn-fe-path.png";
import richard from "../../../../public/richard.png";
import shoe from "../../../../public/shoeAI.png";
import marketplace from "../../../../public/appstore.png";

export type ProjectId =
  | "homescope-sg"
  | "nexops-control"
  | "learn-fe-path"
  | "richard"
  | "ai-shoe"
  | "app-marketplace";
export type PortfolioProject = {
  id: ProjectId;
  title: string;
  image: StaticImageData;
  technologies: readonly string[];
  website?: string;
  repository?: string;
  video?: string;
};

// Only publish links already supplied with the portfolio. Do not infer repositories.
export const projects: readonly PortfolioProject[] = [
  {
    id: "homescope-sg",
    title: "HomeScope SG",
    image: homescopeSg,
    technologies: [
      "Next.js",
      "TypeScript",
      "TanStack Query",
      "PHP",
      "MySQL",
      "Redis",
    ],
    website: "https://homescope-sg.vercel.app",
    repository: "https://github.com/LangPhan/homescope-sg",
  },
  {
    id: "nexops-control",
    title: "NexOps Control",
    image: nexopsControl,
    technologies: [
      "React 18",
      "TypeScript",
      "TanStack Query",
      "Vite",
      "SVG",
      "HTML5 Canvas",
    ],
    website: "https://nexops-control.vercel.app",
    repository: "https://github.com/LangPhan/nexops-control",
  },
  {
    id: "learn-fe-path",
    title: "FE System Design",
    image: learnFePath,
    technologies: [
      "React 19",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "CodeMirror",
      "Vitest",
    ],
    website: "https://learn-fe-path.vercel.app",
    repository: "https://github.com/LangPhan/learn-fe-path",
  },
  {
    id: "richard",
    title: "Richard Tran Copywriter",
    image: richard,
    technologies: ["WordPress"],
  },
  {
    id: "ai-shoe",
    title: "AI E-shoes Shop",
    image: shoe,
    technologies: [
      "React",
      "Tailwind CSS",
      "shadcn/ui",
      "TanStack Query",
      "Zustand",
      "React Router",
    ],
    repository: "https://github.com/LangPhan/shoestoreFE",
    video: "https://youtu.be/-g7RMQeTOeA",
  },
  {
    id: "app-marketplace",
    title: "App & Game Marketplace",
    image: marketplace,
    technologies: ["PHP", "MySQL", "HTML", "CSS", "Bootstrap"],
  },
];
