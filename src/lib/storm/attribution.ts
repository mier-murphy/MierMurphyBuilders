const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid", "msclkid"];
const STORE = "storm_attribution";

/** Capture UTM / click IDs on landing; keeps first-touch values for the session. */
export function captureAttribution() {
  const params = new URLSearchParams(window.location.search);
  const found: Record<string, string> = {};
  KEYS.forEach((k) => { const v = params.get(k); if (v) found[k] = v; });
  const existing = getAttribution();
  const data = { ...found, ...existing, landing_page: existing.landing_page || window.location.pathname, referrer: existing.referrer ?? document.referrer };
  sessionStorage.setItem(STORE, JSON.stringify(data));
}

export function getAttribution(): Record<string, string> {
  try { return JSON.parse(sessionStorage.getItem(STORE) || "{}"); } catch { return {}; }
}
