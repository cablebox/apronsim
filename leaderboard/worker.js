import { verify, week, version, challenge } from "./race.js";
import { aircraft, models } from "../physics.js";
import gates from "../dist/gates/gates.json" with { type: "json" };
const base = "https://cablebox.github.io/apronsim/";
const headers = {
  "Access-Control-Allow-Origin": "https://cablebox.github.io",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};
function json(data, status = 200) {
  return Response.json(data, { headers, status });
}
const error = (message, status = 400) => json({ error: message }, status);
async function body(request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error();
  const decoder = new TextDecoder();
  let size = 0,
    text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 600000) {
      await reader.cancel();
      throw Error();
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      if (env.ASSETS) {
        const resp = await env.ASSETS.fetch(req);
        if (resp.ok) return resp;
      }
      return Response.redirect(base + url.pathname.slice(1) + url.search, 302);
    }
    if (req.method === "OPTIONS") return new Response(null, { headers });
    const db = env.DB;
    const now = Date.now(),
      date = week(now),
      mode = url.searchParams.get("mode") === "fault" ? "fault" : "full";
    const id = date + "-" + mode + "-" + version;
    const sql = (q, ...args) => db.prepare(q).bind(...args);
    if (req.method === "GET" && url.pathname === "/api/board") {
      const airport = url.searchParams.get("airport") || "";
      const page = Math.min(
        1000,
        Math.max(0, parseInt(url.searchParams.get("page")) || 0),
      );
      const order = "errors,precision DESC,time";
      const { results } = await sql(
        "SELECT airport,gate,errors,precision,time,gap,RANK() OVER (ORDER BY " +
          order +
          ") AS place FROM records WHERE challenge=? AND (?='' OR airport=?) ORDER BY " +
          order +
          ",airport,gate LIMIT 26 OFFSET ?",
        id,
        airport,
        airport,
        page * 25,
      ).all();
      const { a, m } = challenge(date, mode);
      return json({
        date,
        id,
        mode,
        aircraft: aircraft[a][0],
        bridge: models[m][0],
        more: results.length > 25,
        rows: results.slice(0, 25),
      });
    }
    if (req.method !== "POST") return error("Unknown route", 404);
    let data;
    try {
      data = await body(req);
      if (!data || typeof data !== "object") throw Error();
    } catch {
      return error("Invalid data");
    }
    if (data.challenge !== id)
      return error("Challenge changed. Refresh and start again.");
    const ip = req.headers.get("CF-Connecting-IP") || "dev";
    const window = Math.floor(now / 60000);
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(window + "|" + ip),
    );
    const bucket = Array.from(new Uint8Array(hash).slice(0, 12)).join("-");
    const rate = await sql(
      "INSERT INTO rate VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count",
      bucket,
      now + 120000,
    ).first();
    if (rate.count > 30)
      return error("Too many requests. Wait one minute.", 429);
    if (url.pathname === "/api/start") {
      const { airport, gate } = data;
      if (
        typeof airport !== "string" ||
        !Object.hasOwn(gates, airport) ||
        !gates[airport].gates.includes(gate) ||
        gates[airport].repeated.includes(gate)
      )
        return error("Choose an unambiguous gate.");
      const token = crypto.randomUUID();
      await db.batch([
        sql("DELETE FROM attempts WHERE started<?", now - 3600000),
        sql("DELETE FROM rate WHERE expires<?", now),
        sql(
          "INSERT INTO attempts(id,started,airport,gate,challenge) VALUES(?,?,?,?,?)",
          token,
          now,
          airport,
          gate,
          id,
        ),
      ]);
      return json({
        token,
        airport,
        gate,
        date,
        mode,
        challenge: id,
        started: now,
      });
    }
    if (url.pathname !== "/api/finish" || typeof data.token !== "string")
      return error("Unknown run");
    const run = await sql(
      "SELECT * FROM attempts WHERE id=? AND challenge=? AND started>=?",
      data.token,
      id,
      now - 3600000,
    ).first();
    if (!run) return error("Run expired. Start a new challenge.");
    if (run.used) return error("Run already submitted.", 409);
    let result;
    try {
      result = verify(date, mode, data.events, now - run.started);
    } catch {
      return error(
        "Replay did not verify. Complete every stage through sign-off.",
      );
    }
    const { errors, precision, time, gap } = result;
    const saved = await db.batch([
      sql(
        `INSERT INTO records SELECT ?,?,?,?,?,?,? FROM attempts WHERE id=? AND used=0
 ON CONFLICT(challenge,airport,gate) DO UPDATE SET errors=excluded.errors,precision=excluded.precision,time=excluded.time,gap=excluded.gap
 WHERE (excluded.errors,-excluded.precision,excluded.time)<(records.errors,-records.precision,records.time)`,
        id,
        run.airport,
        run.gate,
        errors,
        precision,
        time,
        gap,
        run.id,
      ),
      sql("UPDATE attempts SET used=1 WHERE id=? AND used=0", run.id),
    ]);
    if (!saved[1].meta.changes) return error("Run already submitted.", 409);
    return json({ ...result, best: !!saved[0].meta.changes });
  },
};
