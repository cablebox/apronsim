const host = "https://apronsim-b12-jet-bridge.floralcity32.chatgpt.site";
export async function api(route, mode, data) {
  const url = new URL(
    "/api/" + route,
    location.hostname.endsWith(".chatgpt.site") ? location.origin : host,
  );
  url.searchParams.set("mode", mode);
  const response = await fetch(url, {
    ...(data ? { method: "POST", body: JSON.stringify(data) } : {}),
    signal: AbortSignal.timeout(30000),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Server unavailable");
  return payload;
}
export function stored(key) {
  try {
    return JSON.parse(localStorage.getItem("apron." + key));
  } catch {
    return null;
  }
}
export function remember(key, value) {
  try {
    localStorage.setItem("apron." + key, JSON.stringify(value));
  } catch {}
}
export const summary = (s) =>
  s.errors +
  " coached · " +
  (s.precision / 10).toFixed(1) +
  "% alignment · " +
  (s.time / 10).toFixed(1) +
  " s · " +
  (s.gap / 100).toFixed(2) +
  " in gap";
