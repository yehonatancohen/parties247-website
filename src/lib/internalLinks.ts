// Single source of truth for cross-page internal linking.
//
// Two parallel taxonomies exist on this site (hand-built /genre/* + /audience/*,
// and /parties/* from seoparties.ts) and several of them target the same query
// cluster. Internal links are an instruction to Google about which URL owns which
// anchor text, so every cross-link block on the site pulls its targets from the
// ONE map below. Rule of ownership:
//   • city query cluster        → /cities/{slug}
//   • music-genre query cluster → /genre/{slug}
//   • audience query cluster    → /audience/{slug}  (18+ is the proven exception on /parties/*)
//   • time-bound / niche vibe   → /parties/{slug}
// We only ever link to a page that actually renders inventory — linking to an
// empty listing page is a net-negative quality signal.

import { isTeenAge } from '@/lib/age';
import { HolidayDef, HolidayWindow, getNearHoliday, getUpcomingHolidayLinks } from "@/lib/holidays";

export type CrossLink = { label: string; href: string };

// ---- City ----------------------------------------------------------------

export const CITY_HEBREW_NAMES: Record<string, string> = {
  "tel-aviv": "תל אביב",
  "haifa": "חיפה",
  "jerusalem": "ירושלים",
  "rishon-lezion": "ראשון לציון",
  "petah-tikva": "פתח תקווה",
  "ashdod": "אשדוד",
  "netanya": "נתניה",
  "beer-sheva": "באר שבע",
  "holon": "חולון",
  "bnei-brak": "בני ברק",
  "ramat-gan": "רמת גן",
  "rehovot": "רחובות",
  "bat-yam": "בת ים",
  "herzliya": "הרצליה",
  "kfar-saba": "כפר סבא",
  "eilat": "אילת",
  "tiberias": "טבריה",
};

// Cities whose listing page reliably resolves upcoming events (backend `areas`
// tagging + the Hebrew city tag). Everything else falls back to a thin template
// and must NOT be linked to prominently or indexed.
// Petah Tikva and Rishon LeZion joined once the backend started tagging those
// cities in `areas` (2026-12-03). Any other city page indexes itself only while it
// has MIN_CITY_PARTIES_TO_INDEX upcoming parties (see cities/[city]/page.tsx).
export const CITIES_WITH_INVENTORY = ["tel-aviv", "haifa", "eilat", "petah-tikva", "rishon-lezion"] as const;
export const MIN_CITY_PARTIES_TO_INDEX = 3;

// Maps a backend `areas` key (lowercase English) OR the Hebrew city name to a
// city page slug.
const AREA_TO_CITY_SLUG: Record<string, string> = {
  "tel aviv": "tel-aviv",
  "tel-aviv": "tel-aviv",
  "haifa": "haifa",
  "eilat": "eilat",
  "jerusalem": "jerusalem",
  "petah tikva": "petah-tikva",
  "rishon lezion": "rishon-lezion",
  "herzliya": "herzliya",
  "netanya": "netanya",
  "beer sheva": "beer-sheva",
  "ashdod": "ashdod",
  "tiberias": "tiberias",
};

const HEBREW_CITY_TO_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(CITY_HEBREW_NAMES).map(([slug, he]) => [he, slug]),
);
HEBREW_CITY_TO_SLUG["תל-אביב"] = "tel-aviv";

/** Resolve a city page slug from a party's `areas` array, tags and location string. */
export function resolveCitySlug(opts: {
  areas?: string[];
  tags?: string[];
  locationName?: string;
}): string | null {
  // An indexed city page first (Herzliya parties also carry "tel aviv"), so the
  // event page's link goes to a page that can rank rather than a thin one.
  const areaHits = (opts.areas ?? [])
    .map((a) => AREA_TO_CITY_SLUG[a.toLowerCase().trim()])
    .filter((slug): slug is string => Boolean(slug));
  const indexed = areaHits.find((slug) => (CITIES_WITH_INVENTORY as readonly string[]).includes(slug));
  if (indexed ?? areaHits[0]) return indexed ?? areaHits[0];
  for (const tag of opts.tags ?? []) {
    const hit = HEBREW_CITY_TO_SLUG[tag.trim()];
    if (hit) return hit;
  }
  const loc = (opts.locationName ?? "").toLowerCase();
  if (loc.includes("tel aviv") || loc.includes("tel-aviv")) return "tel-aviv";
  if (loc.includes("haifa")) return "haifa";
  if (loc.includes("eilat")) return "eilat";
  return null;
}

// ---- Genre -------------------------------------------------------------------

// party.musicType → /genre slug
export const MUSIC_TYPE_TO_GENRE_SLUG: Record<string, string> = {
  "טכנו": "techno-music",
  "טראנס": "trance-music",
  "האוס": "house-music",
  "מיינסטרים": "mainstream-music",
};

export const GENRE_HE_LABEL: Record<string, string> = {
  "techno-music": "מסיבות טכנו",
  "rave-parties": "רייבים בישראל",
  "house-music": "מסיבות האוס",
  "mainstream-music": "מסיבות מיינסטרים",
  "trance-music": "מסיבות טראנס",
  "hip-hop-music": "מסיבות היפ־הופ",
};

// ---- Audience --------------------------------------------------------------

export const AUDIENCE_HE_LABEL: Record<string, string> = {
  "teenage-parties": "מסיבות נוער",
  "student-parties": "מסיבות סטודנטים",
  "soldier-parties": "מסיבות חיילים",
  "24plus-parties": "מסיבות 24+",
};

/** Resolve an audience page slug from a party's age field / tags. */
export function resolveAudienceSlug(opts: { age?: string; tags?: string[] }): string | null {
  const age = opts.age ?? "";
  const tags = opts.tags ?? [];
  if (isTeenAge(age) || tags.some((t) => t.includes("נוער"))) return "teenage-parties";
  if (tags.some((t) => t.toLowerCase().includes("student") || t.includes("סטוד"))) return "student-parties";
  if (tags.some((t) => t.toLowerCase().includes("soldier") || t.includes("חייל"))) return "soldier-parties";
  if (age === "21+" || tags.some((t) => t.includes("24") || t.includes("25"))) return "24plus-parties";
  return null;
}

// ---- Curated cross-link sets ----------------------------------------------
//
// `buildExploreLinks` returns the "explore more" chips for a given page. It
// always points OUT of the current cluster and only at inventory-backed owners.

const CITY_LINK = (slug: string): CrossLink => ({
  label: `מסיבות ב${CITY_HEBREW_NAMES[slug] ?? slug}`,
  href: `/cities/${slug}`,
});
const GENRE_LINK = (slug: string): CrossLink => ({
  label: GENRE_HE_LABEL[slug] ?? slug,
  href: `/genre/${slug}`,
});

// Owners that always render inventory — safe universal link targets.
const CORE_GENRES: CrossLink[] = [
  GENRE_LINK("hip-hop-music"),
  GENRE_LINK("house-music"),
  GENRE_LINK("mainstream-music"),
  GENRE_LINK("techno-music"),
  GENRE_LINK("rave-parties"),
  GENRE_LINK("trance-music"),
];
const CORE_CITIES: CrossLink[] = CITIES_WITH_INVENTORY.map(CITY_LINK);
const GUIDE_TECHNO_CLUBS: CrossLink = { label: "מדריך מועדוני טכנו בתל אביב", href: "/articles/מדריך-מועדוני-טכנו-בתל-אביב" };
const GUIDE_TLV: CrossLink = { label: "המדריך המלא למסיבות בתל אביב", href: "/articles/מדריך-מסיבות-תל-אביב" };
const GUIDE_EILAT: CrossLink = { label: "מסיבות ופסטיבלים באילת 2026", href: "/articles/מדריך-מסיבות-אילת-2026" };
const GUIDE_RAVES: CrossLink = { label: "רייבים בישראל – מדריך למתחילים", href: "/articles/מדריך-רייבים-בישראל" };

const GUIDES_BY_CITY: Record<string, CrossLink[]> = {
  "tel-aviv": [GUIDE_TLV, GUIDE_TECHNO_CLUBS],
  "eilat": [GUIDE_EILAT],
  "haifa": [GUIDE_RAVES],
};
const GUIDES_DEFAULT: CrossLink[] = [GUIDE_TLV, GUIDE_RAVES, GUIDE_TECHNO_CLUBS];

// A guide written for one year's dates stops being linked once that year is over.
const HOLIDAY_GUIDES: Record<string, CrossLink & { year?: number }> = {
  sylvester: { label: "איך לבחור מסיבת סילבסטר בתל אביב", href: "/articles/מדריך-מסיבות-סילבסטר-תל-אביב" },
  purim: { label: "מתי פורים 2027 ובאיזה ערב חוגגים", href: "/articles/מתי-פורים-2027-ואיפה-חוגגים", year: 2027 },
};

export function getHolidayGuide(def: HolidayDef, window: HolidayWindow): CrossLink | undefined {
  const guide = HOLIDAY_GUIDES[def.slug];
  return guide && (!guide.year || guide.year === window.year) ? { label: guide.label, href: guide.href } : undefined;
}

/** The coming holiday's guide, first in every guides list while that holiday is near. */
function getSeasonalGuides(): CrossLink[] {
  const near = getNearHoliday();
  const guide = near && getHolidayGuide(near.def, near.window);
  return guide ? [guide] : [];
}

// Computed per-call (not a module-level const) so order and years always follow
// the next upcoming occurrence. rosh-hashana isn't in HOLIDAYS, so it goes last.
function getHolidayLinks(): CrossLink[] {
  return [...getUpcomingHolidayLinks(), { label: "מסיבות ראש השנה", href: "/rosh-hashana" }];
}

export type ExploreContext =
  | { kind: "city"; slug: string }
  | { kind: "genre"; slug: string }
  | { kind: "audience"; slug: string }
  | { kind: "holiday"; slug: string };

export type ExploreGroup = { heading: string; links: CrossLink[] };

export function buildExploreLinks(ctx: ExploreContext): ExploreGroup[] {
  const groups: ExploreGroup[] = [];

  if (ctx.kind === "city") {
    groups.push({ heading: "לפי סגנון מוזיקה", links: CORE_GENRES });
    groups.push({
      heading: "ערים נוספות",
      links: CORE_CITIES.filter((l) => l.href !== `/cities/${ctx.slug}`),
    });
    groups.push({ heading: "לפי קהל", links: [{ label: "מסיבות 18 פלוס בתל אביב", href: "/parties/18-plus-parties-tel-aviv" }] });
    groups.push({ heading: "מדריכים וחגים", links: [...getSeasonalGuides(), ...(GUIDES_BY_CITY[ctx.slug] ?? GUIDES_DEFAULT), ...getHolidayLinks()] });
  }

  if (ctx.kind === "genre") {
    groups.push({
      heading: "סגנונות נוספים",
      links: CORE_GENRES.filter((l) => l.href !== `/genre/${ctx.slug}`),
    });
    groups.push({ heading: "לפי עיר", links: CORE_CITIES });
    groups.push({ heading: "מדריכים וחגים", links: [...getSeasonalGuides(), ...GUIDES_DEFAULT, ...getHolidayLinks()] });
  }

  if (ctx.kind === "audience") {
    groups.push({ heading: "לפי עיר", links: CORE_CITIES });
    groups.push({ heading: "לפי סגנון מוזיקה", links: CORE_GENRES });
    groups.push({ heading: "עוד קהלים", links: [{ label: "מסיבות 18 פלוס בתל אביב", href: "/parties/18-plus-parties-tel-aviv" }] });
    groups.push({ heading: "מדריכים וחגים", links: [...getSeasonalGuides(), ...GUIDES_DEFAULT, ...getHolidayLinks()] });
  }

  if (ctx.kind === "holiday") {
    groups.push({ heading: "מדריכים וחגים נוספים", links: [...getSeasonalGuides(), ...getHolidayLinks().filter((l) => l.href !== `/${ctx.slug}`)] });
    groups.push({ heading: "לפי עיר", links: CORE_CITIES });
    groups.push({ heading: "לפי סגנון מוזיקה", links: CORE_GENRES });
  }

  // never return an empty group
  return groups.filter((g) => g.links.length > 0);
}

// ---- Tags --------------------------------------------------------------------

/**
 * Where a tag chip on an event page goes: the page that owns the topic when there
 * is one, otherwise /all-parties filtered to that tag. `holidaySlug` is the
 * holiday the party belongs to, so "free alcohol" on a Purim party stays in Purim.
 */
export function tagHref(tag: string, holidaySlug?: string): string {
  const t = tag.toLowerCase();
  if (t.includes("פורים") || t.includes("purim")) return "/purim";
  if (t.includes("סוכות")) return "/sukkot";
  if (t.includes("ראש השנה")) return "/rosh-hashana";
  if (t.includes("אלכוהול חופשי")) return holidaySlug === "purim" ? "/purim/free-alcohol" : "/parties/free-alcohol-parties-tel-aviv";
  if (t.includes("טכנו") || t.includes("techno")) return "/genre/techno-music";
  if (t.includes("האוס") || t.includes("house")) return "/genre/house-music";
  if (t.includes("מיינסטרים") || t.includes("mainstream") || t.includes("פופ")) return "/genre/mainstream-music";
  if (t.includes("רייב") || t.includes("rave")) return "/genre/rave-parties";
  if (t.includes("סטודנט")) return "/audience/student-parties";
  if (t.includes("חייל")) return "/audience/soldier-parties";
  if (t.includes("נוער")) return "/audience/teenage-parties";
  if (t.includes("24+") || t.includes("25+")) return "/audience/24plus-parties";
  if (t.includes("18")) return "/parties/18-plus-parties-tel-aviv";
  if (t.includes("תל אביב") || t.includes("tel aviv")) return "/cities/tel-aviv";
  if (t.includes("חיפה") || t.includes("haifa")) return "/cities/haifa";
  if (t.includes("אילת") || t.includes("eilat")) return "/cities/eilat";
  return `/all-parties?tags=${encodeURIComponent(tag)}`;
}
