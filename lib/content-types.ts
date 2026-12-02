import type { DeskCopy } from "../app/[lang]/components/Desk/desk-copy";
import type { Locale } from "../i18n-config";

export type SiteConfig = {
  name: string;
  role: string;
  email: string;
  url: string;
  githubUrl: string;
  githubLabel: string;
  dailyDevUrl: string;
  dailyDevCardUrl: string;
  portrait: string;
  portraitWidth: number;
  portraitHeight: number;
};

export type ProjectConfig = {
  id: string;
  title: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  technologies: string[];
  website?: string;
  repository?: string;
  video?: string;
  featured: boolean;
};

export type ProjectLocaleCopy = {
  category: string;
  summary: string;
  problem: string;
  scope: string;
  contribution: string;
  role: string;
};

export type SkillItem = {
  title: string;
  tools: string;
  project: string;
  evidence: string;
};

export type DictionaryData = {
  meta: {
    title: string;
    description: string;
  };
  navbar: {
    home: string;
    navigation: string;
    projects: string;
    about: string;
    contact: string;
    language: string;
    skip: string;
    theme: {
      light: string;
      dark: string;
    };
  };
  hero: {
    eyebrow: string;
    description: string;
    projects: string;
    contact: string;
    portrait: string;
    explore: string;
  };
  profile: {
    eyebrow: string;
    title: string;
    intro: string;
    evidence: string;
    skills: SkillItem[];
  };
  projects: {
    eyebrow: string;
    title: string;
    intro: string;
    featured: string;
    more: string;
    details: string;
    visit: string;
    external: string;
    tech: string;
    problem: string;
    scope: string;
    contribution: string;
    preview: string;
    items: Record<string, ProjectLocaleCopy>;
    repository: string;
    video: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    description: string;
    hint: string;
  };
  footer: {
    top: string;
  };
};

export type PortfolioData = {
  site: SiteConfig;
  projects: ProjectConfig[];
  deskCopy: Record<Locale, DeskCopy>;
};

export type FullCmsData = {
  portfolio: PortfolioData;
  dictionaries: Record<Locale, DictionaryData>;
};
