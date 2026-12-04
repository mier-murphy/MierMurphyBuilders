/**
 * Analytics event hooks. No analytics scripts are loaded here.
 * Developers: listen for `window.addEventListener("storm:track", e => e.detail)` or read window.dataLayer.
 */
export type StormEvent = "storm_assessment_start" | "storm_assessment_complete" | "storm_report_request" | "storm_report_download" | "estimate_request" | "callback_request" | "phone_click";

declare global { interface Window { dataLayer?: unknown[] } }

export function trackEvent(event: StormEvent, data: Record<string, unknown> = {}) {
  const detail = { event, ...data, ts: new Date().toISOString() };
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(detail);
  window.dispatchEvent(new CustomEvent("storm:track", { detail }));
  if (import.meta.env.DEV) console.info("[storm:track]", detail);
}
