import fallbackHero from "@/assets/water/water-hero-main.webp";
import fallbackRepair from "@/assets/drywall/drywall-main.webp";

/**
 * Storm photos live in src/assets/storm/. Drop a file in with one of these
 * names (.jpg, .jpeg, .png or .webp) and the page picks it up automatically:
 *
 *   flooded_road_california   hero (credit: Sarah Stierch, CC BY 4.0, Wikimedia Commons)
 *   ceiling_water_stain       card: ceiling stains (CC0)
 *   wet_drywall_removal       card: damp walls (FEMA, public domain)
 *   flooded_room_floor        card: warped flooring (FEMA, public domain)
 *   window_sill_moisture      card: windows and doors (FEMA, public domain)
 *   mold_on_wall              card: musty odors / mold (FEMA, public domain)
 *   flooded_garage            card: garage and foundation (FEMA, public domain)
 *   drywall_repair            "We know what you're going through" (FEMA, public domain)
 *
 * Until a photo is added, the hero and repair image fall back to existing
 * site photos and the warning-sign cards show without an image.
 */
const files = import.meta.glob("/src/assets/storm/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
}) as Record<string, string>;

const find = (name: string): string | undefined =>
  Object.entries(files).find(([path]) => path.split("/").pop()?.replace(/\.[^.]+$/, "") === name)?.[1];

const heroPhoto = find("flooded_road_california");

export const STORM_IMAGES = {
  hero: heroPhoto ?? fallbackHero,
  /** True only when the original Wikimedia hero photo is in place, so its credit line is shown. */
  heroIsOriginal: Boolean(heroPhoto),
  repair: find("drywall_repair") ?? fallbackRepair,
  cards: [
    find("ceiling_water_stain"),
    find("wet_drywall_removal"),
    find("flooded_room_floor"),
    find("window_sill_moisture"),
    find("mold_on_wall"),
    find("flooded_garage"),
  ],
};
