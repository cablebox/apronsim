// Fictional practice story only. Motion is inhibited until the crew releases the stand.
import { emergencyStop } from "./physics.js";
export const incidents = {
  tray: [
    "Cable tray collapse",
    "A corroded hanger lets go. Four conduits are lying across the wheel path.",
    "The whole tray came down. I held my clipboard underneath it for a bit. Can’t be fixed.",
  ],
  fuse: [
    "Blown drive fuse",
    "A chafed harness shorts out. The drive fuse opens and the motor contactor drops.",
    "No drive power. I put my multimeter on the desk and waited for it to say something. Can’t be fixed.",
  ],
  panel: [
    "Loose access panel",
    "Two missing fasteners and a zip tie finally agree to part ways. The access cover lands in front of the bogie.",
    "I found the missing inspection panel. It’s down there inspecting the pavement. Can’t be fixed.",
  ],
};
export function newShift(kind, random = Math.random) {
  const deck = Object.keys(incidents);
  if (kind === "random") kind = deck[Math.floor(random() * deck.length)];
  return {
    queue: kind === "all" ? deck : [kind],
    page: "intro",
    hearts: 0,
    who: 0,
    call: 0,
    remaining: 1.3 + random() * 1.5,
    age: 0,
  };
}
export function shiftTick(s, dt) {
  const t = s.story;
  if (!t || s.failed) return;
  if (t.fault) {
    t.age = Math.min(3, t.age + dt);
    if (t.repair > 0) {
      t.repair = Math.max(0, t.repair - dt);
      if (!t.repair) {
        t.fault = null;
        t.page = null;
        t.remaining = 1.6;
        t.released = true;
        s.wait = 1.2;
      }
    }
    return;
  }
  if (
    !t.queue.length ||
    s.phase !== "drive" ||
    s.stop ||
    !(s.v || s.turn || s.spin || s.lift)
  )
    return;
  t.remaining -= dt;
  if (t.remaining > 0) return;
  t.fault = t.queue.shift();
  t.call++;
  t.age = 0;
  t.released = false;
  t.page = "dispatch";
  emergencyStop(s);
  return true;
}
export const names = ["Mina", "Jules", "Kip"];
export function sceneCard(t) {
  const name = names[t.who],
    mina = t.who === 0;
  const dialog = (speaker, line, ...choices) => ({ speaker, line, choices });
  const say = (line, ...choices) => dialog(t.who, line, ...choices);
  const choice = (label, next, hearts = 0) => ({ label, next, hearts });
  switch (t.page) {
    case "intro":
      return dialog(
        0,
        "Vic asked me out. I said no. He quit halfway through his shift and took the only copy of the bridge manual. Apparently it was on his phone.",
        choice("Mina, you don’t owe the airport a date.", "mina"),
        choice("Ask Jules on the ramp how bad it is.", "jules"),
      );
    case "mina":
      return dialog(
        0,
        "Thanks. I’m the customer service agent. Somehow that now includes explaining to 186 people why their gate has a check engine light.",
        choice("I’ll take the radio. Save me a seat at break?", "work", 1),
        choice("I’ll send you my very best hold music.", "work"),
      );
    case "jules":
      return dialog(
        1,
        "The new maintenance crew just asked me which end goes on the airplane. I’m Jules. I usually marshal aircraft. Tonight I’m apparently mentoring adults.",
        choice("Want company for the midnight coffee run?", "work", 1),
        choice("Draw them a little airplane. Label both ends.", "work"),
      );
    case "dispatch":
      return dialog(
        2,
        incidents[t.fault][2],
        choice("Is there anybody else on shift?", "backup"),
        choice("Keep B12 closed. Request a qualified crew.", "crew"),
        choice("Divert the flight and tag B12 out of service.", "divert"),
      );
    case "backup":
      return dialog(
        2,
        "I’m Kip’s supervisor, Pip. Yes, we’re identical twins. No, I don’t know how it works either. I’ve escalated this to our group chat.",
        choice("Call the certified crew across the field.", "crew"),
        choice("Move the flight to another gate.", "divert"),
      );
    case "crew":
      return say(
        mina
          ? "I moved boarding back twenty minutes. What should I put on the screen?"
          : "I’ve got the stand roped off. What should I tell the crew?",
        choice(
          mina
            ? "“Gate unavailable.” I’ll help with the line."
            : "“Stand clear.” I’ll cover the next radio check.",
          "repair",
          1,
        ),
        choice(
          mina
            ? "“Gate experiencing personal growth.”"
            : "“The airport is shedding its winter coat.”",
          "repair",
        ),
      );
    case "divert":
      return say(
        "Dispatch moved the flight. B12 is locked out until engineering clears it. We’re officially off the clock.",
        choice("Walk out together.", "invite", 1),
        choice("Head straight for the employee shuttle.", "solo"),
      );
    case "invite":
      return say(
        mina
          ? "We’ve got forty minutes before the last train. The noodle place by arrivals is still open."
          : "I know a spot above the parking garage where you can see both runways. I brought two hot chocolates.",
        choice("I’d like that. Is this a date?", "ask"),
        choice("As friends? I could use a good laugh.", "friends"),
        choice("Rain check. I need twelve hours of sleep.", "solo"),
      );
    case "ask":
      return say(
        t.hearts >= 2
          ? "Yes. One condition. If your radio goes off, we both pretend it’s a song."
          : "I like hanging out, but I’d rather keep it friendly.",
        ...(t.hearts >= 2
          ? [
              choice("Switch the radio off and take their hand.", "after", 1),
              choice("Actually, let’s keep it casual tonight.", "friends"),
            ]
          : [choice("Friends sounds good.", "friends")]),
      );
    case "after":
      return say(
        mina
          ? "The noodle shop gives us a free dessert if we can tell them how we met. What are you going to say?"
          : "You know what I did before the ramp? Ballroom dancing. We’ve got an empty rooftop and the baggage tugs are beeping in three-four time.",
        choice(
          mina
            ? "Our eyes met over a stack of meal vouchers."
            : "Offer your hand for a waltz.",
          "date",
        ),
        choice(
          mina
            ? "Tell them the whole thing, starting with Vic."
            : "Do the international hand signal for ‘chocks in’.",
          "detour",
        ),
      );
    case "detour":
      return say(
        mina
          ? "The cashier puts down the cake. “Wait. Vic works here now. He’s in the back fixing the dishwasher.”"
          : "Jules laughs so hard he spills the cocoa. A passing tug driver solemnly returns your signal.",
        choice(
          mina
            ? "Split the cake and leave Vic to his dishwasher."
            : "Clean up the cocoa together and try that waltz.",
          "date",
        ),
        choice("Make it a story to tell our friends.", "friends"),
      );
    case "date":
      return say(
        mina
          ? "Over noodles, Mina folds your receipt into a tiny jet bridge. It stays upright. You agree to meet again on Friday."
          : "Jules points out a shooting star. It’s the red-eye to Cleveland. You kiss anyway.",
        choice("Finish shift", "end"),
      );
    case "friends":
      return say(
        name +
          " starts a group chat called ‘People Who Know Which End Goes on the Airplane.’ There are two members.",
        choice("Finish shift", "end"),
      );
    case "solo":
      return say(
        "The employee shuttle breaks down. Kip gets on, takes one look at the driver and says, “Can’t be fixed.”",
        choice("Finish shift", "end"),
      );
  }
}
export function decide(t, i) {
  const c = sceneCard(t)?.choices[i];
  if (!c) return;
  t.hearts = Math.min(3, t.hearts + c.hearts);
  if (c.next === "jules") t.who = 1;
  if (c.next === "divert") t.diverted = true;
  if (c.next === "repair") t.repair = 5;
  if (c.next === "end") t.ending = t.page;
  t.page = c.next === "work" ? null : c.next;
}
