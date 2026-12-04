/**
 * Editable campaign content for /storm-recovery.
 * Items marked VERIFY must be confirmed by the business before production.
 */
export const CAMPAIGN = {
  phoneDisplay: "(805) 998-9082",
  phoneHref: "tel:+18059989082",
  freeEstimateConfirmed: false, // No special terms: site visit, then estimate
  contentReviewed: "December 4, 2026",
  stormDate: "Early December 2026",
  siteUrl: "https://www.mierandmurphybuilders.com",
  pageUrl: "https://www.mierandmurphybuilders.com/storm-recovery",
};

// Internal links on the main site.
export const LINKS = {
  waterDamage: "/services/water-damage-mold-remediation",
  drywall: "/services/drywall-plaster-stucco-repair",
  balcony: "/services/balcony-deck-repair",
  about: "/about",
  projects: "/projects",
  contact: "/contact",
};

export const estimateCta = () => (CAMPAIGN.freeEstimateConfirmed ? "Request a Free Estimate" : "Schedule a Site Visit");

export const TRUST = [
  "IICRC Certified",
  "20 Years of Building Experience",
  "Family Owned and Operated",
  "CA Contractor License #1077044",
  "Water Damage Restoration Through Reconstruction",
];

/** Figures from local news, Dec 2–4, 2026. */
export const STORM_STATS = [
  { value: '10.39"', label: "Of rain in Thousand Oaks over two days, the most in Southern California", source: "KCLU", href: "https://www.kclu.org/2026-12-02/storm-bring-10-inches-of-rain-for-thousand-oaks" },
  { value: "2\"+ / hr", label: "Peak rainfall at Thousand Oaks City Hall during the storm", source: "County of Ventura", href: "https://news.venturacounty.gov/en/county-of-ventura-to-proclaim-local-emergency-following-winter-storm/" },
  { value: "~40 homes", label: "Flooded in Thousand Oaks, per the mayor's estimate", source: "Daily Ventura", href: "https://dailyventura.com/local-news/editions/12-03-2026" },
  { value: "600+", label: "Emergency calls to county firefighters on storm day", source: "Daily Ventura", href: "https://dailyventura.com/local-news/editions/12-03-2026" },
  { value: "State of emergency", label: "Proclaimed for Ventura and Los Angeles counties", source: "Los Angeles Times", href: "https://www.latimes.com/california/story/2026-12-03/la-me-ventura-county-damage" },
];

export const RAIN_EFFECTS = [
  "Water intrusion through roofs, windows and exterior walls",
  "Saturated building materials",
  "Concealed moisture behind walls and under floors",
  "Flooring and drywall damage",
  "Potential mold growth",
  "Structural repair requirements",
];

export const WARNING_SIGNS = [
  { title: "Ceiling Stains and Leaks", notice: "Discoloration, dripping or sagging ceiling materials.", why: "These may indicate water intrusion from a roof, attic or the floor above.", help: "Locating the source and repairing roofing, ceilings and insulation prevents repeat damage." },
  { title: "Damp Walls and Bubbling Paint", notice: "Bubbling, peeling or soft paint and drywall.", why: "Visible paint changes can mean moisture is held inside building materials.", help: "Moisture readings, drying and drywall repair restore the wall properly." },
  { title: "Warped Flooring and Swollen Baseboards", notice: "Cupping boards, lifting tiles or swollen trim.", why: "Moisture can travel into subflooring and adjacent materials.", help: "Drying and replacing affected flooring and subfloor addresses the hidden layers." },
  { title: "Water Around Windows and Doors", notice: "Water stains, wet sills or damp carpet near openings.", why: "Damaged seals and building-envelope gaps let wind-driven rain inside.", help: "Resealing, flashing and stucco repair close the entry points." },
  { title: "Musty Odors and Possible Mold Growth", notice: "A persistent musty smell or spots of growth.", why: "Ongoing dampness may support mold; only an evaluation can tell.", help: "Professional assessment and, where needed, remediation and moisture-source repair." },
  { title: "Garage, Foundation and Crawlspace Water", notice: "Pooling water, damp slab edges or wet crawlspaces.", why: "Water in lower areas can affect materials that aren't immediately visible.", help: "Drainage, waterproofing and structural repair protect the base of the home." },
];

export const SERVICE_AREAS = ["Thousand Oaks", "Newbury Park", "Westlake Village", "Simi Valley", "Moorpark", "Oak Park", "Agoura Hills", "Camarillo", "the wider Conejo Valley and Ventura County"]; // VERIFY

export const CAPABILITIES = ["Water extraction", "Structural drying", "Moisture source identification and repair", "Mold remediation", "Drywall and flooring repair", "Property reconstruction"]; // VERIFY

export const RESOURCES = [
  { label: "EPA – Mold cleanup after flooding", href: "https://www.epa.gov/mold" },
  { label: "CDC – Clean up safely after a disaster", href: "https://www.cdc.gov/natural-disasters/" },
  { label: "FEMA – Disaster recovery guidance", href: "https://www.fema.gov/assistance/individual" },
  { label: "National Weather Service – Los Angeles/Oxnard", href: "https://www.weather.gov/lox/" },
  { label: "CSLB – Check a contractor's license", href: "https://www.cslb.ca.gov/" },
];

export const FAQS = [
  { q: "What should I do if my home flooded during the December storm?", a: "Put safety first, then document and dry. Stay out of areas with standing water near electricity, sagging ceilings or gas odors. Once safe, photograph the damage, remove standing water where it is safe to do so, and arrange a professional assessment." },
  { q: "Can walls contain moisture even after they appear dry?", a: "Yes. Drywall, insulation and framing can hold moisture well after the surface feels dry. Moisture meters and thermal tools help find water that isn't visible." },
  { q: "How quickly can mold develop after water damage?", a: "Mold can begin to grow within 24–48 hours. The EPA recommends drying wet materials within that window where safe and feasible to reduce the chance of growth." },
  { q: "Why does my house smell musty after the recent rain?", a: "A musty smell usually means lingering dampness. It may point to hidden moisture or possible microbial growth, which deserves a professional evaluation rather than masking the odor." },
  { q: "Can water-damaged drywall and flooring be repaired?", a: "Often, yes. Depending on how long materials stayed wet and the water source, some can be dried and repaired while others need replacement." },
  { q: "How should I document storm damage to my property?", a: "Take dated photos and video from safe locations, note affected rooms and when you discovered the damage, and keep records of every action and professional visit." },
  { q: "What is the difference between water mitigation and restoration?", a: "Mitigation stops further damage; restoration rebuilds. Mitigation covers extraction and drying, while restoration repairs or replaces drywall, flooring and other materials." },
  { q: "What determines the cost of water damage repairs?", a: "Cost depends on the extent of damage, water source, materials affected and how long they stayed wet. An on-site assessment is needed for an accurate estimate." },
  { q: "How do I get an estimate from Mier & Murphy?", a: "Contact us to schedule an appointment. We'll visit your property, assess the damage and provide an estimate for the work." },
  { q: "Which local communities does Mier & Murphy serve?", a: "We serve Thousand Oaks and nearby communities across the Conejo Valley and Ventura County, including Newbury Park, Westlake Village, Simi Valley, Moorpark, Oak Park, Agoura Hills and Camarillo." },
];
