import type { CSSProperties } from "react";

/*
  What we make. A dark chapter: the heading and a two-tone paragraph, then
  four tall cards hung at different heights that drift at their own pace
  as the page scrolls.
*/
const CRAFTS = [
  { name: "Film", tag: "Brand, launch, product", line: "Written, shot, graded and mixed by one crew.", media: { video: "runway" }, float: 1.1, drop: "0" },
  { name: "Stills", tag: "Product, food, interiors", line: "Lit and framed like a film, pulled from the same setup.", media: { img: "s05.jpg", alt: "Orange perfume bottle on a mint plinth" }, float: -0.7, drop: "5rem" },
  { name: "Websites", tag: "Real-time, animated, fast", line: "Next.js, GSAP and three.js, built around the footage.", media: { img: "s10.jpg", alt: "Glossy 3D glass spheres in pink, blue and yellow" }, float: 1.5, drop: "1.5rem" },
  { name: "Systems", tag: "Web apps, CRM, CMS", line: "Your leads in one pipeline, your content in your own editor.", media: { img: "s11.jpg", alt: "Layered 3D waves in terracotta and plum" }, float: -1, drop: "7rem" },
] as const;

export function Services() {
  return (
    <section id="studio" className="crafts" aria-labelledby="crafts-title" data-ink-zone>
      <div className="crafts__head">
        <h2 id="crafts-title" data-reveal>
          Camera to code,
          <br />
          one team.
        </h2>
        <p data-reveal style={{ "--d": "100ms" } as CSSProperties}>
          The people who light the shot build the site it plays on, <span>and the system that runs behind it. No hand-offs, no lost footage, one point of view from the first frame to the last deploy.</span>
        </p>
      </div>
      <ul className="crafts__row">
        {CRAFTS.map((c, i) => (
          <li key={c.name} style={{ "--drop": c.drop } as CSSProperties} data-float={c.float}>
            <article className="craft" data-reveal style={{ "--d": `${i * 90}ms` } as CSSProperties}>
              {"video" in c.media ? (
                <video src={`/intro/${c.media.video}.mp4`} muted loop playsInline autoPlay preload="metadata" aria-hidden="true" />
              ) : (
                <img src={`/showcase/${c.media.img}`} alt={c.media.alt} width={1200} height={1500} loading="lazy" decoding="async" />
              )}
              <span className="craft__tag">{c.tag}</span>
              <div className="craft__text">
                <h3>{c.name}</h3>
                <p>{c.line}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
