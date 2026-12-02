import type { StaticImageData } from "next/image";
import datCommerce from "../../../../public/dat-commerce.png";
import datUi from "../../../../public/dat-ui.png";
import devPath from "../../../../public/dev-path.png";
import aureaEyeInstitute from "../../../../public/aurea-eye-institute.png";
import phiroRedesign from "../../../../public/phiro-redesign.png";
import halsteadGrLandpage from "../../../../public/halstead-gr-landpage.png";
import mlbbFaceit from "../../../../public/mlbb-faceit.png";
import homescopeSg from "../../../../public/homescope-sg.png";

export type ProjectId =
  | "dat-commerce"
  | "dat-ui"
  | "dev-path"
  | "aurea-eye-institute"
  | "phiro-redesign"
  | "halstead-gr-landpage"
  | "mlbb-faceit"
  | "homescope-sg";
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
    id: "dat-commerce",
    title: "Dat Commerce",
    image: datCommerce,
    technologies: [
      "Next.js 16",
      "TypeScript",
      "Spring Boot",
      "Java 21",
      "PostgreSQL",
      "Redis",
    ],
    website: "https://dat-commerce.vercel.app",
    repository: "https://github.com/LangPhan/dat-commerce",
  },
  {
    id: "dat-ui",
    title: "Dat UI",
    image: datUi,
    technologies: [
      "Next.js",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "Motion",
      "shadcn Registry",
    ],
    website: "https://dat-ui.vercel.app",
    repository: "https://github.com/LangPhan/dat-ui",
  },
  {
    id: "dev-path",
    title: "DevPath Studio",
    image: devPath,
    technologies: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "GSAP",
      "Motion",
    ],
    website: "https://dev-path-pied.vercel.app",
    repository: "https://github.com/LangPhan/dev-path",
  },
  {
    id: "aurea-eye-institute",
    title: "Aurea Eye Institute",
    image: aureaEyeInstitute,
    technologies: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Three.js",
      "GSAP",
      "Lenis",
    ],
    website: "https://aurea-eye-institute.vercel.app",
    repository: "https://github.com/LangPhan/aurea-eye-institute",
  },
  {
    id: "phiro-redesign",
    title: "Phiro",
    image: phiroRedesign,
    technologies: [
      "Next.js",
      "React 19",
      "TypeScript",
      "Three.js",
      "HTML5 Canvas",
      "Tailwind CSS",
    ],
    website: "https://phiro-redesign.vercel.app",
    repository: "https://github.com/LangPhan/phiro-redesign",
  },
  {
    id: "halstead-gr-landpage",
    title: "Halstead Group",
    image: halsteadGrLandpage,
    technologies: [
      "Next.js",
      "React 19",
      "TypeScript",
      "GSAP",
      "Motion",
      "Radix UI",
    ],
    website: "https://halstead-gr-landpage.vercel.app",
    repository: "https://github.com/LangPhan/halstead-gr-landpage",
  },
  {
    id: "mlbb-faceit",
    title: "Head to Glory",
    image: mlbbFaceit,
    technologies: [
      "React 19",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "Motion",
      "Express",
    ],
    website: "https://headtogloryfaceit.vercel.app",
    repository: "https://github.com/LangPhan/MLBB-FaceIT",
  },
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
];
