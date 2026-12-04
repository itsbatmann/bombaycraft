/* One centred sentence, and the proof of it underneath. */
export function Statement() {
  return (
    <section className="say" aria-labelledby="say-title">
      <h2 id="say-title" className="sr-only">
        One team
      </h2>
      <p className="say__text" data-reveal>
        626 is one team from the first frame to the last deploy. The people who light the shot write the site that plays it.
      </p>
      <ul className="say__facts" data-reveal style={{ ["--d" as string]: "120ms" }}>
        <li>
          <strong>4</strong> crafts under one roof
        </li>
        <li>
          <strong>1</strong> crew, script to server
        </li>
        <li>
          <strong>0</strong> hand-offs between agencies
        </li>
      </ul>
    </section>
  );
}
