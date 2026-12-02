"use client";

import { useEffect, useRef } from "react";
import { landscape, portrait, src, type Shot } from "@/lib/showcase";

/*
  The opening wall. Three rows of rounded tiles on a dark ground: the top
  and bottom rows drift right, the middle row drifts left, and the name
  sits across the bottom row. The intro reel lands its last frame in
  .hero__panel, so the wall keeps that name.
*/
type Tile = { kind: "img"; shot: Shot } | { kind: "vid"; clip: string };

const img = (shot: Shot | undefined): Tile[] => (shot ? [{ kind: "img", shot }] : []);
const vid = (clip: string): Tile => ({ kind: "vid", clip });

const ROWS: { tiles: Tile[]; dir: "left" | "right"; secs: number }[] = [
  { dir: "right", secs: 80, tiles: [...img(landscape[0]), vid("grass"), ...img(landscape[1]), ...img(portrait[0]), ...img(landscape[2]), vid("wingpink")] },
  { dir: "left", secs: 64, tiles: [...img(portrait[1]), ...img(landscape[3]), vid("runway"), ...img(portrait[2]), ...img(landscape[4]), vid("muse")] },
  { dir: "right", secs: 92, tiles: [...img(landscape[5]), ...img(portrait[3]), vid("road"), ...img(landscape[6]), ...img(portrait[4]), ...img(landscape[7])] },
];

function TileView({ t, hidden }: { t: Tile; hidden?: boolean }) {
  if (t.kind === "vid") {
    return (
      <div className="tile tile--wide">
        <video src={`/intro/${t.clip}.mp4`} muted loop playsInline autoPlay preload="metadata" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className={`tile ${t.shot.orientation === "portrait" ? "tile--tall" : "tile--wide"}`}>
      <img src={src(t.shot)} alt={hidden ? "" : t.shot.description} width={1600} height={1067} loading="eager" decoding="async" />
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const sec = root.current;
    if (!sec) return;
    const html = document.documentElement;
    const io = new IntersectionObserver(
      ([e]) => {
        html.dataset.ink = e.isIntersecting ? "light" : "dark";
        sec.classList.toggle("is-paused", !e.isIntersecting);
        sec.querySelectorAll("video").forEach((v) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
      },
      { rootMargin: "-80px 0px 0px 0px", threshold: 0.05 },
    );
    io.observe(sec);
    return () => {
      io.disconnect();
      delete html.dataset.ink;
    };
  }, []);

  return (
    <section ref={root} className="hero" aria-labelledby="hero-title">
      <div className="hero__panel">
        {ROWS.map((row, i) => (
          <div key={i} className={`hero__row hero__row--${row.dir}`}>
            <div className="hero__track" style={{ animationDuration: `${row.secs}s` }}>
              {[0, 1].map((copy) => (
                <div key={copy} className="hero__set" aria-hidden={copy === 1}>
                  {row.tiles.map((t, k) => (
                    <TileView key={k} t={t} hidden={copy === 1} />
                  ))}
                </div>
              ))}
            </div>
            {i === 2 ? (
              <h1 id="hero-title" className="hero__title">
                <span className="hero__num" data-load style={{ ["--d" as string]: "150ms" }}>
                  626
                </span>
                <span className="hero__dash" aria-hidden="true" data-load style={{ ["--d" as string]: "260ms" }} />
                <span className="hero__name" data-load style={{ ["--d" as string]: "340ms" }}>
                  Studio<sup>®</sup>
                </span>
              </h1>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
