import Mina from "./ramp-mina.js";
import Jules from "./ramp-jules.js";
import Alex from "./ramp-alex.js";
const arcs = { Mina, Jules, Alex };
export const names = Object.keys(arcs);
export const titles = [
  "Bid closes at midnight",
  "Everybody knows",
  "Pushback with your ex",
  "Sixteen hours together",
  "Two names, one seat",
  "Employee lot C",
  "Last call for transfers",
  "Thirty days later",
];
const roster = [
  ["04:00 · Gate with Mina", "14:00 · Ramp with Jules", "22:00 · OT with Alex"],
  [
    "Check the podium",
    "Find the source by the cones",
    "Read the tug crew chat",
  ],
  [
    "Hide behind the scanner",
    "Walk the wing with Jules",
    "Face Alex on headset",
  ],
  ["Cover the gate", "Help at the belt", "Check the tug roster"],
  ["List with Mina", "List with Jules", "List with Alex"],
  [
    "Knock on Mina’s window",
    "Catch Jules by the shuttle",
    "Walk Alex to their car",
  ],
  ["Ask Mina", "Tell Jules", "Call Alex"],
];
const dates = {
  Mina: [
    "Mina turns over a boarding pass. On the back are two stick figures holding hands. “Good. I was running out of places to hide these.”",
    "At karaoke Mina sings both halves of a duet, then pulls you in for the last chorus. You miss every note. She kisses you anyway.",
    "Mina’s sister sends over the new script. Your character survives the first episode. Apparently that’s a big deal.",
    "Your anniversary dinner is a vending machine picnic at 2 a.m. Mina has arranged the pretzels to spell out your initials.",
    "Mina takes you to the library to meet her sister. The scream is so loud you both get escorted out.",
    "You spend the evening on the hood of Mina’s car guessing destinations. The loser owes the winner a kiss. Mina guesses the moon six times.",
    "Mina hands you a boarding pass marked NO EXPIRATION. “That’s how long I’d like to keep doing this.”",
  ],
  Jules: [
    "Jules takes out his phone. “Can I cancel a calendar event?” It says PRACTICE ASKING THEM OUT, daily, no end date.",
    "Jules takes you bowling. Every time he gets a strike he turns around to make sure you saw it. The third time you meet him halfway for a kiss.",
    "At the taco truck, the cook already knows your order. Jules admits he’s been rehearsing this date on his lunch breaks.",
    "Jules falls asleep on your shoulder before the opening credits. You wake up two hours later with popcorn in your sleeve.",
    "Dot insists you come over for dinner. Jules spends dessert trying to confiscate the family photo albums.",
    "You slow dance under a parking lot light to a song Jules is softly humming. Halfway through, you recognize the hold music from scheduling.",
    "Jules shows you the first unsent text he ever wrote you. It ends with seventeen question marks. You type a single yes.",
  ],
  Alex: [
    "Alex reaches across the diner booth. “New rule. When one of us is scared, we say so. Even if it’s two in the morning.” You lace your fingers through theirs.",
    "Alex takes the long way home. At the overlook they ask if they can kiss you. The airport lights come on while you’re still saying yes.",
    "You spend Sunday fixing Alex’s record player. When it finally spins, they pull you up to dance in the kitchen.",
    "You split dumplings outside the closed diner. For the first time in months, neither of you checks the clock.",
    "Alex takes you back to the pier. You spend twenty dollars winning a matching crab pen. Alex names yours First Officer.",
    "You hold hands on the last shuttle. Alex rests their head on your shoulder. “We’re getting better at the quiet parts.”",
    "At sunrise you watch planes land together. Alex says they love you, then waits. This time you know how to answer.",
  ],
};
export function fresh() {
  return {
    day: 0,
    page: "roster",
    station: "LAX",
    partner: null,
    who: "Mina",
    people: Object.fromEntries(
      names.map((n) => [
        n,
        {
          bond: 0,
          status: n === "Alex" ? "ex" : "friends",
          memory: [],
          dates: 0,
        },
      ]),
    ),
    log: [],
  };
}
export const key = "apronsim.ramp.v1";
export function restore(raw) {
  try {
    const s = JSON.parse(raw);
    if (
      !Number.isInteger(s.day) ||
      !titles[s.day] ||
      !names.includes(s.who) ||
      !Array.isArray(s.log) ||
      !names.every((n) => Array.isArray(s.people[n].memory))
    )
      return fresh();
    if (scene(s).choices.length) return s;
  } catch {}
  return fresh();
}
function clockOut(s) {
  const { day, partner, who } = s;
  if (day === 6) return "Your next roster says " + s.station + ".";
  if (partner && partner !== who) {
    const texts = [
      "",
      "I heard about your extremely fake wedding. Am I invited?",
      "Saw you on the headset. You okay? I saved you a seat on the bus.",
      "I canceled dinner. I’m outside with takeout and two forks.",
      "Should I pick you up or have you moved into the lounge?",
      "Text me when you get home. Big day tomorrow.",
    ];
    return partner + " texts, “" + texts[day] + "”";
  }
  if (day === 4)
    return {
      Mina: "Your Sunday off survived the bid. You can try the first flight tomorrow.",
      Jules:
        "Weekend duty starts at two. Your getaway has become a very expensive airport breakfast.",
      Alex: "The overtime check clears just in time to buy a confirmed seat next weekend.",
    }[s.log[0].name];
  if (!partner) return "Your alarm is set. The group chat is still typing.";
  return (
    partner +
    [
      " pinned your chat.",
      " changed your contact name to ‘Definitely just coworkers’.",
      " sent you a photo of two very crooked hearts drawn in the break room window.",
      " fell asleep on the shuttle with your hand in theirs.",
      "",
      " saved a space next to you for tomorrow.",
    ][day]
  );
}
function briefing(s) {
  const last = s.log.at(-1);
  const note =
    last?.event === "Breakup"
      ? last.former + " asked for a different van. Dispatch sent a two-seater. "
      : last?.event === "First date"
        ? "Someone saw you with " +
          last.name +
          ". The crew chat has 87 unread messages. "
        : "";
  return (
    note +
    [
      "You’ve got just enough seniority to hold mornings at LAX. Or take the late line with your crush. Or make time and a half with Alex, the ex who still has your good hoodie.",
      "Your bid cleared. " +
        s.bid +
        ". A blurry photo of two people sharing a charger has made it all the way to the pilots’ group chat.",
      (s.partner === "Alex"
        ? "You and Alex are back together."
        : "Your ex Alex is on the tug.") +
        " Captain wants to know why the entire break room is watching this pushback.",
      "Blake just extended your shift to sixteen hours. The volunteer sheet is blank. Sam wants screenshots for the union. Your dinner reservation is in eleven minutes.",
      "The non-rev list just went from twelve open seats to one. A honeymoon couple has appeared out of thin air. Who’s getting stranded with you?",
      "It’s 01:20. The shuttle driver has seen enough of your personal life to write a book. Tonight he’s giving you ten minutes.",
      "SFO offered you a transfer. Better hours, worse rent. The bid desk needs an answer tonight. Who gets to hear it first?",
    ][s.day]
  );
}
export function scene(s) {
  const { day: d, who: n, partner: p, people } = s,
    c = people[n];
  const card = (title, line, choices, portrait = n) => ({
    title,
    line,
    choices,
    portrait,
  });
  const act = (label, page, change = () => {}) => ({
    label,
    go: (t) => {
      change(t);
      t.page = page;
    },
  });
  const next = d === 6 ? "transfer" : "report";
  const log = (t, event) => {
    t.log.at(-1).event = event;
  };
  const split = (t) => {
    t.log.at(-1).former = p;
    t.people[p].status = "ex";
    t.partner = null;
    log(t, "Breakup");
    t.message =
      p +
      " sits quietly for a minute. “Okay. I’ll get my things on Sunday. Can we please tell the crew ourselves?”";
  };
  switch (s.page) {
    case "roster":
      return card(
        titles[d],
        briefing(s),
        names.map((name, i) =>
          act(roster[d][i], "talk", (t) => {
            t.who = name;
            if (!d)
              t.bid = [
                "Early starts, Sundays off",
                "Late starts, weekends on",
                "Night premium plus overtime",
              ][i];
          }),
        ),
        null,
      );
    case "talk": {
      const a = arcs[n][d]({ ...c, partner: p, station: s.station });
      return card(
        n,
        a.line,
        a.choices.map((o) =>
          act(o.label, "bridge", (t) => {
            const person = t.people[n];
            person.bond = Math.max(0, Math.min(10, person.bond + o.bond));
            person.memory[d] = o.memory;
            t.message = o.reply;
            t.log.push({
              name: n,
              memory: n === "Alex" ? o.label : o.memory,
              event: "Crew time",
              delta: o.bond,
            });
          }),
        ),
      );
    }
    case "bridge":
      return card(
        n,
        s.message +
          "\n\nYou’re on B12. Dock with a 2–3 inch gap, confirm the seal, answer Gate call, then undock and park to clock out. Reloading restarts the drive but keeps your choices.",
        [{ label: "Take the bridge controls", drive: true }],
      );
    case "reply": {
      const options = [];
      if (!p && c.bond >= 2 && s.log.at(-1).delta >= 0)
        options.push(
          act(
            c.status === "ex"
              ? "Ask for a fresh start together."
              : "Ask " + n + " out after work.",
            "moment",
            (t) => {
              t.partner = n;
              t.people[n].status = "dating";
              t.people[n].dates++;
              log(t, "First date");
              t.message = dates[n][0];
            },
          ),
        );
      if (p === n && s.log.at(-1).delta >= 0)
        options.push(
          act("Make time for a date.", "moment", (t) => {
            t.message = dates[n][c.dates];
            t.people[n].dates++;
            log(t, "Date night");
          }),
        );
      options.push(
        act(
          p === n ? "Call it a night. See you tomorrow." : "Keep it friendly.",
          next,
        ),
      );
      if (p === n && s.log.at(-1).delta < 0)
        options.push(
          act("Apologize and listen.", "moment", (t) => {
            t.people[n].bond++;
            log(t, "Made up");
            t.message =
              "“Thank you for coming back. I don’t need you to fix everything. I need you to hear me.” You put your phone away and stay.";
          }),
        );
      if (p) options.push(act("Talk to " + p + " about breaking up.", "split"));
      return card(n, s.message, options);
    }
    case "split":
      return card(
        p,
        "“You said we need to talk. Are you ending this?”",
        [
          act("Yes. Talk it through in private.", "moment", split),
          act("No. I want to work it out.", next),
        ],
        p,
      );
    case "moment":
      return card(
        s.log.at(-1).event,
        s.message,
        [act("Continue", next)],
        p || s.log.at(-1).former || n,
      );
    case "transfer":
      return card(
        "Station bid · LAX → SFO",
        p
          ? "The transfer is yours. " +
              p +
              " is staying in LA. You can try long distance or stay on this line together."
          : "Nobody gets to pick for you. Same crew or a new start?",
        ["SFO", "LAX"].map((a) =>
          act(
            a === "SFO"
              ? "Take the transfer to San Francisco."
              : "Stay with the LAX crew.",
            "report",
            (t) => (t.station = a),
          ),
        ),
        p || n,
      );
    case "report":
      return card(
        "Clocked out",
        s.log.at(-1).memory + "  ·  " + s.log.at(-1).event + ". " + clockOut(s),
        [
          act(
            d === 6 ? "One month later" : "Start shift " + (d + 2),
            d === 6 ? "ending" : "roster",
            (t) => t.day++,
          ),
        ],
      );
    case "ending": {
      const away = s.station === "SFO";
      const who =
        p || names.reduce((a, b) => (people[a].bond >= people[b].bond ? a : b));
      const line =
        p && people[p].bond < 3
          ? p +
            " asks to slow things down. You agree to a weekly phone date, starting tonight. This time, you set a reminder."
          : p
            ? (away
                ? "You’ve learned every flight between SFO and LAX. Today the last seat clears. "
                : "The two of you finally hold the same days off. ") +
              {
                Mina: "Mina meets you with a tiny recorder. “Ready to play my love interest?” Her sister yells from the phone, “PLEASE stop improvising the kissing noises.”",
                Jules:
                  "Jules is waiting with flowers and one traffic cone. “It’s the one from the day we met.” He looks down. “Probably.”",
                Alex: "Alex hands back your hoodie. Inside the pocket is a key to their apartment. “I’m asking this time. Want one?”",
              }[p]
            : (away
                ? "Your first morning in San Francisco, "
                : "At the next LAX briefing, ") +
              who +
              " sends you a screenshot. Somebody has started a rumor you’re dating the shuttle driver. You send it straight to the driver. He asks if this means he gets flight benefits.";
      return card(
        p
          ? away
            ? "Cleared for long distance"
            : "Same days off"
          : "The crew chat lives on",
        line,
        [act("Read the shift log", "credits")],
        who,
      );
    }
    case "credits":
      return card(
        "End of season",
        p ? "You and " + p + " · " + s.station : "Single · " + s.station,
        [act("Back to the ending", "ending")],
        p || n,
      );
  }
}
export function choose(s, i) {
  const t = structuredClone(s);
  scene(s).choices[i].go(t);
  return t;
}
