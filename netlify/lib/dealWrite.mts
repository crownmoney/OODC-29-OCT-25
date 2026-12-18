import { HubSpotError, hs } from "./hubspot.mts";
import { WRITABLE_DEAL_PROPS } from "../../services/hubspotFetchProps.ts";

// Deal properties Upload Record may write. Must match services/hubspotMap.ts;
// anything else sent by the browser is ignored (e.g. dealstage).
export { WRITABLE_DEAL_PROPS };

/**
 * Writes the allowed properties to the deal. If HubSpot rejects some values
 * (e.g. a lender name that isn't one of the dropdown options), those are
 * dropped and the rest are written. Returns what was written and skipped.
 */
export const writeDealProperties = async (dealId: string, input: unknown) => {
  const props: Record<string, string> = {};
  const ignored: string[] = [];
  if (input && typeof input === "object") {
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (!WRITABLE_DEAL_PROPS.has(k)) { ignored.push(k); continue; }
      if (typeof v === "string" || typeof v === "number") props[k] = String(v).slice(0, 60_000);
    }
  }
  const skipped: { name: string; reason: string }[] = [];
  for (let attempt = 0; attempt < 4 && Object.keys(props).length; attempt++) {
    try {
      await hs(`/crm/v3/objects/deals/${dealId}`, { method: "PATCH", body: JSON.stringify({ properties: props }) });
      return { written: Object.keys(props), skipped, ignored };
    } catch (err) {
      if (!(err instanceof HubSpotError) || err.status !== 400) throw err;
      // HubSpot lists the bad properties in the message as ..."name":"<prop>"...
      const bad = [...err.raw.matchAll(/\\?"name\\?":\\?"([a-z0-9_]+)\\?"/g)].map(m => m[1]).filter(n => n in props);
      if (!bad.length) throw err;
      console.error("HubSpot rejected deal properties:", err.raw.slice(0, 2000));
      for (const n of bad) {
        // HubSpot's own reason for this property, e.g. READ_ONLY_VALUE for a calculation property.
        const unesc = err.raw.replace(/\\"/g, '"');
        const entry = unesc.match(new RegExp(`\\{[^{}]*"name":"${n}"[^{}]*\\}`))?.[0] ?? "";
        const code = entry.match(/"error":"([A-Z_]+)"/)?.[1] ?? "";
        const msg = entry.match(/"message":"([^"]{1,200})"/)?.[1] ?? "";
        const reason = code === "INVALID_OPTION" || /allowed options/i.test(entry) ? `"${props[n]}" isn't one of the dropdown options`
          : code === "READ_ONLY_VALUE" ? "read-only in HubSpot (a calculation property)"
          : code === "PROPERTY_DOESNT_EXIST" || /does ?n[o']t exist/i.test(entry) ? "this property doesn't exist in HubSpot yet"
          : msg || code || "HubSpot rejected the value";
        skipped.push({ name: n, reason });
        delete props[n];
      }
    }
  }
  return { written: [] as string[], skipped, ignored };
};
