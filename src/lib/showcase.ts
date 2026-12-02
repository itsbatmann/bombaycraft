import credits from "../../public/showcase/credits.json";

/* The pictures sourced for the hero grid and the project ring (free licence; see public/showcase/credits.json). */
export type Shot = { file: string; orientation: "portrait" | "landscape"; description: string };

export const shots = credits as Shot[];
export const landscape = shots.filter((s) => s.orientation === "landscape");
export const portrait = shots.filter((s) => s.orientation === "portrait");
export const src = (s: Shot) => `/showcase/${s.file}`;
