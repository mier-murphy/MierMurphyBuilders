import { categorize, hazardsIn, QUESTIONS, type Answers, type Category } from './assessment.js';
import { buildRecoveryPlan, CONTRACTOR_CHECKLIST } from './guidance.js';

/** Command-center state: hazards first, then context, rooms walked and actions already taken. */
export type Inspection = { safety: string[]; sources: string[]; when: string; rooms: Record<string, string[]>; actions: string[] };
export const emptyInspection: Inspection = { safety: [], sources: [], when: '', rooms: {}, actions: [] };

export type Room = { id: string; label: string; areas: string[]; symptoms: string[]; hidden: string; shots: string[] };

export const ROOMS: Room[] = [
  { id: 'living', label: 'Living areas & bedrooms', areas: ['Walls', 'Flooring'], symptoms: ['Standing water', 'Damp walls', 'Bubbling paint', 'Warped flooring', 'Musty odor', 'Visible mold-like growth'],
    hidden: 'Carpet pad and the bottom of drywall soak up water like a sponge, and water can travel under walls into the next room.',
    shots: ['Wide shot from each doorway before anything is moved', 'Waterline or stain height next to a tape measure', 'Close-ups of baseboards and flooring edges', 'Damaged furniture and electronics, including labels'] },
  { id: 'kitchen', label: 'Kitchen', areas: ['Kitchen'], symptoms: ['Standing water', 'Swollen cabinet bases', 'Damp walls', 'Warped flooring', 'Musty odor', 'Visible mold-like growth'],
    hidden: 'Water pools under cabinets, toe-kicks and behind the dishwasher, where it cannot be seen and rarely dries on its own.',
    shots: ['Cabinet bases and toe-kicks', 'Inside the under-sink cabinet', 'Appliance model and serial plates', 'Flooring along appliance edges'] },
  { id: 'bathroom', label: 'Bathrooms', areas: ['Bathroom'], symptoms: ['Standing water', 'Damp walls', 'Bubbling paint', 'Warped flooring', 'Musty odor', 'Visible mold-like growth'],
    hidden: 'Tile and vinyl can look perfect while the subfloor and the wall behind them stay wet.',
    shots: ['Floor around the toilet and tub', 'Vanity base and the wall behind it', 'Any loose tiles or lifted vinyl seams'] },
  { id: 'ceiling', label: 'Ceilings & attic', areas: ['Ceilings'], symptoms: ['Ceiling stains', 'Dripping water', 'Bubbling paint', 'Musty odor', 'Visible mold-like growth'],
    hidden: 'Wet insulation is heavy and stays wet for a long time. A small stain can sit under a much larger wet area.',
    shots: ['Each stain with an object for scale, dated', 'The same stain again after the next rain', 'Light fixtures and vents near the stain, from below only'] },
  { id: 'garage', label: 'Garage', areas: ['Garage'], symptoms: ['Standing water', 'Damp walls', 'Damaged stored items', 'Musty odor'],
    hidden: 'Boxes stored against walls hide wet drywall and keep it from drying.',
    shots: ['Wide shot of the floor and lower walls', 'Damaged stored items, before you discard anything', 'Water heater and other equipment labels'] },
  { id: 'crawl', label: 'Foundation & crawlspace', areas: ['Foundation or crawlspace'], symptoms: ['Standing water', 'Cracks or seepage', 'Warped flooring', 'Musty odor'],
    hidden: 'Moisture under the house can cause musty smells and floor problems in the rooms above. Never enter a flooded crawlspace.',
    shots: ['Crawlspace vents and access from outside only', 'Foundation cracks or seepage lines', 'Floors above that feel soft or uneven'] },
  { id: 'exterior', label: 'Roof, windows & doors', areas: ['Walls'], symptoms: ['Missing or lifted shingles', 'Leaking window or door frame', 'Water pooling against the house', 'Overflowing gutters'],
    hidden: 'Entry points must be fixed before inside repairs, or the same damage comes back with the next storm.',
    shots: ['Roof from the ground or a window (never climb up)', 'Window and door frames where water came in', 'Gutters, downspouts and where water pools'] },
];

export const SYMPTOM_INSIGHT: Record<string, string> = {
  'Standing water': 'Water at floor level wicks up into walls and down into the subfloor. Stay out if outlets or cords are nearby, and photograph how high it reached.',
  'Damp walls': 'A damp surface usually means it is wetter inside the wall, where insulation holds water. Ask for moisture readings at several heights, not one spot.',
  'Swollen cabinet bases': 'Swollen particleboard rarely returns to shape and often hides wet flooring underneath. Photograph it before any cabinet is removed.',
  'Bubbling paint': 'Paint blisters often hold water behind them. Do not pop or scrape them; photograph them and ask for a reading.',
  'Warped flooring': 'Boards with raised edges usually point to moisture from below. Ask for subfloor readings before anyone sands or replaces them.',
  'Musty odor': 'A smell with nothing visible can mean hidden moisture. Do not cover it with air fresheners or seal it in; ask for an evaluation.',
  'Visible mold-like growth': 'Do not scrub it or point fans at it. Only an evaluation can confirm what it is; EPA advises professional help for areas larger than about 10 square feet.',
  'Ceiling stains': 'A stain shows where water ended up, not always where it got in. If it grows after rain, the leak is still active.',
  'Dripping water': 'Active dripping means the ceiling is holding water. Keep people and pets out from underneath and do not puncture it yourself.',
  'Damaged stored items': 'List damaged items before you throw them away: what they are, roughly when you bought them and what they cost.',
  'Cracks or seepage': 'Note whether water seeps in during rain or after. That timing helps a professional find the cause.',
  'Missing or lifted shingles': 'A temporary cover can stop more water getting in. Have a professional install it; do not go on a wet roof.',
  'Leaking window or door frame': 'Water at frames often runs down inside the wall below. Ask for readings under the window, not just at it.',
  'Water pooling against the house': 'Pooling next to the foundation can push water into crawlspaces and lower walls. Note where it collects.',
  'Overflowing gutters': 'Overflowing gutters dump water right at the walls and foundation. Clear them only from the ground and only when safe.',
};

export type ActionWarning = { id: string; label: string; warning: string; fix: string };
export const ACTIONS: ActionWarning[] = [
  { id: 'discarded', label: 'Thrown out damaged items or materials', warning: 'Items that are gone are harder to claim.', fix: 'Write a list now with what each item was, its age and rough value. Look for photos of them on your phone and keep any receipts. Ask your insurer what proof they accept.' },
  { id: 'cleaned', label: 'Cleaned up before taking photos', warning: 'The damage may now look smaller than it was.', fix: 'Photograph what is left, the waterline, and any piles of removed material. Note the date and what you removed while you still remember.' },
  { id: 'fans', label: 'Running fans or heaters in wet rooms', warning: 'With floodwater or suspected mold, fans can spread contamination through the house.', fix: 'If water came from outside or you see growth, turn them off and get a professional drying plan.' },
  { id: 'hvac', label: 'Running heating or AC after water reached vents', warning: 'A system that got wet can spread moisture and contamination to every room.', fix: 'Leave it off until a qualified technician has checked it.' },
  { id: 'painted', label: 'Painted over or sealed stains', warning: 'Sealing damp materials traps the water inside.', fix: 'Tell your contractor and insurer exactly what was covered and when, so they check behind it.' },
  { id: 'signed', label: 'Signed something with a contractor', warning: 'Some storm contracts hand over control of your claim or payments.', fix: 'Read it for anything about assigning your insurance benefits or paying the contractor directly. California home improvement contracts generally include a right to cancel within a few days; check the notice in yours.' },
  { id: 'deposit', label: 'Been asked for a large deposit', warning: 'In California, the down payment for most home improvement work cannot exceed $1,000 or 10% of the contract price, whichever is less.', fix: 'Do not pay more upfront. Check the contractor’s license at the CSLB website.' },
  { id: 'noinsurer', label: 'Not called your insurer yet', warning: 'Delays can complicate a claim.', fix: 'Call today, ask which policy applies and what emergency work needs approval, and write down the claim number.' },
];

const ROOM_QUESTIONS: Record<string, string> = {
  ceiling: 'Will you check the insulation above the stain, and how will you decide whether the ceiling drywall stays?',
  crawl: 'How will you dry and check the crawlspace, and will you look at the floor framing?',
  kitchen: 'Will you check under the cabinets and behind appliances, and can cabinets be saved during drying?',
  exterior: 'Will you find and repair the entry point before inside repairs start?',
  bathroom: 'How will you test the subfloor under tile or vinyl?',
};

export const WHEN_OPTIONS = QUESTIONS[1].options as readonly string[];
export const SOURCE_OPTIONS = QUESTIONS[0].options as readonly string[];
export const SAFETY_OPTIONS = QUESTIONS[4].options as readonly string[];

/** Maps the inspection onto the shared Answers shape so classification, guidance and PDF stay consistent. */
export function toAnswers(s: Inspection): Answers {
  const ids = Object.keys(s.rooms).filter(id => s.rooms[id]);
  const areas = [...new Set(ids.flatMap(id => ROOMS.find(r => r.id === id)?.areas ?? []))];
  if (ids.length > 1) areas.push('Multiple rooms');
  const signs = [...new Set(ids.flatMap(id => s.rooms[id]))];
  return { safety: s.safety, sources: s.sources, when: s.when, areas, signs: signs.length ? signs : ['No visible signs'], zip: '' };
}

export function timelineStage(when: string) {
  if (when === 'Within the last 24 hours') return 0;
  if (when === '1–2 days ago') return 1;
  if (!when) return 0;
  return 2;
}

export function buildDossier(s: Inspection) {
  const answers = toAnswers(s);
  const category: Category = categorize(answers);
  const plan = buildRecoveryPlan(answers);
  const rooms = ROOMS.filter(r => s.rooms[r.id]).map(r => ({ ...r, seen: s.rooms[r.id], insights: s.rooms[r.id].map(x => ({ symptom: x, text: SYMPTOM_INSIGHT[x] })) }));
  const warnings = ACTIONS.filter(a => s.actions.includes(a.id));
  const questions = [...CONTRACTOR_CHECKLIST, ...rooms.map(r => ROOM_QUESTIONS[r.id]).filter(Boolean)];
  if (s.sources.includes('Floodwater') || s.safety.includes('Potentially contaminated floodwater or sewage')) questions.push('How will contaminated materials be removed and disposed of, and who on your crew is trained for it?');
  if (answers.signs.includes('Visible mold-like growth') || answers.signs.includes('Musty odor')) questions.push('Will you recommend an independent evaluation before and after any mold removal?');
  const shots = rooms.flatMap(r => r.shots.map((t, i) => ({ id: `${r.id}:${i}`, room: r.label, text: t })));
  return { answers, category, plan, hazards: hazardsIn(s.safety), rooms, warnings, questions, shots, stage: timelineStage(s.when) };
}
