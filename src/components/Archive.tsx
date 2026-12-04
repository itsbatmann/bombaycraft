import { shots, src } from "@/lib/showcase";

/*
  The archive wall: five columns of work on a tilted plane, neighbouring
  columns sliding opposite ways as the page scrolls, with one word across
  the middle.
*/
const CLIPS = ["muse", "shades", "dusk", "model", "grass"];
const COLS = [0, 1, 2, 3, 4].map((c) => {
  const pics = shots.filter((_, i) => i % 5 === c).slice(0, 3);
  return { pics, clip: CLIPS[c] };
});

export function Archive() {
  return (
    <section id="work-archive" className="archive" aria-labelledby="archive-title" data-ink-zone>
      <div className="archive__plane" aria-hidden="true">
        {COLS.map((col, c) => (
          <div key={c} className="archive__col" data-drift={c % 2 ? 1 : -1}>
            {col.pics.slice(0, 2).map((s) => (
              <div key={s.file} className="archive__tile">
                <img src={src(s)} alt="" width={1200} height={900} loading="lazy" decoding="async" />
              </div>
            ))}
            <div className="archive__tile">
              <video src={`/intro/${col.clip}.mp4`} muted loop playsInline autoPlay preload="metadata" />
            </div>
            {col.pics.slice(2).map((s) => (
              <div key={s.file} className="archive__tile">
                <img src={src(s)} alt="" width={1200} height={900} loading="lazy" decoding="async" />
              </div>
            ))}
          </div>
        ))}
      </div>
      <h2 id="archive-title" className="archive__word">
        Archive
      </h2>
      <a className="pill archive__cta" href="#contact">
        Ask for the full reel
      </a>
    </section>
  );
}
