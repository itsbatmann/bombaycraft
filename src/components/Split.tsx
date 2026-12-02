/*
  Shot here. Built here. One screen cut in two: the camera's half and the
  code's half, with the studio's mark where they meet. Each half widens a
  little under the pointer.
*/
export function Split() {
  return (
    <section className="split" aria-labelledby="split-title" data-ink-zone>
      <h2 id="split-title" className="sr-only">
        Shot here. Built here.
      </h2>
      <div className="split__half">
        <img src="/showcase/s09.jpg" alt="Extreme macro of a blue-green eye" width={1600} height={1067} loading="lazy" decoding="async" data-parallax />
        <p data-reveal>Shot here.</p>
      </div>
      <div className="split__half">
        <video src="/intro/road.mp4" muted loop playsInline autoPlay preload="metadata" aria-hidden="true" />
        <p data-reveal style={{ ["--d" as string]: "120ms" }}>
          Built here.
        </p>
      </div>
      <span className="split__mark" aria-hidden="true">
        626
      </span>
    </section>
  );
}
