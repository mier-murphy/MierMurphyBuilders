export type Answers = {
  sources: string[];
  when: string;
  areas: string[];
  signs: string[];
  safety: string[];
  zip: string;
};

export const QUESTIONS = [
  { key: "source", title: "How did water enter your property?", multi: false, options: ["Floodwater", "Roof or ceiling leak", "Walls, windows or doors", "Garage or foundation", "Unknown source", "Other"] },
  { key: "when", title: "When did you first notice the damage?", multi: false, options: ["Within the last 24 hours", "1–2 days ago", "3–7 days ago", "More than a week ago", "Unsure"] },
  { key: "areas", title: "Which areas are affected?", multi: true, options: ["Walls", "Ceilings", "Flooring", "Kitchen", "Bathroom", "Garage", "Foundation or crawlspace", "Multiple rooms", "Other"] },
  { key: "signs", title: "What warning signs have you noticed?", multi: true, options: ["Standing water", "Damp walls", "Ceiling stains", "Bubbling paint", "Warped flooring", "Musty odor", "Visible mold-like growth", "No visible signs", "Unsure"] },
  { key: "safety", title: "Are there any potential safety concerns?", multi: true, options: ["Water near electrical outlets or equipment", "Sagging ceilings or structural damage", "Potentially contaminated floodwater or sewage", "Gas odor", "None noticed", "Unsure"] },
] as const;

const EXCLUSIVE: Record<string, string> = { signs: "No visible signs", safety: "None noticed", sources: "Unknown source" };

/** Toggle a multi-select option, keeping the "none" option mutually exclusive. */
export function toggleOption(key: string, current: string[], option: string): string[] {
  const none = EXCLUSIVE[key];
  if (current.includes(option)) return current.filter((o) => o !== option);
  if (none && option === none) return [none];
  return [...current.filter((o) => o !== none), option];
}

export const isValidZip = (zip: string) => /^\d{5}$/.test(zip.trim());

export const HAZARDS = ["Water near electrical outlets or equipment", "Sagging ceilings or structural damage", "Potentially contaminated floodwater or sewage", "Gas odor"];

export const SAFETY_GUIDANCE: Record<string, string> = {
  "Gas odor": "Leave the property immediately, avoid switches or flames, and call 911 and your gas utility from a safe location.",
  "Water near electrical outlets or equipment": "Stay out of wet areas near electricity. Do not touch outlets or equipment; contact your utility or a licensed electrician.",
  "Sagging ceilings or structural damage": "Keep everyone away from sagging ceilings or damaged structures. Do not attempt repairs; have a qualified professional evaluate it.",
  "Potentially contaminated floodwater or sewage": "Avoid contact with floodwater or sewage. It may carry bacteria and chemicals; leave cleanup to trained professionals.",
};

export type Category = "Immediate Safety Concern" | "Prompt Professional Assessment Recommended" | "Potential Hidden Moisture Concern" | "Document and Arrange Evaluation";

export function hazardsIn(safety: string[]) {
  return safety.filter((s) => HAZARDS.includes(s));
}

export function categorize(a: Answers): Category {
  if (hazardsIn(a.safety).length) return "Immediate Safety Concern";
  const recent = a.when === "Within the last 24 hours" || a.when === "1–2 days ago";
  const severe = a.sources.includes("Floodwater") || a.signs.includes("Standing water") || a.signs.includes("Visible mold-like growth") || a.areas.includes("Multiple rooms");
  if (severe || (recent && a.signs.some((s) => s !== "No visible signs" && s !== "Unsure"))) return "Prompt Professional Assessment Recommended";
  const hidden = ["Damp walls", "Musty odor", "Bubbling paint", "Ceiling stains", "Warped flooring"];
  if (a.signs.some((s) => hidden.includes(s)) || a.sources.includes("Unknown source")) return "Potential Hidden Moisture Concern";
  return "Document and Arrange Evaluation";
}

export const RECOMMENDATION: Record<Category, string> = {
  "Immediate Safety Concern": "You reported a potential hazard. Stay away from affected areas and contact emergency services or the appropriate qualified professional before anything else. Once the area is safe, arrange a professional assessment.",
  "Prompt Professional Assessment Recommended": "Your answers suggest significant water exposure. Drying wet materials promptly, ideally within 24–48 hours where safe and feasible, can help reduce mold growth. Arrange a professional assessment soon.",
  "Potential Hidden Moisture Concern": "The signs you described can indicate moisture inside walls, ceilings or floors that isn't fully visible. A moisture evaluation can locate it before it causes further damage.",
  "Document and Arrange Evaluation": "Keep documenting what you observe and arrange an evaluation. Storm water can affect materials before signs appear, so a check is a sensible next step.",
};

export const CHECKLIST: Record<Category, string[]> = {
  "Immediate Safety Concern": ["Keep everyone out of hazardous areas", "Contact emergency services, utilities or licensed professionals", "Photograph damage only from safe locations", "Arrange a professional assessment once safe"],
  "Prompt Professional Assessment Recommended": ["Remove standing water only where safe", "Ventilate affected rooms if safe", "Move valuables away from wet areas", "Schedule a moisture and damage assessment", "Avoid painting over or sealing damp materials"],
  "Potential Hidden Moisture Concern": ["Monitor stains, odors and paint changes", "Note any changes with dated photos", "Request moisture readings of walls and floors", "Check the exterior for entry points"],
  "Document and Arrange Evaluation": ["Record the date you first noticed changes", "Photograph affected areas", "Watch for new stains or odors after rain", "Arrange an evaluation"],
};
