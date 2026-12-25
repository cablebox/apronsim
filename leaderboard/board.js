import { api, remember, stored, summary } from "./api.js";
const $ = (id) => document.getElementById(id);
const picker = $("mode"),
  start = $("start"),
  scope = $("scope");
let airport = "",
  gate = "",
  challenge = "",
  page = 0,
  request = 0,
  starting = false;
const saved = stored("team");
if (saved?.mode === "fault") picker.value = "fault";
export function team(a, g) {
  const changed = a !== airport;
  airport = a;
  gate = g;
  start.hidden = !g;
  if (g) remember("team", { airport, gate, mode: picker.value });
  scope.disabled = !a;
  if (changed) {
    scope.textContent = a ? "Only " + a : "Airport";
    if (scope.getAttribute("aria-pressed") === "true") {
      if (!a) scope.setAttribute("aria-pressed", "false");
      page = 0;
      refresh();
    }
  }
  update();
}
function update() {
  start.textContent = "Start ranked run · " + airport + " " + gate;
  start.disabled = starting || !challenge || !gate;
  const best = stored([challenge, airport, gate].join("."));
  $("best").textContent = best ? "Your device best · " + summary(best) : "";
}
async function refresh() {
  const seq = ++request;
  const filter = scope.getAttribute("aria-pressed") === "true" ? airport : "";
  $("scores").replaceChildren();
  $("empty").textContent = "Loading standings…";
  $("prev").hidden = $("next").hidden = true;
  $("challenge").textContent = "";
  challenge = "";
  update();
  try {
    const data = await api(
      "board?page=" + page + "&airport=" + encodeURIComponent(filter),
      picker.value,
    );
    if (seq !== request) return;
    challenge = data.id;
    $("challenge").textContent =
      data.aircraft + "  /  " + data.bridge + " · Week of " + data.date;
    $("empty").textContent = data.rows.length
      ? ""
      : "No sign-offs yet. Set the first gate record.";
    for (const row of data.rows) {
      const tr = $("scores").insertRow();
      for (const item of [
        row.place,
        row.airport + " " + row.gate,
        row.errors,
        (row.precision / 10).toFixed(1) + "%",
        (row.time / 10).toFixed(1) + "s",
      ])
        tr.insertCell().textContent = item;
    }
    $("prev").hidden = page === 0;
    $("next").hidden = !data.more;
    update();
  } catch {
    if (seq === request)
      $("empty").textContent =
        "Standings unavailable. Refresh to reconnect or continue in practice.";
  }
}
picker.onchange = () => {
  page = 0;
  if (gate) remember("team", { airport, gate, mode: picker.value });
  refresh();
};
scope.onclick = () => {
  scope.setAttribute(
    "aria-pressed",
    String(scope.getAttribute("aria-pressed") !== "true"),
  );
  page = 0;
  refresh();
};
$("prev").onclick = () => {
  page--;
  refresh();
};
$("next").onclick = () => {
  page++;
  refresh();
};
$("refresh").onclick = refresh;
start.onclick = async () => {
  starting = true;
  update();
  $("problem").textContent = "Reserving run…";
  try {
    const result = await api("start", picker.value, {
      airport,
      gate,
      challenge,
    });
    sessionStorage.setItem("apron.run", JSON.stringify(result));
    location.assign("../#ranked");
  } catch (e) {
    $("problem").textContent = "Unable to start. " + e.message;
    starting = false;
    update();
  }
};
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    starting = false;
    $("problem").textContent = "";
    refresh();
  }
});
refresh();
