import { getAttribution } from "./attribution.js";
import type { Inspection } from "./inspector.js";
import type { DossierRequest } from "./request.js";

export type Contact = { name: string; email: string; phone?: string };

/**
 * ok:     the dossier was emailed (and the lead sent, when a callback was requested)
 * error:  a message that is safe to show to the visitor
 */
export type SubmitResult = { ok: boolean; error?: string };

/** Sends the visitor's choices to /api/storm-dossier, which builds the PDF and emails it. */
export async function requestDossier(p: {
  contact: Contact;
  callback_requested: boolean;
  inspection: Inspection;
  company?: string;
}): Promise<SubmitResult> {
  const body: DossierRequest = { ...p, attribution: getAttribution() };
  try {
    const res = await fetch("/api/storm-dossier", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (res.ok && data.ok) return { ok: true };
    return { ok: false, error: data.error };
  } catch {
    return { ok: false };
  }
}
