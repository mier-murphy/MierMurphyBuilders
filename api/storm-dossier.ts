/**
 * POST /api/storm-dossier
 *
 * Builds the visitor's storm dossier PDF on the server from their page
 * choices and emails it to them with Resend. When they tick "I would like
 * Mier & Murphy Builders to contact me", the team also gets a lead email
 * with the same PDF.
 *
 * Environment variables (Vercel → Settings → Environment Variables):
 *   RESEND_API_KEY     required. From resend.com → API Keys.
 *   STORM_FROM_EMAIL   optional. Default: Mier & Murphy Builders <dossier@mierandmurphybuilders.com>
 *                      The domain must be verified in Resend.
 *   STORM_LEAD_EMAIL   optional. Where callback requests go. Default: frank@mierconstruction.com
 *                      (comma-separate several addresses).
 */
import { buildDossier } from "../src/lib/storm/inspector.js";
import { buildReportPdf, BRAND_PALETTE, PDF_FILENAME } from "../src/lib/storm/pdf.js";
import { checkContact, sanitizeInspection } from "../src/lib/storm/request.js";
import { CAMPAIGN } from "../src/lib/storm/content.js";

const FROM = process.env.STORM_FROM_EMAIL || "Mier & Murphy Builders <dossier@mierandmurphybuilders.com>";
const LEAD_TO = (process.env.STORM_LEAD_EMAIL || "frank@mierconstruction.com")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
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

async function sendEmail(payload: Record<string, unknown>) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

export async function POST(request: Request) {
  if (!process.env.RESEND_API_KEY) {
    console.error("[storm-dossier] RESEND_API_KEY is not set");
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
  if (!contact.ok) return json(400, { ok: false, error: contact.error });

  const inspection = sanitizeInspection(body.inspection);
  if (inspection.safety.length === 0) return json(400, { ok: false, error: "Please complete the safety check first." });

  const dossier = buildDossier(inspection);
  let pdfBase64: string;
  try {
    const doc = await buildReportPdf(contact.name, dossier.answers, dossier.category, false, dossier, BRAND_PALETTE);
    pdfBase64 = Buffer.from(doc.output("arraybuffer")).toString("base64");
  } catch (err) {
    console.error("[storm-dossier] PDF build failed", err);
    return json(500, { ok: false, error: "We couldn't prepare your PDF. Please download it below or call us." });
  }
  const attachments = [{ filename: PDF_FILENAME, content: pdfBase64 }];
  const firstName = esc(contact.name.split(" ")[0]);

  try {
    await sendEmail({
      from: FROM,
      to: [contact.email],
      reply_to: LEAD_TO[0],
      subject: "Your storm recovery dossier from Mier & Murphy Builders",
      attachments,
      text: [
        `Hi ${contact.name.split(" ")[0]},`,
        "",
        "Your storm recovery dossier is attached as a PDF. It includes your room-by-room damage log, photo checklist, early mistakes to fix, contractor interview questions, a printable photo log and a damaged-item inventory.",
        "",
        callback ? "You asked us to contact you, so a member of our team will call you soon." : `If you'd like us to look at the damage, call ${CAMPAIGN.phoneDisplay} to book a site visit.`,
        "",
        "This dossier is a planning aid based on what you reported. It is not an inspection, diagnosis, mold test, water classification or insurance decision.",
        "",
        "Mier & Murphy Builders",
        `${CAMPAIGN.phoneDisplay} · ${CAMPAIGN.siteUrl}`,
        "CA Lic. #1077044",
      ].join("\n"),
      html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#252b37;line-height:1.55">
  <div style="background:#252b37;color:#fff;padding:18px 24px;border-radius:10px 10px 0 0">
    <strong style="font-size:16px;letter-spacing:.5px">MIER &amp; MURPHY BUILDERS</strong><br>
    <span style="font-size:13px;opacity:.8">Storm Damage Dossier</span>
  </div>
  <div style="border:1px solid #e5e7eb;border-top:0;padding:24px;border-radius:0 0 10px 10px">
    <p>Hi ${firstName},</p>
    <p>Your storm recovery dossier is attached as a PDF. It includes your room-by-room damage log, photo checklist, early mistakes to fix, contractor interview questions, a printable photo log and a damaged-item inventory.</p>
    <p>${callback ? "You asked us to contact you, so a member of our team will call you soon." : `If you'd like us to look at the damage, call <a href="${CAMPAIGN.phoneHref}" style="color:#587b37;font-weight:bold">${CAMPAIGN.phoneDisplay}</a> to book a site visit.`}</p>
    <p style="font-size:12px;color:#676f7e">This dossier is a planning aid based on what you reported. It is not an inspection, diagnosis, mold test, water classification or insurance decision.</p>
    <p style="margin-bottom:0">Mier &amp; Murphy Builders<br>
      <a href="${CAMPAIGN.siteUrl}" style="color:#587b37">mierandmurphybuilders.com</a> · ${CAMPAIGN.phoneDisplay}<br>
      <span style="font-size:12px;color:#676f7e">CA Lic. #1077044</span></p>
  </div>
</div>`,
    });
  } catch (err) {
    console.error("[storm-dossier] visitor email failed", err);
    return json(502, { ok: false, error: "We couldn't email your dossier right now. You can download it below, or call us." });
  }

  if (callback && LEAD_TO.length) {
    const attribution = body.attribution && typeof body.attribution === "object" ? (body.attribution as Record<string, unknown>) : {};
    const attr = Object.entries(attribution)
      .filter(([, v]) => typeof v === "string" && v)
      .slice(0, 15)
      .map(([k, v]) => `${esc(k)}: ${esc(String(v).slice(0, 200))}`);
    const rows: [string, string][] = [
      ["Name", contact.name],
      ["Email", contact.email],
      ["Phone", contact.phone || "-"],
      ["Where they stand", dossier.category],
      ["Safety concerns", inspection.safety.join(", ")],
      ["Water source", inspection.source || "-"],
      ["First noticed", inspection.when || "-"],
      ["Rooms", dossier.rooms.map((r) => `${r.label} (${r.seen.join(", ") || "marked"})`).join("; ") || "-"],
      ["Early mistakes", dossier.warnings.map((w) => w.label).join(", ") || "-"],
    ];
    try {
      await sendEmail({
        from: FROM,
        to: LEAD_TO,
        reply_to: contact.email,
        subject: `Storm callback request: ${contact.name}${contact.phone ? ` (${contact.phone})` : ""}`,
        attachments,
        html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#252b37;line-height:1.5">
  <p><strong>New storm recovery lead</strong> from ${esc(CAMPAIGN.pageUrl)}. They asked to be contacted about their property damage.</p>
  <table style="border-collapse:collapse;font-size:14px">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#676f7e;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`)
    .join("")}</table>
  ${attr.length ? `<p style="font-size:12px;color:#676f7e">${attr.join("<br>")}</p>` : ""}
  <p style="font-size:12px;color:#676f7e">Their dossier PDF is attached. Reply to this email to answer them directly.</p>
</div>`,
      });
    } catch (err) {
      // The visitor already has their dossier; log the lead failure for follow-up.
      console.error("[storm-dossier] lead email failed", err, { name: contact.name, email: contact.email, phone: contact.phone });
    }
  }

  return json(200, { ok: true });
}
