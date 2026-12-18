import type { Config } from "@netlify/functions";
import { hasValidSession } from "../lib/session.mts";

// Saves one row per Upload Record to CRM in the "OODC Spreadsheet" Google Sheet.
// The sheet has a small Apps Script web app (google-apps-script/OODC-Sheet-Logger.gs)
// that appends the row, matching cells to columns by heading.
// Its URL and shared secret live only in Netlify env:
//   SHEETS_WEBHOOK_URL    - the Apps Script web app URL (…/exec)
//   SHEETS_WEBHOOK_SECRET - the same random secret saved in the script's properties

const MAX_CELLS = 400;
const MAX_CELL = 50_000;

export default async (req: Request) => {
  if (!hasValidSession(req)) return Response.json({ error: "Please log in again." }, { status: 401 });
  const url = Netlify.env.get("SHEETS_WEBHOOK_URL");
  const secret = Netlify.env.get("SHEETS_WEBHOOK_SECRET");
  if (!url || !secret) return Response.json({ error: "The Google Sheet isn't connected yet (SHEETS_WEBHOOK_URL / SHEETS_WEBHOOK_SECRET)." }, { status: 503 });
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return Response.json({ error: "SHEETS_WEBHOOK_URL isn't an Apps Script web app URL." }, { status: 500 });

  let p: any;
  try {
    p = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const row = Array.isArray(p?.row) ? p.row : null;
  if (!row || !row.length || row.length > MAX_CELLS) return Response.json({ error: "Invalid row." }, { status: 400 });
  const cells: [string, string | number][] = [];
  for (const c of row) {
    if (!Array.isArray(c) || typeof c[0] !== "string" || !c[0].trim()) return Response.json({ error: "Invalid row." }, { status: 400 });
    const v = typeof c[1] === "number" && isFinite(c[1]) ? c[1] : String(c[1] ?? "");
    // A leading = + - @ would make Sheets treat text as a formula.
    cells.push([c[0].slice(0, 200), typeof v === "string" ? (/^[=+\-@]/.test(v) && isNaN(Number(v)) ? `'${v}` : v).slice(0, MAX_CELL) : v]);
  }

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20_000);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, row: cells }),
      redirect: "follow",
      signal: ctrl.signal,
    }).finally(() => clearTimeout(t));
    const text = await res.text();
    let data: any = {};
    try { data = JSON.parse(text); } catch { /* Apps Script returns HTML on errors */ }
    if (!res.ok || !data.ok) {
      console.error("Sheet log failed:", res.status, text.slice(0, 500));
      return Response.json({ error: data.error || `Google Sheet didn't accept the row (${res.status}).` }, { status: 502 });
    }
    return Response.json({ ok: true, rowNumber: data.row ?? null });
  } catch (err) {
    console.error("Sheet log failed:", err);
    return Response.json({ error: "Couldn't reach the Google Sheet." }, { status: 502 });
  }
};

export const config: Config = {
  path: "/api/sheet-log",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
