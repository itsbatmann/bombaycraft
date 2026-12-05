"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/*
  Entrances that fire once and pictures that drift a few percent inside
  their frames. Rendered last inside the page, so it runs only after the
  page's own markup has hydrated and never writes styles React is about
  to compare.
*/
export function PageMotion() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          reveal.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => reveal.observe(el));

    // Dark chapters turn the fixed header white while they sit under it.
    const html = document.documentElement;
    const zones = new Set<Element>();
    const ink = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) zones.add(e.target);
          else if (zones.delete(e.target) && zones.size === 0) html.dataset.ink = "dark";
        }
        if (zones.size) html.dataset.ink = "light";
      },
      { rootMargin: "-2px 0px -94% 0px" },
    );
    document.querySelectorAll("[data-ink-zone]").forEach((el) => ink.observe(el));

    const ctx = gsap.context(() => {
      if (reduced) return;
      // Things hung at their own height drift at their own pace.
      for (const el of gsap.utils.toArray<HTMLElement>("[data-float]")) {
        const k = Number(el.dataset.float) || 1;
        gsap.fromTo(el, { y: 60 * k }, { y: -60 * k, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      }
      // Archive columns slide opposite ways with the scroll.
      for (const el of gsap.utils.toArray<HTMLElement>("[data-drift]")) {
        const k = Number(el.dataset.drift) || 1;
        gsap.fromTo(el, { yPercent: -9 * k }, { yPercent: 9 * k, ease: "none", scrollTrigger: { trigger: el.parentElement?.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true } });
      }
      // Each stacked card eases back as the next one slides over it.
      const stack = gsap.utils.toArray<HTMLElement>("[data-stack]");
      stack.forEach((card, i) => {
        const next = stack[i + 1];
        if (!next) return;
        gsap.to(card, { scale: 0.93, ease: "none", scrollTrigger: { trigger: next, start: "top bottom", end: "top 20%", scrub: true } });
      });
      for (const el of gsap.utils.toArray<HTMLElement>("[data-parallax]")) {
        gsap.fromTo(
          el,
          { yPercent: -5 },
          { yPercent: 5, ease: "none", scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true } },
        );
      }
    });

    // The work cards lean a few degrees toward the pointer, and settle back when it leaves.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cards = Array.from(document.querySelectorAll<HTMLElement>(".card"));
    const onMove = (e: PointerEvent) => {
      const card = e.currentTarget as HTMLElement;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--ry", `${x * 6}deg`);
      card.style.setProperty("--rx", `${-y * 6}deg`);
    };
    const onLeave = (e: PointerEvent) => {
      const card = e.currentTarget as HTMLElement;
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
    };
    if (fine && !reduced) {
      cards.forEach((c) => {
        c.addEventListener("pointermove", onMove);
        c.addEventListener("pointerleave", onLeave);
      });
    }

    return () => {
      reveal.disconnect();
      ink.disconnect();
      ctx.revert();
      cards.forEach((c) => {
        c.removeEventListener("pointermove", onMove);
        c.removeEventListener("pointerleave", onLeave);
      });
    };
  }, []);

  return null;
}
