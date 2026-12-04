import { categorize, hazardsIn, type Answers } from './assessment.js';

export const GUIDANCE_SOURCES = [
  { label: 'EPA: Floods and indoor air quality', href: 'https://www.epa.gov/emergencies-iaq/learn-about-floods-and-indoor-air-quality' },
  { label: 'FEMA / NFIP: Claims checklist', href: 'https://www.floodsmart.gov/claims-checklist' },
  { label: 'FEMA / NFIP: Flood recovery checklist', href: 'https://www.floodsmart.gov/recover/checklist' },
  { label: 'California CSLB: Verify a contractor', href: 'https://www.cslb.ca.gov/OnlineServices/CheckLicenseII/CheckLicense.aspx' },
];
export const INSURANCE_CHECKLIST = [
  'Notify your insurer promptly. Ask which policy applies, your deductible, and what emergency work needs approval.',
  'Before cleanup, photograph each affected room from a safe location: a wide view, close-ups, and appliance serial numbers.',
  'List damaged items with make, model, approximate purchase date and value; keep receipts and repair invoices.',
  'Ask your adjuster what to retain. Do not keep hazardous materials in your home; document them before safe disposal and follow local rules.',
  'Keep a dated log of calls, claim numbers, visits, drying records and work performed. Coverage depends on your policy, not this assessment.',
];
export const CONTRACTOR_CHECKLIST = [
  'Verify an active California license and appropriate classification through CSLB; request proof of insurance.',
  'Ask for a written scope separating mitigation, drying, repairs and reconstruction, with exclusions and payment terms.',
  'Ask how moisture will be measured, recorded and checked before walls or floors are closed.',
  'Ask who handles contaminated water or suspected mold, and what qualifications they hold.',
  'Avoid pressure to sign immediately, blank contracts or promises of guaranteed insurance coverage.',
];
export function dryingContext(when: string) {
  if (!when) return 'Timing not provided yet';
  if (when === 'Within the last 24 hours') return 'Recently noticed: act promptly';
  if (when === '1–2 days ago') return 'Noticed 1–2 days ago: arrange a drying assessment now';
  if (when === 'Unsure') return 'Exposure time unknown: do not assume materials are dry';
  return 'Noticed over 48 hours ago: check for lingering moisture';
}
export function waterContext(a: Answers) {
  if (a.sources.includes('Floodwater') || a.safety.includes('Potentially contaminated floodwater or sewage')) return { caution: true, title: 'Potentially contaminated water', text: 'Avoid contact and do not use household fans to spread contaminated moisture. Have trained professionals assess cleanup. A formal restoration water category requires an on-site assessment.' };
  return { caution: false, title: 'Water quality is unconfirmed', text: 'Rain can pick up contaminants as it passes through roofs, walls or soil. Appearance alone cannot establish that water is clean or assign a restoration category.' };
}
export function contextualTip(key: string, a: Answers) {
  if (key === 'source' && a.sources.length) return a.sources.includes('Floodwater') ? waterContext(a).text : 'Record where water appeared first. Do not climb onto a wet roof or enter a crawlspace to investigate.';
  if (key === 'when' && a.when) return 'EPA recommends drying wet materials within 24–48 hours where safe and feasible. This is a prevention goal, not a countdown or a guarantee: discovery time may differ from exposure time.';
  if (key === 'areas' && a.areas.length) return 'Photograph each affected room from a safe location. Water can travel behind finishes, so a dry-looking surface does not rule out hidden moisture.';
  if (key === 'signs' && a.signs.length) return a.signs.includes('Visible mold-like growth') || a.signs.includes('Musty odor') ? 'Do not disturb suspected mold or direct fans at it. Avoid masking odors or painting over damp materials; arrange an evaluation.' : 'Record changes with dated photos. Do not cut open walls, puncture ceilings or remove flooring to investigate.';
  return '';
}
export function buildRecoveryPlan(a: Answers) {
  const hazards = hazardsIn(a.safety);
  const water = waterContext(a);
  const restricted = hazards.length > 0 || water.caution;
  const priorities = [
    ...(hazards.length ? [{ title: 'Keep people away from reported hazards', detail: 'Use the safety guidance above before documenting or arranging repairs.' }] : []),
    ...(water.caution ? [{ title: 'Avoid contact with floodwater', detail: 'Keep children and pets away. Arrange professional contamination and cleanup assessment.' }] : []),
    { title: 'Arrange a moisture and damage assessment', detail: `Ask for moisture readings in ${a.areas.join(', ').toLowerCase() || 'affected areas'} and a plan to identify the water entry point.` },
    { title: 'Create your damage record', detail: 'Photograph only from safe areas, record when changes appeared, and contact your insurer about documentation requirements.' },
  ];
  const timeline = [
    { time: 'Now · first 0–6 hours', title: 'Safety before cleanup', actions: restricted ? ['Stay out of affected areas until appropriate professionals have assessed the hazards.', 'Call emergency services or the relevant utility for immediate hazards; arrange professional cleanup.'] : ['Keep clear of any wet electrical equipment or unstable ceilings; do not operate a breaker from a wet area.', 'Arrange an assessment promptly. Move dry valuables only if you can reach them without entering wet or unsafe areas.'] },
    { time: 'Today · first 6–24 hours', title: 'Document and arrange mitigation', actions: ['Contact your insurer and take dated photos from safe locations before cleanup, where possible.', restricted ? 'Have trained professionals handle water removal and drying; do not delay urgent safety work for photos or an adjuster.' : 'Ask qualified professionals to assess water quality, remove water and plan drying; do not delay needed mitigation for an adjuster.'] },
    { time: 'Next · 24–48 hours', title: 'Verify drying, not just appearances', actions: ['Ask for recorded moisture readings and the drying plan. EPA recommends drying within 24–48 hours where safe and feasible.', 'If materials remain damp, odors appear or growth is suspected, request further evaluation before repairs cover the damage.'] },
  ];
  const materials = [];
  if (a.areas.some(x => ['Walls', 'Ceilings', 'Kitchen', 'Bathroom', 'Multiple rooms'].includes(x))) materials.push({ title: 'Drywall, ceilings & insulation', text: 'Ask whether cavity moisture and insulation need evaluation. Soft, sagging, contaminated or persistently wet materials may need removal by professionals; there is no universal cut-height rule.' });
  if (a.areas.some(x => ['Flooring', 'Kitchen', 'Bathroom', 'Multiple rooms'].includes(x))) materials.push({ title: 'Flooring, carpet & subfloor', text: 'Ask for moisture readings below the visible surface. Salvage depends on material, water quality and exposure. Flood-contaminated carpet and padding generally require disposal; wood needs individual assessment, not a promised drying deadline.' });
  if (a.areas.some(x => ['Garage', 'Foundation or crawlspace'].includes(x))) materials.push({ title: 'Garage, foundation & crawlspace', text: 'Do not enter flooded crawlspaces. Ask a qualified professional to evaluate drainage, trapped moisture, insulation and any structural concerns.' });
  if (a.sources.includes('Roof or ceiling leak') || a.sources.includes('Walls, windows or doors')) materials.push({ title: 'Roof, windows & entry points', text: 'Ask for the leak source to be identified and repaired before finishes are restored. Do not climb onto roofs or use ladders in storm conditions.' });
  if (!materials.length) materials.push({ title: 'Affected building materials', text: 'Request a room-by-room moisture evaluation. An inspection is needed to decide what can be dried, repaired or replaced.' });
  return { category: categorize(a), hazards, water, priorities, timeline, materials, drying: dryingContext(a.when) };
}
