import { REELS_VERSION, WORK } from "@/config/work";

/**
 * Public titles for the reels, used by the home strip, /work and the viewer.
 *
 * The titles describe what is on screen. They are deliberately NOT brand names:
 * several of these films are spec work, and the brand / ctr fields in
 * config/work.ts are placeholders that must not be shown.
 *
 * `focus` is where the subject sits horizontally (0 left, 1 right), so a closed
 * container in the strip shows the subject and not an empty edge.
 */
export type FilmGroup = "Fashion" | "Luxury" | "Commercials" | "Art & music";

export type Film = {
  id: string;
  title: string;
  kind: string;
  group: FilmGroup;
  aspect: number;
  focus: number;
  video: string;
  poster: string;
};

type Meta = Omit<Film, "aspect" | "video" | "poster">;

const META: Meta[] = [
  { id: "reel-0507", title: "Salt riders", kind: "Fashion film", group: "Fashion", focus: 0.6 },
  { id: "gucci", title: "The pink armchair", kind: "Luxury film", group: "Luxury", focus: 0.44 },
  { id: "reel-cold-culture", title: "Aisle nine", kind: "Streetwear film", group: "Fashion", focus: 0.54 },
  { id: "rolex", title: "Time waits for no one", kind: "Watch commercial", group: "Luxury", focus: 0.55 },
  { id: "reel-v2", title: "The sofa ride", kind: "Luxury film", group: "Luxury", focus: 0.42 },
  { id: "freelico", title: "Above the clouds", kind: "Outerwear film", group: "Fashion", focus: 0.51 },
  { id: "reel-0516", title: "Frozen blue", kind: "Music visual", group: "Art & music", focus: 0.56 },
  { id: "reel-6", title: "Office hours", kind: "Streetwear film", group: "Fashion", focus: 0.53 },
  { id: "vemueclo", title: "Wings", kind: "Fashion film", group: "Fashion", focus: 0.52 },
  { id: "reel-dji", title: "First light", kind: "Tech commercial", group: "Commercials", focus: 0.55 },
  { id: "artistic", title: "Making AI beautiful", kind: "Art film", group: "Art & music", focus: 0.36 },
  { id: "reel-0427", title: "House guests", kind: "Streetwear film", group: "Fashion", focus: 0.5 },
  { id: "nike", title: "Found it", kind: "Sportswear commercial", group: "Commercials", focus: 0.5 },
  { id: "reel-0616", title: "Night ride", kind: "Fashion film", group: "Fashion", focus: 0.5 },
  { id: "reel-1754", title: "In motion", kind: "Product commercial", group: "Commercials", focus: 0.45 },
];

export const FILMS: Film[] = META.flatMap((m) => {
  const item = WORK.find((w) => w.video === `/reels/${m.id}.mp4`);
  if (!item?.video) return [];
  return [
    {
      ...m,
      aspect: item.aspect,
      video: `${item.video}?v=${REELS_VERSION}`,
      poster: `/posters/lg/${m.id}.webp`,
    },
  ];
});

/** The home strip shows the first nine; /work shows them all. */
export const STRIP_FILMS = FILMS.slice(0, 9);
export const FILM_GROUPS: FilmGroup[] = ["Fashion", "Luxury", "Commercials", "Art & music"];
export const filmById = (id: string) => FILMS.find((f) => f.id === id);
