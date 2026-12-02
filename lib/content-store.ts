import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { i18n, type Locale } from "../i18n-config";
import type {
  DictionaryData,
  FullCmsData,
  PortfolioData,
  ProjectConfig,
  ProjectLocaleCopy,
  SiteConfig,
  SkillItem,
} from "./content-types";
import type { DeskCopy } from "../app/[lang]/components/Desk/desk-copy";

type CacheEntry<T> = { mtimeMs: number; data: T };
const portfolioCache = new Map<string, CacheEntry<PortfolioData>>();
const dictionaryCache = new Map<string, CacheEntry<DictionaryData>>();

function getRootDir() {
  return process.cwd();
}

function getPortfolioFilePath() {
  if (process.env.CONTENT_DATA_DIR) {
    return path.join(process.env.CONTENT_DATA_DIR, "portfolio.json");
  }
  return path.join(getRootDir(), "data", "portfolio.json");
}

function getDictionaryFilePath(locale: Locale) {
  if (process.env.CONTENT_DICTIONARIES_DIR) {
    return path.join(process.env.CONTENT_DICTIONARIES_DIR, `${locale}.json`);
  }
  return path.join(getRootDir(), "dictionaries", `${locale}.json`);
}

async function readJsonCached<T>(
  filePath: string,
  cache: Map<string, CacheEntry<T>>,
): Promise<T> {
  const stat = await fs.stat(filePath);
  const cached = cache.get(filePath);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached.data;
  }
  const raw = await fs.readFile(filePath, "utf8");
  const data = JSON.parse(raw) as T;
  cache.set(filePath, { mtimeMs: stat.mtimeMs, data });
  return data;
}

async function writeJsonAtomic(filePath: string, payload: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const serialized = JSON.stringify(payload, null, 2) + "\n";
  const tmpPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  try {
    await fs.writeFile(tmpPath, serialized, "utf8");
    try {
      await fs.rename(tmpPath, filePath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "EPERM" || code === "EXDEV" || code === "EACCES") {
        await fs.writeFile(filePath, serialized, "utf8");
        await fs.unlink(tmpPath).catch(() => {});
      } else {
        throw err;
      }
    }
  } catch (err) {
    await fs.unlink(tmpPath).catch(() => {});
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new Error(
        `Không thể ghi file nội dung (${code}). Hệ thống tệp hiện tại có thể chỉ đọc.`,
      );
    }
    throw err;
  }
}

export async function getPortfolioData(): Promise<PortfolioData> {
  return readJsonCached<PortfolioData>(getPortfolioFilePath(), portfolioCache);
}

export async function getLocaleDictionary(
  locale: Locale,
): Promise<DictionaryData> {
  const target = i18n.locales.includes(locale) ? locale : i18n.defaultLocale;
  return readJsonCached<DictionaryData>(
    getDictionaryFilePath(target),
    dictionaryCache,
  );
}

export async function getFullCmsData(): Promise<FullCmsData> {
  const [portfolio, en, vi, jp, kr] = await Promise.all([
    getPortfolioData(),
    getLocaleDictionary("en"),
    getLocaleDictionary("vi"),
    getLocaleDictionary("jp"),
    getLocaleDictionary("kr"),
  ]);
  return {
    portfolio,
    dictionaries: { en, vi, jp, kr },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Trường "${field}" không được để trống.`);
  }
  return value.trim();
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new Error(`Trường "${field}" phải là chuỗi văn bản.`);
  }
  return value;
}

function asPositiveInt(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  return fallback;
}

function assertSafeUrlOrPath(
  value: unknown,
  field: string,
  allowEmpty = false,
): string | undefined {
  if (value === undefined || value === null || value === "") {
    if (allowEmpty) return undefined;
    throw new Error(`Trường "${field}" không được để trống.`);
  }
  if (typeof value !== "string") {
    throw new Error(`Trường "${field}" phải là URL hoặc đường dẫn hợp lệ.`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    if (allowEmpty) return undefined;
    throw new Error(`Trường "${field}" không được để trống.`);
  }
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//")) {
      throw new Error(`Đường dẫn "${field}" không hợp lệ.`);
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(`URL "${field}" chỉ hỗ trợ http:// hoặc https://.`);
    }
    return trimmed;
  } catch {
    throw new Error(`URL "${field}" không hợp lệ.`);
  }
}

const DESK_COPY_KEYS: Array<keyof DeskCopy> = [
  "welcome",
  "deskCaption",
  "focus",
  "soundOn",
  "soundOff",
  "open",
  "back",
  "contents",
  "previous",
  "next",
  "close",
  "reading",
  "scene",
  "help",
  "pages",
  "about",
  "skills",
  "work",
  "more",
  "contact",
  "coverTitle",
  "coverSubtitle",
  "coverNote",
  "edition",
  "thanks",
  "readNote",
  "copy",
  "copied",
  "email",
  "end",
  "day",
  "night",
  "lamp",
  "first",
];

function validateSiteConfig(input: unknown): SiteConfig {
  if (!isObject(input)) throw new Error("Thiếu thông tin site.");
  return {
    name: asNonEmptyString(input.name, "site.name"),
    role: asNonEmptyString(input.role, "site.role"),
    email: asNonEmptyString(input.email, "site.email"),
    url: assertSafeUrlOrPath(input.url, "site.url")!,
    githubUrl: assertSafeUrlOrPath(input.githubUrl, "site.githubUrl")!,
    githubLabel: asNonEmptyString(input.githubLabel, "site.githubLabel"),
    dailyDevUrl: assertSafeUrlOrPath(input.dailyDevUrl, "site.dailyDevUrl")!,
    dailyDevCardUrl: assertSafeUrlOrPath(
      input.dailyDevCardUrl,
      "site.dailyDevCardUrl",
    )!,
    portrait: assertSafeUrlOrPath(input.portrait, "site.portrait")!,
    portraitWidth: asPositiveInt(input.portraitWidth, 1018),
    portraitHeight: asPositiveInt(input.portraitHeight, 1280),
  };
}

function validateProjectConfig(
  input: unknown,
  seenIds: Record<string, true>,
  index: number,
): ProjectConfig {
  if (!isObject(input)) {
    throw new Error(`Dự án #${index + 1} không hợp lệ.`);
  }
  const id = asNonEmptyString(input.id, `projects[${index}].id`);
  if (!/^[a-z0-9-]+$/.test(id)) {
    throw new Error(
      `ID dự án "${id}" chỉ được chứa chữ thường, số và dấu gạch ngang.`,
    );
  }
  if (seenIds[id]) {
    throw new Error(`ID dự án "${id}" bị trùng lặp.`);
  }
  seenIds[id] = true;

  const title = asNonEmptyString(input.title, `projects[${index}].title`);
  const image = assertSafeUrlOrPath(input.image, `projects[${index}].image`)!;
  const technologies = Array.isArray(input.technologies)
    ? input.technologies
        .map((t) => (typeof t === "string" ? t.trim() : ""))
        .filter(Boolean)
    : [];

  const result: ProjectConfig = {
    id,
    title,
    image,
    imageWidth: asPositiveInt(input.imageWidth, 1440),
    imageHeight: asPositiveInt(input.imageHeight, 900),
    technologies,
    featured: Boolean(input.featured),
  };
  const website = assertSafeUrlOrPath(
    input.website,
    `projects[${index}].website`,
    true,
  );
  const repository = assertSafeUrlOrPath(
    input.repository,
    `projects[${index}].repository`,
    true,
  );
  const video = assertSafeUrlOrPath(
    input.video,
    `projects[${index}].video`,
    true,
  );
  if (website) result.website = website;
  if (repository) result.repository = repository;
  if (video) result.video = video;
  return result;
}

function validateDeskCopy(input: unknown, locale: Locale): DeskCopy {
  if (!isObject(input)) {
    throw new Error(`Thiếu deskCopy cho ngôn ngữ ${locale}.`);
  }
  const out = {} as DeskCopy;
  DESK_COPY_KEYS.forEach((key) => {
    out[key] = asString(input[key], `deskCopy.${locale}.${key}`);
  });
  return out;
}

function validateProjectLocaleCopy(
  input: unknown,
  locale: Locale,
  id: string,
): ProjectLocaleCopy {
  if (!isObject(input)) {
    return {
      category: "",
      summary: "",
      problem: "",
      scope: "",
      contribution: "",
      role: "",
    };
  }
  return {
    category: asString(
      input.category ?? "",
      `dictionaries.${locale}.projects.items.${id}.category`,
    ),
    summary: asString(
      input.summary ?? "",
      `dictionaries.${locale}.projects.items.${id}.summary`,
    ),
    problem: asString(
      input.problem ?? "",
      `dictionaries.${locale}.projects.items.${id}.problem`,
    ),
    scope: asString(
      input.scope ?? "",
      `dictionaries.${locale}.projects.items.${id}.scope`,
    ),
    contribution: asString(
      input.contribution ?? "",
      `dictionaries.${locale}.projects.items.${id}.contribution`,
    ),
    role: asString(
      input.role ?? "",
      `dictionaries.${locale}.projects.items.${id}.role`,
    ),
  };
}

function validateDictionary(
  input: unknown,
  locale: Locale,
  projects: ProjectConfig[],
): DictionaryData {
  if (!isObject(input)) {
    throw new Error(`Thiếu dictionary cho ngôn ngữ ${locale}.`);
  }
  const meta = input.meta;
  const navbar = input.navbar;
  const hero = input.hero;
  const profile = input.profile;
  const projectsDict = input.projects;
  const contact = input.contact;
  const footer = input.footer;

  if (
    !isObject(meta) ||
    !isObject(navbar) ||
    !isObject(navbar.theme) ||
    !isObject(hero) ||
    !isObject(profile) ||
    !Array.isArray(profile.skills) ||
    !isObject(projectsDict) ||
    !isObject(projectsDict.items) ||
    !isObject(contact) ||
    !isObject(footer)
  ) {
    throw new Error(`Cấu trúc dictionary "${locale}" không hợp lệ.`);
  }

  const skills: SkillItem[] = profile.skills.map((skill, idx) => {
    if (!isObject(skill)) {
      throw new Error(`Kỹ năng #${idx + 1} (${locale}) không hợp lệ.`);
    }
    return {
      title: asNonEmptyString(
        skill.title,
        `dictionaries.${locale}.profile.skills[${idx}].title`,
      ),
      tools: asString(
        skill.tools ?? "",
        `dictionaries.${locale}.profile.skills[${idx}].tools`,
      ),
      project: asString(
        skill.project ?? "",
        `dictionaries.${locale}.profile.skills[${idx}].project`,
      ),
      evidence: asString(
        skill.evidence ?? "",
        `dictionaries.${locale}.profile.skills[${idx}].evidence`,
      ),
    };
  });

  const items: Record<string, ProjectLocaleCopy> = {};
  const rawItems = projectsDict.items as Record<string, unknown>;
  projects.forEach((proj) => {
    items[proj.id] = validateProjectLocaleCopy(rawItems[proj.id], locale, proj.id);
  });
  Object.keys(rawItems).forEach((key) => {
    if (!items[key] && /^[a-z0-9-]+$/.test(key)) {
      items[key] = validateProjectLocaleCopy(rawItems[key], locale, key);
    }
  });

  return {
    meta: {
      title: asNonEmptyString(meta.title, `dictionaries.${locale}.meta.title`),
      description: asString(
        meta.description ?? "",
        `dictionaries.${locale}.meta.description`,
      ),
    },
    navbar: {
      home: asString(navbar.home, `dictionaries.${locale}.navbar.home`),
      navigation: asString(
        navbar.navigation,
        `dictionaries.${locale}.navbar.navigation`,
      ),
      projects: asString(
        navbar.projects,
        `dictionaries.${locale}.navbar.projects`,
      ),
      about: asString(navbar.about, `dictionaries.${locale}.navbar.about`),
      contact: asString(navbar.contact, `dictionaries.${locale}.navbar.contact`),
      language: asString(
        navbar.language,
        `dictionaries.${locale}.navbar.language`,
      ),
      skip: asString(navbar.skip, `dictionaries.${locale}.navbar.skip`),
      theme: {
        light: asString(
          navbar.theme.light,
          `dictionaries.${locale}.navbar.theme.light`,
        ),
        dark: asString(
          navbar.theme.dark,
          `dictionaries.${locale}.navbar.theme.dark`,
        ),
      },
    },
    hero: {
      eyebrow: asString(hero.eyebrow, `dictionaries.${locale}.hero.eyebrow`),
      description: asString(
        hero.description,
        `dictionaries.${locale}.hero.description`,
      ),
      projects: asString(hero.projects, `dictionaries.${locale}.hero.projects`),
      contact: asString(hero.contact, `dictionaries.${locale}.hero.contact`),
      portrait: asString(hero.portrait, `dictionaries.${locale}.hero.portrait`),
      explore: asString(hero.explore, `dictionaries.${locale}.hero.explore`),
    },
    profile: {
      eyebrow: asString(
        profile.eyebrow,
        `dictionaries.${locale}.profile.eyebrow`,
      ),
      title: asString(profile.title, `dictionaries.${locale}.profile.title`),
      intro: asString(profile.intro, `dictionaries.${locale}.profile.intro`),
      evidence: asString(
        profile.evidence,
        `dictionaries.${locale}.profile.evidence`,
      ),
      skills,
    },
    projects: {
      eyebrow: asString(
        projectsDict.eyebrow,
        `dictionaries.${locale}.projects.eyebrow`,
      ),
      title: asString(
        projectsDict.title,
        `dictionaries.${locale}.projects.title`,
      ),
      intro: asString(
        projectsDict.intro,
        `dictionaries.${locale}.projects.intro`,
      ),
      featured: asString(
        projectsDict.featured,
        `dictionaries.${locale}.projects.featured`,
      ),
      more: asString(projectsDict.more, `dictionaries.${locale}.projects.more`),
      details: asString(
        projectsDict.details,
        `dictionaries.${locale}.projects.details`,
      ),
      visit: asString(projectsDict.visit, `dictionaries.${locale}.projects.visit`),
      external: asString(
        projectsDict.external,
        `dictionaries.${locale}.projects.external`,
      ),
      tech: asString(projectsDict.tech, `dictionaries.${locale}.projects.tech`),
      problem: asString(
        projectsDict.problem,
        `dictionaries.${locale}.projects.problem`,
      ),
      scope: asString(projectsDict.scope, `dictionaries.${locale}.projects.scope`),
      contribution: asString(
        projectsDict.contribution,
        `dictionaries.${locale}.projects.contribution`,
      ),
      preview: asString(
        projectsDict.preview,
        `dictionaries.${locale}.projects.preview`,
      ),
      items,
      repository: asString(
        projectsDict.repository,
        `dictionaries.${locale}.projects.repository`,
      ),
      video: asString(projectsDict.video, `dictionaries.${locale}.projects.video`),
    },
    contact: {
      eyebrow: asString(
        contact.eyebrow,
        `dictionaries.${locale}.contact.eyebrow`,
      ),
      title: asString(contact.title, `dictionaries.${locale}.contact.title`),
      description: asString(
        contact.description,
        `dictionaries.${locale}.contact.description`,
      ),
      hint: asString(contact.hint, `dictionaries.${locale}.contact.hint`),
    },
    footer: {
      top: asString(footer.top, `dictionaries.${locale}.footer.top`),
    },
  };
}

export function validateCmsPayload(
  input: unknown,
): { ok: true; data: FullCmsData } | { ok: false; error: string } {
  try {
    if (!isObject(input) || !isObject(input.portfolio) || !isObject(input.dictionaries)) {
      return { ok: false, error: "Dữ liệu không đúng cấu trúc CMS." };
    }
    const rawPortfolio = input.portfolio;
    const rawDictionaries = input.dictionaries;

    const site = validateSiteConfig(rawPortfolio.site);
    if (!Array.isArray(rawPortfolio.projects) || rawPortfolio.projects.length === 0) {
      return { ok: false, error: "Phải có ít nhất một dự án." };
    }
    const seenIds: Record<string, true> = {};
    const projects = rawPortfolio.projects.map((proj, index) =>
      validateProjectConfig(proj, seenIds, index),
    );

    if (!isObject(rawPortfolio.deskCopy)) {
      return { ok: false, error: "Thiếu dữ liệu deskCopy." };
    }
    const deskCopy = {
      en: validateDeskCopy(rawPortfolio.deskCopy.en, "en"),
      vi: validateDeskCopy(rawPortfolio.deskCopy.vi, "vi"),
      jp: validateDeskCopy(rawPortfolio.deskCopy.jp, "jp"),
      kr: validateDeskCopy(rawPortfolio.deskCopy.kr, "kr"),
    };

    const dictionaries = {
      en: validateDictionary(rawDictionaries.en, "en", projects),
      vi: validateDictionary(rawDictionaries.vi, "vi", projects),
      jp: validateDictionary(rawDictionaries.jp, "jp", projects),
      kr: validateDictionary(rawDictionaries.kr, "kr", projects),
    };

    return {
      ok: true,
      data: {
        portfolio: { site, projects, deskCopy },
        dictionaries,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Dữ liệu không hợp lệ.",
    };
  }
}

export async function saveFullCmsData(data: FullCmsData): Promise<void> {
  await writeJsonAtomic(getPortfolioFilePath(), data.portfolio);
  await Promise.all(
    i18n.locales.map((locale) =>
      writeJsonAtomic(getDictionaryFilePath(locale), data.dictionaries[locale]),
    ),
  );
  portfolioCache.clear();
  dictionaryCache.clear();
}
