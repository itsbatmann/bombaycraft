import type { CSSProperties } from "react";

const CRAFTS = ["Brand films", "Launch films", "Product stills", "Real-time websites", "Web apps", "CRM and CMS", "Motion and 3D", "Sound and grade"];

/* What the studio is, in one centred paragraph, one action, and a quiet row of what it makes. */
export function About() {
  return (
    <section id="studio-intro" className="about" aria-labelledby="about-title">
      <h2 id="about-title" className="sr-only">
        About 626
      </h2>
      <p className="about__tag" data-reveal>
        (626 Studio®)
      </p>
      <p className="about__text" data-reveal style={{ "--d": "80ms" } as CSSProperties}>
        626 Studio® is a film and web studio working where the camera meets the code. We make films, and the websites and systems that move them forward.
      </p>
      <a className="pill pill--dark about__cta" href="#contact" data-reveal style={{ "--d": "160ms" } as CSSProperties}>
        Let&rsquo;s chat
      </a>
      <div className="about__crafts" data-reveal style={{ "--d": "220ms" } as CSSProperties}>
        <div className="about__track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {CRAFTS.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
