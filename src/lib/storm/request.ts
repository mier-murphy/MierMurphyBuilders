import { ACTIONS, ROOMS, SAFETY_OPTIONS, SOURCE_OPTIONS, WHEN_OPTIONS, type Inspection } from "./inspector.js";

const UNKNOWN_SOURCE = "Unknown source";

/**
 * Shared between the page and the /api/storm-dossier endpoint.
 * The endpoint rebuilds the dossier from these validated choices, so the
 * emailed PDF can only ever contain the page's own content.
 */
export type DossierRequest = {
  contact: { name: string; email: string; phone?: string };
  callback_requested: boolean;
  inspection: Inspection;
  attribution?: Record<string, string>;
  /** Honeypot: real visitors never fill this in. */
  company?: string;
};

// Letters (any language), spaces and . ' - only: no digits, links or symbols.
export const NAME_RE = /^[\p{L}][\p{L}\p{M} .'-]{0,99}$/u;
export const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
export const PHONE_RE = /^[\d\s\-().+]{10,20}$/;

const pick = (value: unknown, allowed: readonly string[]) =>
  typeof value === "string" && allowed.includes(value) ? value : "";

const pickMany = (value: unknown, allowed: readonly string[]) =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string" && allowed.includes(v)))] : [];

/** Keeps only options that exist on the page; anything else is dropped. */
export function sanitizeInspection(input: unknown): Inspection {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const rawRooms = (raw.rooms && typeof raw.rooms === "object" ? raw.rooms : {}) as Record<string, unknown>;
  const rooms: Record<string, string[]> = {};
  for (const room of ROOMS) {
    if (room.id in rawRooms) rooms[room.id] = pickMany(rawRooms[room.id], room.symptoms);
  }
  return {
    safety: pickMany(raw.safety, SAFETY_OPTIONS),
    sources: (() => {
      // Accept the older single "source" field too.
      const list = pickMany(Array.isArray(raw.sources) ? raw.sources : [raw.source], SOURCE_OPTIONS);
      // "Unknown source" cannot be combined with a known source.
      return list.length > 1 ? list.filter((s) => s !== UNKNOWN_SOURCE) : list;
    })(),
    when: pick(raw.when, WHEN_OPTIONS),
    rooms,
    actions: pickMany(raw.actions, ACTIONS.map((a) => a.id)),
  };
}

export type ContactCheck = { ok: true; name: string; email: string; phone?: string } | { ok: false; error: string };

export function checkContact(contact: unknown, callback: boolean): ContactCheck {
  const c = (contact && typeof contact === "object" ? contact : {}) as Record<string, unknown>;
  const name = typeof c.name === "string" ? c.name.trim().replace(/\s+/g, " ") : "";
  const email = typeof c.email === "string" ? c.email.trim() : "";
  const phone = typeof c.phone === "string" ? c.phone.trim() : "";
  if (!NAME_RE.test(name)) return { ok: false, error: "Please enter your name using letters only." };
  if (email.length > 254 || !EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (phone && !PHONE_RE.test(phone)) return { ok: false, error: "Please enter a valid phone number." };
  if (callback && !phone) return { ok: false, error: "A phone number is required for a callback." };
  return { ok: true, name, email, phone: phone || undefined };
}
