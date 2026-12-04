"use client";

import { useEffect, useRef, useState } from "react";

/*
  The spinner. Tall rounded cards stand on the outside of a tilted
  carousel, close to the camera, so the one facing you fills the frame
  and the next swings in from the side. Scrolling turns it: each craft
  brings a graphic card with its name and two pieces of work.
*/
type Card =
  | { kind: "word"; text: string; tone: "white" | "night" | "lime" | "sky" }
  | { kind: "img"; src: string; alt: string; cap: string }
  | { kind: "vid"; clip: string; cap: string };

const CRAFTS: { name: string; note: string; cards: Card[] }[] = [
  {
    name: "Film",
    note: "Brand films, launch films and cut-downs, written, shot, graded and mixed by one crew.",
    cards: [
      { kind: "word", text: "Film", tone: "night" },
      { kind: "vid", clip: "runway", cap: "Northline, brand film" },
      { kind: "img", src: "s07.jpg", alt: "A runner in motion blur on a beach", cap: "Meridian, product film" },
    ],
  },
  {
    name: "Stills",
    note: "Product, food and interiors, lit like a film and pulled from the same setup.",
    cards: [
      { kind: "word", text: "Stills", tone: "white" },
      { kind: "img", src: "s05.jpg", alt: "An orange perfume bottle on a mint plinth", cap: "Orbit Studio, launch stills" },
      { kind: "img", src: "s01.jpg", alt: "A profile beauty portrait against slate blue", cap: "Halva, campaign stills" },
    ],
  },
  {
    name: "Web",
    note: "Real-time, animated and fast: Next.js, GSAP and three.js, built around the footage.",
    cards: [
      { kind: "word", text: "Web", tone: "lime" },
      { kind: "img", src: "s10.jpg", alt: "Glossy 3D glass spheres in pink, blue and yellow", cap: "Halva, storefront" },
      { kind: "vid", clip: "neon", cap: "Lantern, launch site" },
    ],
  },
  {
    name: "Systems",
    note: "Web apps, CRM and CMS: your leads in one pipeline, your content in your own editor.",
    cards: [
      { kind: "word", text: "CRM", tone: "sky" },
      { kind: "img", src: "s11.jpg", alt: "Layered 3D waves in terracotta and plum", cap: "Fieldnote, CRM" },
      { kind: "img", src: "s04.jpg", alt: "An amber dropper bottle on dark rocks", cap: "Kindred, CMS" },
    ],
  },
];
const CARDS = CRAFTS.flatMap((c, ci) => c.cards.map((card) => ({ card, ci })));

export function WordRun() {
  const root = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const sec = root.current;
    const el = ring.current;
    if (!sec || !el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const n = cards.length;
    const step = 360 / n;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let radius = 800;
    const layout = () => {
      const w = cards[0]?.offsetWidth || 380;
      radius = (n * (w + 28)) / (2 * Math.PI);
      cards.forEach((c, i) => {
        c.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`;
      });
    };
    layout();
    window.addEventListener("resize", layout);

    let theta = 0;
    let target = 0;
    let visible = false;
    let raf = 0;
    let lastCraft = -1;

    const measure = () => {
      const r = sec.getBoundingClientRect();
      const span = Math.max(1, sec.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / span));
      target = p * (n - 1) * step;
    };

    const paint = () => {
      el.style.transform = `translateZ(${-radius}px) rotateY(${-theta}deg)`;
      const front = Math.round(theta / step);
      cards.forEach((c, i) => {
        let rel = (i * step - theta) % 360;
        if (rel > 180) rel -= 360;
        if (rel < -180) rel += 360;
        const on = Math.abs(rel) < 96;
        c.style.visibility = on ? "visible" : "hidden";
        c.classList.toggle("is-front", i === front);
        const v = c.querySelector("video");
        if (v) (on && visible && !reduced ? v.play().catch(() => {}) : v.pause());
      });
      const craft = CARDS[Math.min(n - 1, Math.max(0, front))].ci;
      if (craft !== lastCraft) {
        lastCraft = craft;
        setActive(craft);
      }
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      measure();
      theta += (target - theta) * (reduced ? 1 : 0.09);
      paint();
    };
    raf = requestAnimationFrame(tick);
    measure();
    theta = target;
    paint();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(sec);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", layout);
    };
  }, []);

  const craft = CRAFTS[active];

  return (
    <section ref={root} id="studio" className="spin" aria-labelledby="spin-title" data-ink-zone>
      <div className="spin__stage">
        <div className="spin__tilt">
          <div ref={ring} className="spin__ring">
            {CARDS.map(({ card }, i) => (
              <figure key={i} className={`spin__card ${card.kind === "word" ? `spin__card--word is-${card.tone}` : ""}`}>
                {card.kind === "word" ? (
                  <span aria-hidden="true">{card.text}</span>
                ) : card.kind === "img" ? (
                  <>
                    <img src={`/showcase/${card.src}`} alt={card.alt} width={1200} height={1500} loading="lazy" decoding="async" />
                    <figcaption>{card.cap}</figcaption>
                  </>
                ) : (
                  <>
                    <video src={`/intro/${card.clip}.mp4`} muted loop playsInline preload="metadata" aria-hidden="true" />
                    <figcaption>{card.cap}</figcaption>
                  </>
                )}
              </figure>
            ))}
          </div>
        </div>

        <div className="spin__hud">
          <h2 id="spin-title" className="spin__title">
            What we make
          </h2>
          <p className="spin__count">
            {active + 1} of {CRAFTS.length}
          </p>
          <div key={craft.name} className="spin__note">
            <h3>{craft.name}</h3>
            <p>{craft.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
