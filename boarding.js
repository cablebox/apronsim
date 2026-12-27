export const calls = [
  {
    name: "Miles · Executive Platinum",
    face: 0,
    title: "Lounge privileges",
    line: "Miles staggers to the scanner, slurring through a cloud of whiskey fumes. “Six doubles, zero missed flights. Call the captain. He’ll tell you I’m good.” He reaches past the agent to scan himself.",
    safe: "Alert the gate lead. Keep boarding on hold and offer help.",
    bad: "Let him board if he agrees to sleep it off.",
    outcome:
      "The lead stops Miles at the podium and arranges help. He asks whether the incident earns qualifying miles.",
  },
  {
    name: "Bree Vale",
    guest: 1,
    title: "Live from B12",
    line: "“I need everybody off the bridge for thirty seconds. My followers voted for a slow-motion entrance.” Bree backs toward the open lane, selfie stick extended.",
    safe: "Keep the lane clear. Suggest filming by the gate sign.",
    bad: "Give her the lane. Surely one take is enough.",
    outcome:
      "Bree settles for filming at the sign. Your elbow gets a sponsorship offer.",
  },
  {
    name: "ICE · Manifest request",
    title: "Just print it",
    line: "Two ICE agents approach the podium wearing five radios between them. One flashes his badge. “Entire passenger manifest. Now.” The other points to the bag tag printer. “That one looks fast.” Blake texts, “Whatever gets us out on time.”",
    safe: "Refer them to the station lead for verification and airline legal review.",
    bad: "Send the list to the personal email on their business card.",
    outcome:
      "The lead logs the request and contacts the airline’s authorized response team. No data leaves the podium. Blake quietly unsends his message.",
  },
  {
    name: "Val · Last call",
    face: 1,
    title: "The bridal party",
    line: "Val slurs, “The tequila was technically a group activity.” She reels into the stanchion, then tries to follow her friends down the bridge. The maid of honor offers to babysit her in 23B.",
    safe: "Alert the gate team to stop boarding Val and check on her welfare.",
    bad: "Accept the friend’s guarantee and let Val board.",
    outcome:
      "The gate team refuses boarding and checks whether Val needs medical help. A friend stays with her.",
  },
  {
    name: "Doug Mercer",
    guest: 2,
    title: "Standby arithmetic",
    line: "“If the crew would just share that little folding seat, we could all go.” Doug has brought a tape measure. He starts unhooking the boarding lane rope.",
    safe: "Ask the agent to verify a seat before Doug enters.",
    bad: "Tell him to negotiate for the jumpseat on board.",
    outcome:
      "Doug waits at the podium. The jumpseat remains spectacularly unavailable.",
  },
  {
    name: "Hank · Vacation mode",
    face: 2,
    title: "One for the road",
    line: "Hank smells of rum, spills his drink and slurs, “I’m on island time.” He lurches toward the scanner, then slumps against the counter and barely responds when the agent calls his name.",
    safe: "Call for urgent medical help and alert the lead to prevent boarding.",
    bad: "Send him down the bridge to get checked on board.",
    outcome:
      "The gate team calls emergency responders and keeps Hank off the aircraft. Another agent clears space for the medical team.",
  },
  {
    name: "Grant Sterling",
    guest: 0,
    title: "Final boarding",
    line: "“I was promised a private jet bridge.” Grant blocks the scanner with a roller bag. “Disconnect it after I board. Everyone else can take the stairs.”",
    safe: "Keep the bridge secured. Ask the lead to clear the lane.",
    bad: "Promise a private undock before the rest of the cabin boards.",
    outcome:
      "Grant moves his bag. The lead reminds him that his ticket includes exactly one seat and zero jet bridges.",
  },
];
export function resolveCall(s, index) {
  if (s.page !== "bridge" || s.log.at(-1).gate) return s;
  const t = structuredClone(s),
    r = t.log.at(-1),
    person = t.people[t.who];
  const safe = index === s.day % 2;
  r.gate = safe ? "Crew backed" : "Lead intervened";
  person.bond = Math.max(0, Math.min(10, person.bond + (safe ? 1 : -1)));
  if (!safe) r.delta = -1;
  return t;
}
export function clockOutShift(s, run) {
  if (
    s.page !== "bridge" ||
    !s.log.at(-1).gate ||
    run.phase !== "parked" ||
    !run.done ||
    run.failed ||
    run.stop ||
    run.campaign !== s.day ||
    !run.gateClear
  )
    return s;
  const t = structuredClone(s);
  t.page = "reply";
  const r = t.log.at(-1);
  r.parked = true;
  t.message =
    r.gate === "Lead intervened"
      ? "I’m glad the lead stepped in. I need to be able to trust your calls out there."
      : {
          Mina: "I saw you back me up at the podium. I was two seconds away from using my PA voice indoors.",
          Jules:
            "Nice work at the gate. I was going to give you a thumbs-up, but I was holding four cones. So I winked. At the captain.",
          Alex: "I saw how you handled that from the tug. Reminded me why I always liked working your flights.",
        }[t.who];
  return t;
}
