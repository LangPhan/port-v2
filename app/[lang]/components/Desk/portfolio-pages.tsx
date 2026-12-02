import Image from "next/image";
import { ArrowUpRight, Code2, Layers3, Sparkles } from "lucide-react";
import type { Dictionary } from "../../../../get-dictionary";
import type {
  PortfolioData,
  ProjectConfig,
  ProjectLocaleCopy,
} from "../../../../lib/content-types";
import type { DeskCopy } from "./desk-copy";
import type { BookChapter } from "./portfolio-desk";

const EMPTY_PROJECT_COPY: ProjectLocaleCopy = {
  category: "",
  summary: "",
  problem: "",
  scope: "",
  contribution: "",
  role: "",
};

function isUnoptimizedSrc(src: string): boolean {
  return (
    src.startsWith("/api/uploads/") ||
    src.startsWith("http://") ||
    src.startsWith("https://")
  );
}

function Folio({
  number,
  ownerName,
  children,
}: {
  number: number;
  ownerName: string;
  children: React.ReactNode;
}) {
  return (
    <div className="paper-content">
      <div className="paper-running">
        <span>ĐẠT / JOURNAL</span>
        <span>VOL. 01</span>
      </div>
      {children}
      <div className="paper-folio">
        <span>{ownerName.toUpperCase()}</span>
        <span>{String(number).padStart(2, "0")}</span>
      </div>
    </div>
  );
}

function ProjectLinks({
  project,
  dictionary,
}: {
  project: ProjectConfig;
  dictionary: Dictionary["projects"];
}) {
  return (
    <div className="paper-project-links">
      {[
        [project.website, dictionary.visit],
        [project.repository, dictionary.repository],
        [project.video, dictionary.video],
      ].map(
        ([href, label]) =>
          href && (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer">
              {label}
              <ArrowUpRight size={17} aria-hidden="true" />
              <span className="sr-only"> ({dictionary.external})</span>
            </a>
          ),
      )}
    </div>
  );
}

export function makePortfolioPages(
  dictionary: Dictionary,
  copy: DeskCopy,
  portfolio: PortfolioData,
): BookChapter[] {
  const d = dictionary;
  const activeSite = portfolio.site;
  const ownerName = activeSite.name;
  const contactHref = `mailto:${activeSite.email}`;
  const featuredProjects = portfolio.projects.filter((p) => p.featured);
  const moreProjects = portfolio.projects.filter((p) => !p.featured);

  const chapters: BookChapter[] = [
    {
      id: "profile",
      label: copy.about,
      left: (
        <Folio number={1} ownerName={ownerName}>
          <div className="portrait-paper">
            <span className="paper-tape" />
            <Image
              src={activeSite.portrait}
              alt={activeSite.name}
              width={activeSite.portraitWidth}
              height={activeSite.portraitHeight}
              priority
              sizes="(max-width: 700px) 300px, 400px"
              quality={75}
              unoptimized={isUnoptimizedSrc(activeSite.portrait)}
            />
            <p>
              hello, world. <span>↗</span>
            </p>
          </div>
          <p className="handwritten portrait-note">A face behind the pixels.</p>
        </Folio>
      ),
      right: (
        <Folio number={2} ownerName={ownerName}>
          <section className="paper-about" id="profile" aria-labelledby="folio-about">
            <p className="paper-kicker">01 / {copy.about}</p>
            <h2 id="folio-about">{d.profile.title}</h2>
            <p className="paper-intro">{d.profile.intro}</p>
            <div className="paper-divider" />
            <p>{d.hero.description}</p>
            <div className="signature">
              Đạt <span>✳</span>
            </div>
            <a className="paper-link" href="#skills">
              {copy.skills} <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </section>
        </Folio>
      ),
    },
    {
      id: "skills",
      label: copy.skills,
      leftAnchors: ["skills"],
      left: (
        <Folio number={3} ownerName={ownerName}>
          <section id="skills">
            <p className="paper-kicker">02 / {copy.skills}</p>
            <h2>
              {copy.skills}
              <span className="orange-period">.</span>
            </h2>
            <p className="paper-intro">{d.hero.eyebrow}</p>
            <div className="tool-stamp">
              <Code2 size={58} strokeWidth={1} aria-hidden="true" />
              <span>
                React / Next.js
                <br />
                TypeScript / CSS
              </span>
            </div>
            <p className="handwritten">
              Thoughtfully built,
              <br />
              one detail at a time.
            </p>
          </section>
        </Folio>
      ),
      right: (
        <Folio number={4} ownerName={ownerName}>
          <div className="paper-skills">
            {d.profile.skills.map((skill, index) => (
              <div key={`${skill.title}-${index}`}>
                <span className="paper-kicker">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{skill.title}</h3>
                <p>{skill.tools}</p>
                <a className="paper-link" href={`#${skill.project}`}>
                  {skill.evidence}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        </Folio>
      ),
    },
  ];

  featuredProjects.forEach((project, index) => {
    const item = d.projects.items[project.id] ?? EMPTY_PROJECT_COPY;
    const chapterNum = String(index + 3).padStart(2, "0");
    chapters.push({
      id: index === 0 ? "projects" : `project-${project.id}`,
      label: project.title,
      leftAnchors: index === 0 ? ["projects"] : undefined,
      rightAnchors: [`project-${project.id}`],
      left: (
        <Folio number={5 + index * 2} ownerName={ownerName}>
          <section id={index === 0 ? "projects" : undefined}>
            <p className="paper-kicker">
              {chapterNum} / {copy.work}
            </p>
            <h2 className="project-editorial-title">
              {project.title}
              <span className="orange-period">.</span>
            </h2>
            <figure className={`project-print print-${project.id}${index % 2 === 1 ? " print-alt" : ""}`}>
              <Image
                src={project.image}
                alt={`${d.projects.preview}: ${project.title}`}
                width={project.imageWidth}
                height={project.imageHeight}
                sizes="(max-width: 700px) 320px, 430px"
                quality={75}
                unoptimized={isUnoptimizedSrc(project.image)}
              />
              <figcaption>{item.category}</figcaption>
            </figure>
          </section>
        </Folio>
      ),
      right: (
        <Folio number={6 + index * 2} ownerName={ownerName}>
          <article
            id={`project-${project.id}`}
            aria-labelledby={`folio-${project.id}`}
          >
            <p className="paper-kicker">{item.role}</p>
            <h3 id={`folio-${project.id}`}>{project.title}</h3>
            <p className="paper-project-summary">{item.summary}</p>
            <dl className="paper-case">
              <dt>{d.projects.problem}</dt>
              <dd>{item.problem}</dd>
              <dt>{d.projects.contribution}</dt>
              <dd>{item.contribution}</dd>
            </dl>
            <ul className="paper-tech" aria-label={d.projects.tech}>
              {project.technologies.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
            <ProjectLinks project={project} dictionary={d.projects} />
          </article>
        </Folio>
      ),
    });
  });

  const featuredCount = featuredProjects.length;
  const morePageNum = 5 + featuredCount * 2;
  const contactPageNum = morePageNum + 2;

  chapters.push(
    {
      id: "more-work",
      label: copy.more,
      leftAnchors: ["more-work"],
      rightAnchors: moreProjects.map((project) => `project-${project.id}`),
      left: (
        <Folio number={morePageNum} ownerName={ownerName}>
          <section id="more-work">
            <p className="paper-kicker">
              {String(featuredCount + 3).padStart(2, "0")} / {copy.more}
            </p>
            <h2>
              {copy.more}
              <span className="orange-period">.</span>
            </h2>
            <p className="paper-intro">{d.projects.intro}</p>
            <div className="exploration-art" aria-hidden="true">
              <Layers3 size={110} strokeWidth={0.8} />
              <Sparkles size={35} strokeWidth={1} />
              <span>
                keep
                <br />
                making.
              </span>
            </div>
          </section>
        </Folio>
      ),
      right: (
        <Folio number={morePageNum + 1} ownerName={ownerName}>
          <div className="paper-more">
            {moreProjects.map((project, index) => {
              const item = d.projects.items[project.id] ?? EMPTY_PROJECT_COPY;
              return (
                <article key={project.id} id={`project-${project.id}`}>
                  <span className="paper-kicker">
                    {String(featuredCount + index + 1).padStart(2, "0")} /{" "}
                    {item.category}
                  </span>
                  <h3>{project.title}</h3>
                  <p>{item.summary}</p>
                  <details>
                    <summary>
                      {d.projects.details} <span aria-hidden="true">↗</span>
                    </summary>
                    <Image
                      src={project.image}
                      alt={`${d.projects.preview}: ${project.title}`}
                      width={project.imageWidth}
                      height={project.imageHeight}
                      sizes="300px"
                      unoptimized={isUnoptimizedSrc(project.image)}
                    />
                    <p>{item.scope}</p>
                    <p>{project.technologies.join(" · ")}</p>
                    {(project.website || project.repository || project.video) && (
                      <ProjectLinks project={project} dictionary={d.projects} />
                    )}
                  </details>
                </article>
              );
            })}
          </div>
        </Folio>
      ),
    },
    {
      id: "contact",
      label: copy.contact,
      rightAnchors: ["contact"],
      left: (
        <Folio number={contactPageNum} ownerName={ownerName}>
          <p className="paper-kicker">
            {String(featuredCount + 4).padStart(2, "0")} / {copy.contact}
          </p>
          <h2 className="contact-editorial">{copy.thanks}</h2>
          <span className="contact-asterisk" aria-hidden="true">
            ✳
          </span>
          <p className="handwritten">{copy.end}</p>
        </Folio>
      ),
      right: (
        <Folio number={contactPageNum + 1} ownerName={ownerName}>
          <section id="contact" aria-labelledby="folio-contact">
            <p className="paper-kicker">{d.contact.eyebrow}</p>
            <h3 id="folio-contact">{d.contact.title}</h3>
            <p className="paper-intro">{d.contact.description}</p>
            <a className="paper-email" href={contactHref}>
              {activeSite.email}
              <ArrowUpRight size={22} aria-hidden="true" />
            </a>
            <p className="paper-small">{d.contact.hint}</p>
            <a
              className="paper-link"
              href={activeSite.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {activeSite.githubLabel}
              <ArrowUpRight size={18} aria-hidden="true" />
              <span className="sr-only"> ({d.projects.external})</span>
            </a>
            <div className="closing-mark">
              Đ.<span>DESIGN. CODE. REPEAT.</span>
            </div>
          </section>
        </Folio>
      ),
    },
  );

  return chapters;
}
