const choice = (label, reply, bond, memory) => ({ label, reply, bond, memory });

export default [
  () => ({
    line: "Bid closes in six minutes. With my seniority I can hold Sundays off if I take the 4 a.m. starts. Sunday’s when my little sister and I record our space opera. Stop looking at me like you want to hear it.",
    choices: [
      choice(
        "I absolutely want to hear it.",
        "Fine. Headphones on. I play Captain Comet, the evil empress, and a door that won an award at a very small festival.",
        2,
        "Heard Captain Comet",
      ),
      choice(
        "Let’s check the relief lines first.",
        "Wait. Line 38 has Sundays AND a six o’clock start. I could eat breakfast with a fork like the people on TV.",
        1,
        "Found line 38",
      ),
      choice(
        "Surely the galaxy can skip a week.",
        "My sister works nights. That stupid hour on Sunday is the only time we get to talk.",
        -1,
        "Dismissed the show",
      ),
    ],
  }),

  (s) => ({
    line:
      s.memory[0] === "Heard Captain Comet"
        ? "Someone on the ramp heard you laughing in my headphones. By lunch the story was we’re secretly married. Did you at least tell them it was the door scene?"
        : "Ramp rumor says we got married last week. Apparently you brought me a coffee and I smiled with my teeth. That’s legally binding in the employee break room.",
    choices: [
      choice(
        "Want me to clear it up?",
        "Please. Last time I tried to kill a rumor I used my gate voice and accidentally told 146 people I was single.",
        2,
        "Offered to stop the rumor",
      ),
      choice(
        "Can we keep the rice cooker?",
        "Only if you take my half of the thank-you notes. Somebody’s already put us down for a twelve-piece set of traffic cones.",
        1,
        "Kept the rice cooker",
      ),
      choice(
        "I’ll post a wedding poll in crew chat.",
        "Can you leave my name out of it? I already spend eight hours a day answering questions from strangers.",
        -1,
        "Fed the rumor",
      ),
    ],
  }),

  (s) => ({
    line:
      s.partner === "Alex"
        ? "Alex is on pushback. I see you two are back together. Before I make an idiot of myself, is that public knowledge or do I give the ramp my famous blank stare?"
        : "Your ex Alex is on pushback. They waved through the glass and you tried to scan your own hand. Want me to take the podium for a minute?",
    choices: [
      choice(
        "Keep it between us for now.",
        s.memory[1] === "Offered to stop the rumor"
          ? "You had my back with the wedding thing. I’ve got yours. Go get some air."
          : "Got it. Anyone asks, the most interesting thing I saw today was a man trying to gate-check a bowl of soup.",
        2,
        "Asked for privacy",
      ),
      choice(
        "I’ll talk to Alex after shift.",
        "Good call. My last serious talk was through three panes of glass. I thought we’d made up. She was asking me to move my car.",
        1,
        "Chose a direct talk",
      ),
      choice(
        "Find out what Alex tells the crew.",
        "No. I’ve got a badge and a little scarf. Which part of that says private detective?",
        -1,
        "Asked Mina to snoop",
      ),
    ],
  }),

  (s) => ({
    line: "Mandatory overtime. Our union contract says they ask for volunteers first, then assign by reverse seniority. I never heard a call. And a guy in 2A wants me to move the sunset to his side of the plane.",
    choices: [
      choice(
        "I’ll cover the gate. Call our steward.",
        "Thanks. I wrote down the time they assigned me. My hands are shaking a little. I hate how hard it is to ask a perfectly ordinary question.",
        2,
        "Covered the gate",
      ),
      choice(
        "Let’s check the call log together.",
        "There it is. They called the old extension. That phone’s in a box labeled CHRISTMAS in the supply closet.",
        1,
        "Found the old extension",
      ),
      choice(
        "Just smile and work the extra hours.",
        s.status === "dating"
          ? "I get paid to hear that at work. Hearing it from the person I’m dating stings."
          : "I’ve been smiling since four. My left cheek has started doing it independently.",
        -1,
        "Told Mina to smile",
      ),
    ],
  }),

  (s) => ({
    line:
      s.memory[3] === "Covered the gate"
        ? "Our steward got the call list fixed. I owe you a breakfast. How do you feel about eating it in Seattle? Two non-revs ahead of us, two seats open, and a very good bakery right here at LAX."
        : "Our Seattle non-rev weekend has hit a snag. Two seats open, two people ahead of us on standby. I’ve got a whole itinerary in my pocket and I’m embarrassed by how badly I wanted this.",
    choices: [
      choice(
        "Read me stop one. We’ll do it here.",
        s.status === "dating"
          ? "Tiny bakery, napkin portraits, work up the nerve to hold your hand. Oh. That last bit was a private stage direction."
          : "Tiny bakery, window seat, draw each other on napkins. Fair warning, I can only draw the big sparkly eyes. You’re getting two of those and a hat.",
        2,
        "Made a napkin portrait",
      ),
      choice(
        "One seat clears, you take it.",
        "You sure? My sister’s up there. I could surprise her at work. She’d scream. She works in a library.",
        1,
        "Offered the last seat",
      ),
      choice(
        "Flash your badge. Get us moved up.",
        "And become the passenger who told me his dentist knows the pilot? I’d have to go live in the woods.",
        -1,
        "Tried to jump standby",
      ),
    ],
  }),

  (s) => ({
    line:
      s.memory[4] === "Made a napkin portrait"
        ? "I found that napkin in my visor. Look at those eyes. Anyway, this is where I sit for ten minutes after work until I can hear my own voice again. Want to stay?"
        : "Welcome to my luxury lounge in employee parking. The seat reclines, the dashboard rattles, and for ten minutes nobody can ask me to make their connection. Mind sitting with me?",
    choices: [
      choice(
        "Stay quiet and split a tangerine.",
        s.status === "ex"
          ? "You still peel it in one piece. I missed this. I think we can keep this part."
          : "You know what’s nice? I didn’t have to tell you I was tired. Here, you get the half with fewer strings.",
        2,
        "Shared a tangerine",
      ),
      choice(
        "Give the dashboard a speaking role.",
        "‘Captain, our engines are failing!’ Oh, that’s good. Do it again. My sister’s going to lose it.",
        1,
        "Voiced the dashboard",
      ),
      choice(
        "Can we run through tomorrow’s loads?",
        "Sure. Just give me nine minutes and fifty-eight seconds.",
        -1,
        "Brought up work",
      ),
    ],
  }),

  (s) => ({
    line:
      s.status === "dating"
        ? "So you got the SFO transfer offer. I keep opening the flight schedule like it can tell me if we’ll be okay. I want to know what you want, even if it scares me."
        : s.status === "ex"
          ? "I heard about your SFO offer. I had a whole speech ready about fresh starts. Then I remembered how much I hated it when people gave me one after we split."
          : "That SFO offer came through? I was going to make a fog joke. Truth is, I’m getting pretty attached to having you here at LAX.",
    choices: [
      choice(
        "I’m scared too. Can we talk it through?",
        s.memory[5] === "Shared a tangerine"
          ? "Yeah. I’ve got two tangerines in my bag today. We can take as long as we need."
          : "Of course. Start with the part you’d be excited to tell me if you knew I’d be okay.",
        2,
        "Talked through the offer",
      ),
      choice(
        "Can I still call on Sundays?",
        s.memory[5] === "Voiced the dashboard"
          ? "You’re under contract for six more episodes. The dashboard gets a love interest next week."
          : "After we record, yeah. My sister’s been dying to meet the person I keep accidentally writing into the show.",
        1,
        "Planned Sunday calls",
      ),
      choice(
        "Tell me which box to check.",
        "I want you here. I also want you to be able to look me in the eye the next time you have a terrible day here. You pick.",
        0,
        "Asked Mina to decide",
      ),
    ],
  }),
];
