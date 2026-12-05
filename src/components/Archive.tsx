"use client";

import { useEffect, useRef, useState } from "react";
import { createTunnel, type Tunnel, type TunnelItem } from "@/lib/three-scene";

/*
  The archive, from inside the void. The section opens already in the
  tunnel: a shell of fine particles with the work set into it on every
  side, websites, a CRM, a CMS, stills and clips. The pointer parts the
  particles and lifts whichever panel it lands on; one line at the bottom
  names it. At the far end the tunnel lets you out and the closing line
  is waiting.
  SAMPLE CONTENT: names and years stand in for the studio's own work.
*/
type Entry = TunnelItem & { year: number };

const ITEMS: Entry[] = [
  { kind: "site", name: "Northline", url: "northline.film", img: "s07.jpg", year: 2026 },
  { kind: "img", name: "Halva, campaign stills", img: "s01.jpg", year: 2026 },
  { kind: "vid", name: "Northline, brand film", clip: "runway", year: 2026 },
  { kind: "crm", name: "Fieldnote, CRM", year: 2026 },
  { kind: "img", name: "Northline, portraits", img: "s03.jpg", year: 2026 },
  { kind: "vid", name: "Halva, social cut", clip: "lips", year: 2026 },
  { kind: "site", name: "Halva", url: "halva.store", img: "s02.jpg", year: 2025 },
  { kind: "img", name: "Orbit Studio, launch stills", img: "s14.jpg", year: 2025 },
  { kind: "img", name: "Kindred, lookbook", img: "s04.jpg", year: 2025 },
  { kind: "cms", name: "Kindred, CMS", year: 2025 },
  { kind: "vid", name: "Lantern, launch film", clip: "neon", year: 2025 },
  { kind: "img", name: "Lantern, key art", img: "s06.jpg", year: 2025 },
  { kind: "site", name: "Orbit Studio", url: "orbit.studio", img: "s10.jpg", year: 2024 },
  { kind: "vid", name: "Orbit Studio, teaser", clip: "tokyo", year: 2024 },
  { kind: "img", name: "Meridian, product stills", img: "s05.jpg", year: 2024 },
  { kind: "img", name: "Meridian, set stills", img: "s08.jpg", year: 2024 },
  { kind: "crm", name: "Meridian, lead pipeline", year: 2024 },
  { kind: "vid", name: "Salt House, film", clip: "muse", year: 2024 },
  { kind: "img", name: "Salt House, stills", img: "s16.jpg", year: 2023 },
  { kind: "img", name: "Fieldnote, editorial", img: "s09.jpg", year: 2023 },
  { kind: "site", name: "Lantern", url: "lantern.co", img: "s11.jpg", year: 2023 },
  { kind: "vid", name: "Fieldnote, title film", clip: "dusk", year: 2023 },
  { kind: "img", name: "Kindred, campaign", img: "s12.jpg", year: 2023 },
  { kind: "img", name: "Halva, behind the scenes", img: "s13.jpg", year: 2023 },
  { kind: "site", name: "Meridian", url: "meridian.co", img: "s15.jpg", year: 2023 },
  { kind: "vid", name: "Meridian, product film", clip: "shades", year: 2023 },
];
const LABEL: Record<Entry["kind"], string> = { site: "Website", img: "Stills", vid: "Film", crm: "CRM", cms: "CMS" };

export function Archive() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [front, setFront] = useState(0);
  const [phase, setPhase] = useState<"approach" | "inside" | "out">("approach");

  useEffect(() => {
    const sec = root.current;
    const cv = canvas.current;
    if (!sec || !cv) return;

    let scene: Tunnel | null = null;
    try {
      scene = createTunnel(cv, ITEMS);
    } catch {
      sec.classList.add("is-flat");
      return;
    }
    let p = 0;
    scene.onFront((i, done) => {
      setFront(i);
      setPhase(done ? "out" : p < 0.035 ? "approach" : "inside");
    });

    // Only a mouse steers: a finger leaves its last position behind and would park the view off-centre.
    const onMove = (e: PointerEvent) => e.pointerType === "mouse" && scene?.setPointer((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let visible = false;
    let lastPhase = "";
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const r = sec.getBoundingClientRect();
      const span = Math.max(1, sec.offsetHeight - window.innerHeight);
      p = Math.min(1, Math.max(0, -r.top / span));
      // The last tenth of the scroll rests on the closing line.
      scene?.setScroll(Math.min(1, p / 0.9));
      const ph = p >= 0.86 ? "out" : p < 0.035 ? "approach" : "inside";
      if (ph !== lastPhase) {
        lastPhase = ph;
        setPhase(ph);
      }
    };
    raf = requestAnimationFrame(tick);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      scene?.setVisible(e.isIntersecting);
    });
    io.observe(sec);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      scene?.dispose();
    };
  }, []);

  const it = ITEMS[front];

  return (
    <section ref={root} id="work-archive" className={`tm hole is-${phase}`} aria-labelledby="tm-title" data-ink-zone>
      <div className="tm__stage">
        <canvas ref={canvas} className="void__canvas" aria-hidden="true" />

        <div className="hole__intro" aria-hidden={phase !== "approach"}>
          <h2 id="tm-title">The archive</h2>
          <p>Everything we have shot and built, set into the walls. Scroll to fly through, point to touch.</p>
        </div>

        <p className="hole__now" aria-live="off">
          <span key={front} className="hole__name">
            {it.name}
          </span>
          <span className="hole__meta">
            {LABEL[it.kind]}, {it.year}
          </span>
        </p>

        <div className="tun__end">
          <p>Every one of these was shot and built by the same team.</p>
          <a className="pill" href="#contact" tabIndex={phase === "out" ? 0 : -1}>
            Ask for the full reel
          </a>
        </div>

        <ol className="sr-only">
          {ITEMS.map((x) => (
            <li key={x.name}>
              {LABEL[x.kind]}, {x.year}: {x.name}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
