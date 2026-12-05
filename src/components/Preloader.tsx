"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

/*
  The preloader. The count is the name: three reels spin and land on
  6, 2, 6 while the letters of "studio" drift in from wherever they were
  and close up beside it, and a small star draws itself between the two.
  A dimmed clip plays behind. Then the whole plate lifts like a curtain
  and the hero is underneath. Click, tap or any key skips it.
  The older film-reel intro is kept in Intro.tsx, unused.
*/
const TARGET = [6, 2, 6];
const WORD = "studio".split("");
const CRAFTS = ["Film", "Stills", "Web", "CRM"];

export function Preloader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const html = document.documentElement;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      html.classList.remove("is-loading");
      html.classList.add("is-loaded");
      // Hide rather than detach: React owns this node.
      el.querySelectorAll("video").forEach((v) => v.pause());
      el.style.display = "none";
      el.setAttribute("aria-hidden", "true");
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    html.classList.add("is-loading");
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const q = <T extends Element>(s: string) =>
      Array.from(el.querySelectorAll<T>(s));
    const mark = el.querySelector<HTMLElement>(".pl-mark");
    const craft = el.querySelector<HTMLElement>(".pl-craft");

    // Size the name to span the plate, whatever the screen.
    const fit = () => {
      if (!mark) return;
      mark.style.fontSize = "100px";
      const room =
        el.clientWidth - 2 * parseFloat(getComputedStyle(el).paddingLeft);
      mark.style.fontSize = `${(100 * room) / mark.offsetWidth}px`;
    };
    fit();
    window.addEventListener("resize", fit);

    const rnd = gsap.utils.random;
    // Built inside a context so a remount (React runs effects twice in dev)
    // puts every letter back before the timeline is built again.
    let tl!: gsap.core.Timeline;
    const ctx = gsap.context(() => {
      tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
      tl.to(
        ".pl-bg",
        { opacity: 0.42, scale: 1, duration: 2.4, ease: "power2.out" },
        0,
      )
        // the reels: each spins down its column and lands on its digit, one after the other
        .fromTo(
          q<HTMLElement>(".pl-reel__col"),
          { yPercent: 0 },
          {
            yPercent: (i) => -100 * (1 - 1 / (10 * (i + 1) + TARGET[i] + 1)),
            duration: (i) => 1.5 + i * 0.35,
            ease: "power4.inOut",
          },
          0.1,
        )
        .from(q(".pl-reel"), { opacity: 0, duration: 0.5, stagger: 0.12 }, 0.1)
        // the letters: scattered and turned, then they close up into the word
        .from(
          q(".pl-ch"),
          {
            x: () => `${rnd(-9, 9)}vw`,
            y: () => `${rnd(-34, -8)}vh`,
            rotation: () => rnd(-40, 40),
            opacity: 0,
            filter: "blur(10px)",
            duration: 1.5,
            stagger: { each: 0.09, from: "random" },
          },
          0.75,
        )
        // the star: eight rays, drawn one at a time from the middle
        .from(
          q(".pl-star line"),
          {
            scale: 0,
            transformOrigin: "50% 50%",
            duration: 0.6,
            stagger: 0.05,
          },
          1.5,
        )
        .to(
          ".pl-star",
          { rotation: 180, duration: 2.2, ease: "power2.out" },
          1.5,
        )
        .from(
          q(".pl-line > span"),
          { yPercent: 110, duration: 0.9, stagger: 0.08 },
          1.2,
        )
        .from([".pl-meta", ".pl-skip"], { opacity: 0, duration: 0.6 }, 1.4)
        // the curtain
        .addLabel("out", 3.5)
        .to(
          q(".pl-line > span"),
          { yPercent: -110, duration: 0.6, ease: "power3.in", stagger: 0.04 },
          "out",
        )
        .to([".pl-meta", ".pl-skip"], { opacity: 0, duration: 0.3 }, "out")
        .to(
          ".pl-mark",
          { yPercent: -38, duration: 1.15, ease: "expo.inOut" },
          "out+=0.15",
        )
        .to(
          el,
          { clipPath: "inset(0 0 100% 0)", duration: 1.15, ease: "expo.inOut" },
          "out+=0.15",
        )
        .call(() => html.classList.add("is-loaded"), undefined, "out+=0.6")
        .call(done, undefined, ">");
    }, el);

    // the craft word in the corner turns over while the reels spin
    let k = 0;
    const turn = window.setInterval(() => {
      k = (k + 1) % CRAFTS.length;
      if (craft) craft.textContent = CRAFTS[k];
    }, 620);

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      fit();
      el.classList.add("is-ready");
      tl.play();
    };
    document.fonts.ready.then(start);
    const ceiling = window.setTimeout(start, 1500);

    const skip = () => {
      if (finished) return;
      start();
      if (tl.time() < tl.labels.out) tl.seek("out");
    };
    el.addEventListener("click", skip);
    window.addEventListener("keydown", skip);

    return () => {
      window.clearTimeout(ceiling);
      window.clearInterval(turn);
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", skip);
      el.removeEventListener("click", skip);
      ctx.revert();
    };
  }, []);

  return (
    <div ref={root} className="pl">
      <video
        className="pl-bg"
        src="/intro/dusk.mp4"
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        aria-hidden="true"
      />
      <div className="pl-top">
        <p className="pl-copy">
          <span className="pl-line">
            <span>Films, and the websites</span>
          </span>
          <span className="pl-line">
            <span>they play in. One team,</span>
          </span>
          <span className="pl-line">
            <span>camera to code.</span>
          </span>
        </p>
        <p className="pl-meta" aria-hidden="true">
          Loading <span className="pl-craft">{CRAFTS[0]}</span>
        </p>
      </div>
      <p className="pl-mark" aria-label="626 studio">
        <span className="pl-num" aria-hidden="true">
          {TARGET.map((d, i) => (
            <span key={i} className="pl-reel">
              <span className="pl-reel__col">
                {Array.from({ length: 10 * (i + 1) + d + 1 }, (_, n) => (
                  <span key={n}>{n % 10}</span>
                ))}
              </span>
            </span>
          ))}
        </span>
        <svg className="pl-star" viewBox="0 0 100 100" aria-hidden="true">
          {[0, 45, 90, 135].map((a) => (
            <line
              key={a}
              x1="50"
              y1="6"
              x2="50"
              y2="94"
              transform={`rotate(${a} 50 50)`}
            />
          ))}
        </svg>
        <span className="pl-word" aria-hidden="true">
          {WORD.map((c, i) => (
            <span key={i} className="pl-ch">
              {c}
            </span>
          ))}
        </span>
      </p>
      <button type="button" className="pl-skip">
        Skip intro
      </button>
    </div>
  );
}
