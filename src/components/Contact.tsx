import credits from "../../public/showcase/credits.json";
import { site } from "@/lib/content";

const photographers = [...new Set((credits as { photographer: string }[]).map((c) => c.photographer.replace(/\s+/g, " ").trim()))];

/* The close: a curved-top field, the ways to reach the studio as chips, one line of display type, and the footer's links. */
export function Contact() {
  return (
    <footer id="contact" className="bye" data-ink-zone>
      <div className="bye__chips">
        <a className="chip" href={site.instagram}>
          Instagram
        </a>
        <a className="chip" href={site.linkedin}>
          LinkedIn
        </a>
        <a className="chip" href={`mailto:${site.email}`}>
          {site.email}
        </a>
        <a className="chip" href={`tel:${site.phone.replace(/\s/g, "")}`}>
          {site.phone}
        </a>
      </div>
      <h2 className="bye__line">Don&rsquo;t be a stranger :)</h2>
      <div className="bye__foot">
        <nav aria-label="Footer">
          <a className="link" href="#work">
            Work
          </a>
          <a className="link" href="#services">
            Services
          </a>
          <a className="link" href="#process">
            Process
          </a>
        </nav>
        <a className="pill" href={`mailto:${site.email}?subject=${encodeURIComponent("A project for 626")}`}>
          Start a project
        </a>
      </div>
      <p className="credits">
        © 626 Studio. Photographs by {photographers.join(", ")}, via Pexels. Footage from Mixkit, free licence.
      </p>
    </footer>
  );
}
