/**
 * POST /api/storm-dossier
 *
 * Builds the visitor's storm dossier PDF on the server from their page
 * choices and emails it to them through GoHighLevel (GHL):
 *   1. creates or updates the visitor as a GHL contact (tagged "storm-dossier",
 *      plus "storm-callback" when they ask to be contacted)
 *   2. uploads the PDF to GHL
 *   3. sends the email with the PDF attached, from the GHL conversation
 * Callback requests also get a note on the contact; a GHL workflow that
 * triggers on the "storm-callback" tag can notify the team.
 *
 * Environment variables (Vercel → Settings → Environment Variables):
 *   GHL_API_TOKEN     required. GHL sub-account → Settings → Private Integrations.
 *                     Scopes: contacts.write, conversations.write, conversations/message.write
 *   GHL_LOCATION_ID   required. The sub-account's Location ID.
 *   GHL_EMAIL_FROM    optional. Sender address, e.g. frank@mierconstruction.com.
 *                     Leave empty to use the sub-account's default sender.
 */
import { buildDossier } from "../src/lib/storm/inspector.js";
import { buildReportPdf, BRAND_PALETTE, PDF_FILENAME } from "../src/lib/storm/pdf.js";
import { checkContact, sanitizeInspection } from "../src/lib/storm/request.js";
import { CAMPAIGN } from "../src/lib/storm/content.js";

const GHL = "https://services.leadconnectorhq.com";
const CONTACTS_VERSION = "2021-07-28";
const CONVERSATIONS_VERSION = "2021-04-15";
const MAX_BODY_BYTES = 20_000;

// Simple per-instance rate limit: 5 requests per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, { count: number; reset: number }>();
function rateLimited(ip: string) {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > LIMIT;
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

async function ghl(path: string, version: string, init: { method?: string; json?: unknown; form?: FormData }) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${process.env.GHL_API_TOKEN}`,
    Version: version,
    Accept: "application/json",
  };
  let body: BodyInit | undefined;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  } else if (init.form) {
    body = init.form; // fetch sets the multipart boundary itself
  }
  const res = await fetch(`${GHL}${path}`, { method: init.method || "POST", headers, body });
  const text = await res.text();
  if (!res.ok) throw new Error(`GHL ${path} ${res.status}: ${text.slice(0, 400)}`);
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Pulls every URL out of GHL's upload response, whatever its exact shape. */
function urlsIn(value: unknown): string[] {
  if (typeof value === "string") return /^https?:\/\//.test(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(urlsIn);
  if (value && typeof value === "object") return Object.values(value).flatMap(urlsIn);
  return [];
}

export async function POST(request: Request) {
  const locationId = process.env.GHL_LOCATION_ID;
  if (!process.env.GHL_API_TOKEN || !locationId) {
    console.error("[storm-dossier] GHL_API_TOKEN or GHL_LOCATION_ID is not set");
    return json(503, { ok: false, error: "Email isn't set up yet. Please download your dossier below or call us." });
  }

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return json(429, { ok: false, error: "Too many requests. Please try again in a few minutes." });

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { ok: false, error: "Request too large." });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "Invalid request." });
  }

  // Honeypot filled in: pretend success so bots learn nothing.
  if (typeof body.company === "string" && body.company.trim()) return json(200, { ok: true });

  const callback = body.callback_requested === true;
  const contact = checkContact(body.contact, callback);
  if (contact.ok === false) return json(400, { ok: false, error: contact.error });

  const inspection = sanitizeInspection(body.inspection);
  if (inspection.safety.length === 0) return json(400, { ok: false, error: "Please complete the safety check first." });

  const dossier = buildDossier(inspection);
  let pdf: ArrayBuffer;
  try {
    const doc = await buildReportPdf(contact.name, dossier.answers, dossier.category, false, dossier, BRAND_PALETTE);
    pdf = doc.output("arraybuffer");
  } catch (err) {
    console.error("[storm-dossier] PDF build failed", err);
    return json(500, { ok: false, error: "We couldn't prepare your PDF. Please download it below or call us." });
  }

  const [firstName, ...rest] = contact.name.split(" ");
  const tags = ["storm-dossier", ...(callback ? ["storm-callback"] : [])];
  const attribution = body.attribution && typeof body.attribution === "object" ? (body.attribution as Record<string, unknown>) : {};
  const attr = Object.entries(attribution)
    .filter(([, v]) => typeof v === "string" && v)
    .slice(0, 15)
    .map(([k, v]) => `${k}: ${String(v).slice(0, 200)}`);

  try {
    // 1. Create or update the contact
    const upsert = await ghl("/contacts/upsert", CONTACTS_VERSION, {
      json: {
        locationId,
        firstName,
        lastName: rest.join(" ") || undefined,
        email: contact.email,
        phone: contact.phone,
        source: "Storm Recovery page",
      },
    });
    const contactId = (upsert.contact as { id?: string } | undefined)?.id;
    if (!contactId) throw new Error(`GHL upsert returned no contact id: ${JSON.stringify(upsert).slice(0, 300)}`);

    // Tags are added (never replaced), so existing tags on the contact stay.
    await ghl(`/contacts/${contactId}/tags`, CONTACTS_VERSION, { json: { tags } });

    // 2. Upload the PDF
    const form = new FormData();
    form.append("fileAttachment", new Blob([pdf], { type: "application/pdf" }), PDF_FILENAME);
    form.append("contactId", contactId);
    form.append("locationId", locationId);
    const uploaded = await ghl("/conversations/messages/upload", CONVERSATIONS_VERSION, { form });
    const attachments = urlsIn(uploaded.uploadedFiles ?? uploaded);
    if (!attachments.length) throw new Error(`GHL upload returned no URL: ${JSON.stringify(uploaded).slice(0, 300)}`);

    // 3. Send the email
    const first = esc(firstName);
    await ghl("/conversations/messages", CONVERSATIONS_VERSION, {
      json: {
        type: "Email",
        contactId,
        emailTo: contact.email,
        ...(process.env.GHL_EMAIL_FROM ? { emailFrom: process.env.GHL_EMAIL_FROM } : {}),
        subject: "Your storm recovery dossier from Mier & Murphy Builders",
        attachments,
        html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#252b37;line-height:1.55">
  <div style="background:#252b37;color:#fff;padding:18px 24px;border-radius:10px 10px 0 0">
    <strong style="font-size:16px;letter-spacing:.5px">MIER &amp; MURPHY BUILDERS</strong><br>
    <span style="font-size:13px;opacity:.8">Storm Damage Dossier</span>
  </div>
  <div style="border:1px solid #e5e7eb;border-top:0;padding:24px;border-radius:0 0 10px 10px">
    <p>Hi ${first},</p>
    <p>Your storm recovery dossier is attached as a PDF. It includes your room-by-room damage log, photo checklist, early mistakes to fix, contractor interview questions, a printable photo log and a damaged-item inventory.</p>
    <p>${callback ? "You asked us to contact you, so a member of our team will call you soon." : `If you'd like us to look at the damage, call <a href="${CAMPAIGN.phoneHref}" style="color:#587b37;font-weight:bold">${CAMPAIGN.phoneDisplay}</a> to book a site visit.`}</p>
    <p style="font-size:12px;color:#676f7e">This dossier is a planning aid based on what you reported. It is not an inspection, diagnosis, mold test, water classification or insurance decision.</p>
    <p style="margin-bottom:0">Mier &amp; Murphy Builders<br>
      <a href="${CAMPAIGN.siteUrl}" style="color:#587b37">mierandmurphybuilders.com</a> · ${CAMPAIGN.phoneDisplay}<br>
      <span style="font-size:12px;color:#676f7e">CA Lic. #1077044</span></p>
  </div>
</div>`,
      },
    });

    // Callback requests: leave a note on the contact for the team.
    if (callback) {
      const note = [
        "STORM RECOVERY CALLBACK REQUEST (from /storm-recovery)",
        `Phone: ${contact.phone || "-"}`,
        `Where they stand: ${dossier.category}`,
        `Safety concerns: ${inspection.safety.join(", ")}`,
        `Water source: ${inspection.sources.join(", ") || "-"}`,
        `First noticed: ${inspection.when || "-"}`,
        `Rooms: ${dossier.rooms.map((r) => `${r.label} (${r.seen.join(", ") || "marked"})`).join("; ") || "-"}`,
        `Early mistakes: ${dossier.warnings.map((w) => w.label).join(", ") || "-"}`,
        ...(attr.length ? ["", ...attr] : []),
        "",
        `Their dossier PDF: ${attachments[0]}`,
      ].join("\n");
      try {
        await ghl(`/contacts/${contactId}/notes`, CONTACTS_VERSION, { json: { body: note } });
      } catch (err) {
        console.error("[storm-dossier] note failed (email was sent)", err);
      }
    }
  } catch (err) {
    console.error("[storm-dossier] GHL failed", err);
    return json(502, { ok: false, error: "We couldn't email your dossier right now. You can download it below, or call us." });
  }

  return json(200, { ok: true });
}
