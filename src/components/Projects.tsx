import type { CSSProperties } from "react";

/*
  Latest projects. A heading at full size, then four cards that pin under
  the header one after another, each sliding over the last and leaving its
  top edge showing, so the stack builds as you scroll.
  SAMPLE CONTENT: names, years and lines stand in for the studio's own work.
*/
const PROJECTS = [
  { name: "Northline", kind: "Brand film", year: "2026", line: "Three days on the coast road with one camera and a crew of four.", tags: ["Direction", "Camera", "Grade"], img: "s07.jpg", alt: "A runner in motion blur on a beach", tone: "#1d2a44", ink: "#ffffff" },
  { name: "Halva", kind: "Website", year: "2026", line: "A real-time storefront built around the launch film, live in six weeks.", tags: ["Design", "Next.js", "Motion"], img: "s02.jpg", alt: "A woman in profile against a vivid orange backdrop", tone: "#e8e1d6", ink: "#0f1017" },
  { name: "Orbit Studio", kind: "Film and site", year: "2025", line: "A fragrance launch: the film, the stills and the site, shot in one setup.", tags: ["Film", "Stills", "Website"], img: "s14.jpg", alt: "An amber perfume bottle by a white arch", tone: "#c4513a", ink: "#ffffff" },
  { name: "Meridian", kind: "Product film and CRM", year: "2025", line: "A product film, and the pipeline that turned its viewers into leads.", tags: ["Product film", "CRM", "Analytics"], img: "s04.jpg", alt: "An amber dropper bottle on dark rocks", tone: "#14151c", ink: "#ffffff" },
] as const;

export function Projects() {
  return (
    <section id="projects" className="stack" aria-labelledby="stack-title">
      <h2 id="stack-title" className="stack__title" data-reveal>
        Latest
        <br />
        projects
      </h2>
      <ol className="stack__list">
        {PROJECTS.map((p, i) => (
          <li key={p.name} className="stack__card" data-stack style={{ "--i": i, "--tone": p.tone, "--card-ink": p.ink } as CSSProperties}>
            <div className="stack__copy">
              <p className="stack__meta">
                {p.kind}, {p.year}
              </p>
              <h3>{p.name}</h3>
              <p className="stack__line">{p.line}</p>
              <ul className="stack__tags">
                {p.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <figure className="stack__pic">
              <img src={`/showcase/${p.img}`} alt={p.alt} width={1200} height={1500} loading="lazy" decoding="async" data-parallax />
            </figure>
          </li>
        ))}
      </ol>
    </section>
  );
}
