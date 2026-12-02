"use client";

import { useEffect, useRef } from "react";
import { landscape, portrait, src, type Shot } from "@/lib/showcase";

/*
  The project ring. Cards stand on the inside of a wide circle, so the
  middle one sits flat and the ones at the edges swing toward you. The
  ring turns to the right on its own; dragging it or scrolling the page
  pushes it faster, and it eases back to its own pace.
*/
type Card = { kind: "img"; shot: Shot } | { kind: "vid"; clip: string };

const CARDS: Card[] = (() => {
  const pics: Card[] = [...portrait, ...landscape].map((shot) => ({ kind: "img" as const, shot }));
  const clips: Card[] = ["neon", "shades", "model", "dusk"].map((clip) => ({ kind: "vid" as const, clip }));
  const out: Card[] = [];
  let c = 0;
  pics.forEach((p, i) => {
    out.push(p);
    if (i % 4 === 3 && c < clips.length) out.push(clips[c++]);
  });
  return out.slice(0, 16);
})();

export function Showcase() {
  const root = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sec = root.current;
    const el = ring.current;
    if (!sec || !el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const n = cards.length;
    const step = 360 / n;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let radius = 900;
    const layout = () => {
      // Cards sit almost shoulder to shoulder: the circle is sized from the card's own width.
      const w = cards[0]?.offsetWidth || 260;
      radius = (n * (w + 16)) / (2 * Math.PI);
      cards.forEach((c, i) => {
        c.style.transform = `rotateY(${i * step}deg) translateZ(${-radius}px)`;
      });
    };
    layout();
    window.addEventListener("resize", layout);

    let theta = 0;
    let vel = 0;
    let visible = false;
    let raf = 0;
    let last = performance.now();
    const AUTO = reduced ? 0 : 5; // degrees per second, to the right

    const paint = () => {
      el.style.transform = `translateZ(${radius}px) rotateY(${theta}deg)`;
      cards.forEach((c, i) => {
        let rel = (i * step + theta) % 360;
        if (rel > 180) rel -= 360;
        if (rel < -180) rel += 360;
        const on = Math.abs(rel) < 72;
        c.style.visibility = on ? "visible" : "hidden";
        const v = c.querySelector("video");
        if (v) (on && visible ? v.play().catch(() => {}) : v.pause());
      });
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      theta += (AUTO + vel) * dt;
      vel *= Math.pow(0.9, dt * 60);
      if (Math.abs(vel) < 0.01) vel = 0;
      paint();
    };
    raf = requestAnimationFrame(tick);
    paint();

    // Drag to spin.
    let dragging = false;
    let px = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      px = e.clientX;
      sec.classList.add("is-dragging");
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - px;
      px = e.clientX;
      theta += dx * 0.09;
      vel = dx * 5;
    };
    const up = () => {
      dragging = false;
      sec.classList.remove("is-dragging");
    };
    const stage = el.parentElement as HTMLElement;
    stage.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);

    // Scrolling the page pushes the ring along.
    let sy = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - sy;
      sy = window.scrollY;
      if (visible && !reduced) vel += Math.max(-60, Math.min(60, dy * 0.9));
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) cards.forEach((c) => c.querySelector("video")?.pause());
    });
    io.observe(sec);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", layout);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      stage.removeEventListener("pointerdown", down);
    };
  }, []);

  return (
    <section ref={root} id="work" className="showcase" aria-labelledby="showcase-title">
      <div className="showcase__stage">
        <div ref={ring} className="showcase__ring">
          {CARDS.map((c, i) => (
            <figure key={i} className="showcase__card">
              {c.kind === "img" ? (
                <img src={src(c.shot)} alt={c.shot.description} width={1200} height={1500} loading="lazy" decoding="async" draggable={false} />
              ) : (
                <video src={`/intro/${c.clip}.mp4`} muted loop playsInline preload="metadata" aria-hidden="true" />
              )}
            </figure>
          ))}
        </div>
      </div>

      <div className="showcase__foot">
        <h2 id="showcase-title" className="showcase__name">
          626
        </h2>
        <div className="showcase__copy">
          <a className="showcase__cta" href="#contact">
            Let&rsquo;s connect
          </a>
          <p>Turning loose ideas into films and sites with a clear point of view. Direction, camera and code that make people stop scrolling.</p>
        </div>
      </div>
    </section>
  );
}
