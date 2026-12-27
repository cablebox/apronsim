const choice = (label, reply, bond, memory) => ({ label, reply, bond, memory });

export default [
  (s) => ({
    line: "You’re up next on the bid sheet. I took nights. And before you ask, yes, I still use the crab pen you won me on the pier. Captain Clack has more seniority than either of us.",
    choices: [
      choice(
        "Can I borrow the captain?",
        "Careful. His left claw clicks the pen. His right claw fires a tiny spring into the carpet. We lost a whole Sunday to that once.",
        1,
        "crab",
      ),
      choice(
        "I miss our breakfasts after shift.",
        "Me too. I tried going back alone. The waitress put down two forks and I ate an entire Dutch baby out of embarrassment.",
        2,
        "breakfast",
      ),
      choice(
        "Which line gets me the least Alex?",
        "Mornings. You can just say you want space. I know how to read a schedule.",
        -1,
        "space",
      ),
    ],
  }),

  (s) => ({
    line:
      s.status === "dating"
        ? "Somebody saw us together and started a pool on when we’ll tell the crew. I’ve got ten bucks on never. Help me retire early."
        : "Apparently we’re secretly engaged. The bag room has a venue, a DJ and a surprisingly firm opinion about chair covers. Want me to shut it down?",
    choices: [
      choice(
        "Yeah. I’d like a little privacy.",
        "Done. I’ll talk to the bag room. You may still get a call from my aunt. She works oversize and she’s very fast.",
        2,
        "private",
      ),
      choice(
        "Let’s tell them together after work.",
        "Deal. If I freeze, you start. I can talk to a flight deck all day. Six coworkers eating string cheese? Terrifying.",
        2,
        "together",
      ),
      choice(
        "I’ll let you take the heat.",
        "Ah, a solo performance. Good thing my aunt can do the lighting.",
        -1,
        "solo",
      ),
    ],
  }),

  (s) => ({
    line:
      s.memory[0] === "space"
        ? "I know you wanted space. Dispatch put me on your pushback crew anyway. Tug’s parked, headset’s off. How’d that feel?"
        : s.status === "dating"
          ? "First push together since we got back together. Perfect stop on the mark. Then I got out of the tug and bowed to the nose gear. Please tell me only you saw."
          : "Of course they put your ex on the tug. We just did a flawless pushback and now I can’t figure out how to say hi to you in the break room. Hi.",
    choices: [
      choice(
        "I still trust you out there.",
        "I was hoping you did. I used to ask dispatch if you’d requested a different driver. Finally they told me to get a hobby.",
        2,
        "trust",
      ),
      choice(
        "Let’s keep it professional on shift.",
        "Works for me. If you see me waving both arms in here, the microwave’s on fire again.",
        1,
        "work",
      ),
      choice(
        "I’m requesting a different crew.",
        "Okay. I’ll give you room. For the record, I liked working with you today.",
        0,
        "crew",
      ),
    ],
  }),

  (s) => ({
    line: "Mandatory OT. Our union contract says they have to exhaust the volunteer list first, then assign in reverse seniority. The steward checked. Congratulations to us, the two youngest dinosaurs.",
    choices: [
      choice(
        "Split my emergency dumplings?",
        "You still carry those? Hang on. I’ve got soy sauce in my lunch bag. I keep packing two packets and I know exactly why.",
        2,
        "dumplings",
      ),
      choice(
        "Let’s check our release times together.",
        "Good call. I’ll grab our steward. Last time the board had me working until 26 o’clock.",
        1,
        "clock",
      ),
      choice(
        "You can cover my half too, right?",
        "Sure. Let me hatch a second Alex real quick. You’ll need to get that one a badge.",
        -1,
        "clone",
      ),
    ],
  }),

  (s) => ({
    line:
      s.memory[0] === "breakfast"
        ? "Remember those breakfasts you said you missed? The diner’s still open. My non-rev weekend just got bumped by a youth orchestra, so I’m free. Two forks?"
        : "My non-rev weekend died at the gate. Last seat went to a cello. A cello got a window and I got a meal voucher from my mom. It’s a five in an envelope.",
    choices: [
      choice(
        "Diner run? I’ve got five bucks.",
        "I’ll match that. Ten bucks buys a pancake the size of a hubcap. I’ll ask for two forks this time. Out loud.",
        2,
        "diner",
      ),
      choice(
        "Let’s try standby on the first flight out.",
        "I’ll check the loads. You check the departures hall for anyone carrying a tuba.",
        1,
        "standby",
      ),
      choice(
        "I need a weekend to myself.",
        "Enjoy it. I’m taking Mom out for fries. She’ll insist on paying.",
        1,
        "rest",
      ),
    ],
  }),

  (s) => ({
    line:
      s.status === "dating"
        ? "Employee lot, row K. Right where we broke up. I used to park three rows over to avoid this spot. Now I kind of want a new memory here. Got a minute?"
        : "Row K. This is where I said I was fine with breaking up and then tried to unlock a stranger’s Corolla for ten minutes. I owe you an apology for the part where I stopped answering your texts.",
    choices: [
      choice(
        "Stay a minute. Tell me what happened.",
        "I thought if I let you see how hurt I was, you’d stay out of guilt. Then I got lonely and made it your job to guess. I’m sorry.",
        2,
        "honest",
      ),
      choice(
        "Walk me to my car? We can start there.",
        "Yeah. Hey, look. That Corolla’s still here. We used to be pretty serious, me and that car.",
        1,
        "walk",
      ),
      choice(
        "I’m ready to leave that night alone.",
        "Okay. Thanks for saying it straight. I’ll see you at the time clock.",
        1,
        "closure",
      ),
    ],
  }),

  (s) => ({
    line:
      s.status === "dating"
        ? "The SFO transfer came through? I’d miss you here at LAX. I’d also like to be the person you call when you get good news, even when it scares me. Can we talk before you decide?"
        : s.partner
          ? "SFO, huh? I hope you and " +
            s.partner +
            " get a quiet minute to talk it over. I can keep the crew busy. My aunt’s been waiting years to explain how oversize works."
          : s.memory[5] === "honest"
            ? "After our talk in row K, I’m done making you guess. I’d miss you if you left LAX. I’m proud you got the SFO offer. Both things are true."
            : "Heard about your SFO offer. I started writing you a list of reasons to stay at LAX. Got as far as ‘good tacos’ and realized most of the list was going to be about me.",
    choices: [
      choice(
        "What would you miss most?",
        "That little double tap you do on the break room window when you see me. Even when things got weird between us, you kept doing it.",
        2,
        "window",
      ),
      choice(
        "Can I borrow a pen while I think?",
        s.memory[0] === "crab"
          ? "The captain remembers you. Keep him this time. I’ve got a whole bag of replacement springs."
          : "Take Captain Clack. Wherever you end up, I want you to have at least one senior employee on your side.",
        2,
        "captain",
      ),
      choice(
        "I need to make this call on my own.",
        "I get it. I’ll be outside. If you hear cheering, my aunt just got a kayak through the door.",
        1,
        "independent",
      ),
    ],
  }),
];
