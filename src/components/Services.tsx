/*
  The services, as a list you open. One row per craft in large type; the
  open row shows a picture, what it covers and what you get.
*/
const ROWS = [
  { name: "Film", img: "s16.jpg", alt: "A figure leaping against a dusk sky", line: "Brand films, launch films and campaign cut-downs. One crew writes it, shoots it, grades it and mixes it.", gets: ["Concept and script", "Direction and camera", "Edit, grade and sound", "Cut-downs for every channel"] },
  { name: "Stills", img: "s05.jpg", alt: "An orange perfume bottle on a mint plinth", line: "Product, food, interiors and process, shot like a film rather than a catalogue: one light, one move, one idea.", gets: ["Look and shot list", "Lighting and set", "Macro and motion control", "Retouched masters"] },
  { name: "Websites", img: "s10.jpg", alt: "Glossy 3D glass spheres", line: "Real-time, animated sites built to play the footage at full size and still load before anyone notices.", gets: ["Art direction", "Next.js, GSAP, three.js", "Video delivery", "SEO, analytics, launch"] },
  { name: "Systems", img: "s11.jpg", alt: "Layered 3D waves", line: "The software behind the site: leads in one pipeline, content in an editor your own team runs.", gets: ["Web apps", "CRM pipelines", "Headless CMS", "Training and handover"] },
] as const;

export function Services() {
  return (
    <section id="services" className="svc" aria-labelledby="svc-title">
      <div className="svc__head">
        <h2 id="svc-title" data-reveal>
          Four crafts, one team.
        </h2>
        <p data-reveal style={{ ["--d" as string]: "90ms" }}>
          Open one. Each is done in-house, by the same people, from the first call to the handover.
        </p>
      </div>
      <div className="svc__list">
        {ROWS.map((r, i) => (
          <details key={r.name} name="svc" className="svc__row" open={i === 0}>
            <summary>
              <span className="svc__thumb" aria-hidden="true">
                <img src={`/showcase/${r.img}`} alt="" width={600} height={600} loading="lazy" decoding="async" />
              </span>
              <span className="svc__name">{r.name}</span>
              <span className="svc__dot" aria-hidden="true" />
            </summary>
            <div className="svc__panel">
              <p>{r.line}</p>
              <ul>
                {r.gets.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              <figure>
                <img src={`/showcase/${r.img}`} alt={r.alt} width={1200} height={900} loading="lazy" decoding="async" />
              </figure>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
