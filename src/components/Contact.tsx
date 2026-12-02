import credits from "../../public/showcase/credits.json";
import { site } from "@/lib/content";

const LINE = ["Let’s make it", "really good", "Let’s make it", "really good"];
const photographers = [...new Set((credits as { photographer: string }[]).map((c) => c.photographer.replace(/\s+/g, " ").trim()))];

/*
  The close. One dark, rounded panel: a line of very large type travelling
  across the top, what to write about and where, two pictures, and the
  footer's few links along the bottom edge.
*/
export function Contact() {
  return (
    <>
      <section id="contact" className="close" aria-labelledby="close-title" data-ink-zone>
        <div className="close__marquee" aria-hidden="true">
          <div className="close__track">
            {[0, 1].map((copy) => (
              <p key={copy}>
                {LINE.map((w, i) => (
                  <span key={i} className={i % 2 ? "is-script" : undefined}>
                    {w}
                  </span>
                ))}
              </p>
            ))}
          </div>
        </div>

        <div className="close__body">
          <div className="close__copy">
            <h2 id="close-title" data-reveal>
              Tell us what you are making.
            </h2>
            <p data-reveal style={{ ["--d" as string]: "80ms" }}>
              A film, a shoot, a website or the system behind it. Say which, and when it has to be live.
            </p>
            <div className="close__row" data-reveal style={{ ["--d" as string]: "160ms" }}>
              <a className="pill" href={`mailto:${site.email}?subject=${encodeURIComponent("A project for 626")}`}>
                Start a project
              </a>
              <a className="link close__mail" href={`mailto:${site.email}`}>
                {site.email}
              </a>
            </div>
          </div>
          <div className="close__pics">
            <figure data-float="0.8">
              <img src="/showcase/s01.jpg" alt="Profile beauty portrait against a slate blue backdrop" width={1200} height={1500} loading="lazy" decoding="async" />
            </figure>
            <figure data-float="-0.6">
              <video src="/intro/neon.mp4" muted loop playsInline autoPlay preload="metadata" aria-hidden="true" />
            </figure>
          </div>
        </div>

        <footer className="close__foot">
          <span className="wordmark">626</span>
          <nav aria-label="Footer">
            <a className="link" href="#work">
              Work
            </a>
            <a className="link" href="#studio">
              Studio
            </a>
            <a className="link" href="#projects">
              Projects
            </a>
            <a className="link" href={site.instagram}>
              Instagram
            </a>
            <a className="link" href={site.linkedin}>
              LinkedIn
            </a>
          </nav>
          <span>© 626 Studio</span>
        </footer>
      </section>

      <p className="credits">
        Photographs by {photographers.join(", ")}, via Pexels. Footage from Mixkit, free licence.
      </p>
    </>
  );
}
