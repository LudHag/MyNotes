// Mirrors the podcast values of Taddy's Genre enum: https://ax0.taddy.org/docs/schema.graphql
const SUBGENRES = {
  ARTS: [
    "BOOKS",
    "DESIGN",
    "FASHION_AND_BEAUTY",
    "FOOD",
    "PERFORMING_ARTS",
    "VISUAL_ARTS",
  ],
  BUSINESS: [
    "CAREERS",
    "ENTREPRENEURSHIP",
    "INVESTING",
    "MANAGEMENT",
    "MARKETING",
    "NON_PROFIT",
  ],
  COMEDY: ["IMPROV", "INTERVIEWS", "STANDUP"],
  EDUCATION: ["COURSES", "HOW_TO", "LANGUAGE_LEARNING", "SELF_IMPROVEMENT"],
  FICTION: ["COMEDY_FICTION", "DRAMA", "SCIENCE_FICTION"],
  GOVERNMENT: [],
  HEALTH_AND_FITNESS: [
    "ALTERNATIVE_HEALTH",
    "FITNESS",
    "MEDICINE",
    "MENTAL_HEALTH",
    "NUTRITION",
    "SEXUALITY",
  ],
  HISTORY: [],
  KIDS_AND_FAMILY: [
    "EDUCATION_FOR_KIDS",
    "PARENTING",
    "PETS_AND_ANIMALS",
    "STORIES_FOR_KIDS",
  ],
  LEISURE: [
    "ANIMATION_AND_MANGA",
    "AUTOMOTIVE",
    "AVIATION",
    "CRAFTS",
    "GAMES",
    "HOBBIES",
    "HOME_AND_GARDEN",
    "VIDEO_GAMES",
  ],
  MUSIC: ["COMMENTARY", "HISTORY", "INTERVIEWS"],
  NEWS: [
    "BUSINESS",
    "COMMENTARY",
    "DAILY_NEWS",
    "ENTERTAINMENT",
    "POLITICS",
    "SPORTS",
    "TECH",
  ],
  RELIGION_AND_SPIRITUALITY: [
    "BUDDHISM",
    "CHRISTIANITY",
    "HINDUISM",
    "ISLAM",
    "JUDAISM",
    "RELIGION",
    "SPIRITUALITY",
  ],
  SCIENCE: [
    "ASTRONOMY",
    "CHEMISTRY",
    "EARTH_SCIENCES",
    "LIFE_SCIENCES",
    "MATHEMATICS",
    "NATURAL_SCIENCES",
    "NATURE",
    "PHYSICS",
    "SOCIAL_SCIENCES",
  ],
  SOCIETY_AND_CULTURE: [
    "DOCUMENTARY",
    "PERSONAL_JOURNALS",
    "PHILOSOPHY",
    "PLACES_AND_TRAVEL",
    "RELATIONSHIPS",
  ],
  SPORTS: [
    "BASEBALL",
    "BASKETBALL",
    "CRICKET",
    "FANTASY_SPORTS",
    "FOOTBALL",
    "GOLF",
    "HOCKEY",
    "RUGBY",
    "RUNNING",
    "SOCCER",
    "SWIMMING",
    "TENNIS",
    "VOLLEYBALL",
    "WILDERNESS",
    "WRESTLING",
  ],
  TECHNOLOGY: [],
  TRUE_CRIME: [],
  TV_AND_FILM: [
    "AFTER_SHOWS",
    "FILM_REVIEWS",
    "HISTORY",
    "INTERVIEWS",
    "TV_REVIEWS",
  ],
} as const;

type Category = keyof typeof SUBGENRES;

type Subgenre = {
  [C in Category]: `${C}_${(typeof SUBGENRES)[C][number]}`;
}[Category];

export type Genre = `PODCASTSERIES_${Category | Subgenre}`;

function genreLabel(name: string): string {
  return name
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b(?!and\b|for\b|to\b)\w/g, (letter) => letter.toUpperCase())
    .replace(/\bTv\b/g, "TV");
}

export const GENRE_GROUPS = Object.entries(SUBGENRES).map(
  ([category, subgenres]) => ({
    label: genreLabel(category),
    options: [
      {
        value: `PODCASTSERIES_${category}` as Genre,
        label: genreLabel(category),
      },
      ...subgenres.map((subgenre) => ({
        value: `PODCASTSERIES_${category}_${subgenre}` as Genre,
        label: genreLabel(subgenre),
      })),
    ],
  }),
);

const GENRES = new Set<string>(
  GENRE_GROUPS.flatMap((group) => group.options.map((option) => option.value)),
);

export function isGenre(value: string): value is Genre {
  return GENRES.has(value);
}

const GENRE_LABELS = new Map<string, string>(
  GENRE_GROUPS.flatMap((group) =>
    group.options.map((option) => [option.value, option.label]),
  ),
);

/** Readable names for Taddy genre values. Unknown values are left out. */
export function genreNames(values: string[]): string[] {
  return values.flatMap((value) => GENRE_LABELS.get(value) ?? []);
}
