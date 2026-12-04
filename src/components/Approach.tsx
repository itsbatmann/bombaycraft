import type { CSSProperties } from "react";

const WORDS = ["Camera to code", "Camera to code", "Camera to code"];
const STEPS = [
  { verb: "Write", line: "A script, a shot list and a sitemap come out of the same conversation." },
  { verb: "Shoot", line: "Cinema camera, motion control, grade and sound, finished in-house." },
  { verb: "Build", line: "The site is built around the footage, by the people who shot it." },
  { verb: "Ship", line: "Hosting, analytics and the CRM, handed over with the training to run them." },
];

/* A tilted band of very large type, then how a project runs, in four outlined cards. */
export function Approach() {
  return (
    <section id="process" className="approach" aria-labelledby="approach-title" data-ink-zone>
      <div className="approach__band" aria-hidden="true">
        <div className="approach__track">
          {[0, 1].map((copy) => (
            <p key={copy}>
              {WORDS.map((w, i) => (
                <span key={i}>{w}</span>
              ))}
            </p>
          ))}
        </div>
      </div>
      <h2 id="approach-title" data-reveal>
        How a project runs
      </h2>
      <ol className="approach__row">
        {STEPS.map((s, i) => (
          <li key={s.verb} data-reveal style={{ "--d": `${i * 80}ms` } as CSSProperties}>
            <h3>{s.verb}</h3>
            <p>{s.line}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
