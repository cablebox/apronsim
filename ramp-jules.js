const option = (label, reply, bond, memory) => ({ label, reply, bond, memory });

export default [
  (s) => ({
    line: `I bid 14:00 starts at ${s.station}. My seniority beat out a guy who quit in March. Anyway, I get a whole booth at the diner after shift. Would you… uh… do you eat food?`,
    choices: [
      option(
        "Yes. Especially in booths with you.",
        "Cool. Cool cool cool. I’m gonna go count the cones again. I got to four and then you said “with you.”",
        2,
        "Shared a diner booth",
      ),
      option(
        "Bring the crew. I’ll buy a round of fries.",
        "Family style! Perfect. I know how to talk to a table of six. There’s usually a ketchup emergency I can help with.",
        1,
        "Bought crew fries",
      ),
      option(
        "I bid nights to avoid morning people.",
        "Oh, I hate morning people too. It’s just me and a trucker named Dot quietly watching the butter melt.",
        0,
        "Bid opposite shifts",
      ),
    ],
  }),
  (s) => ({
    line: `The ramp group chat thinks we’re secretly married. Evidence? ${s.memory[0] === "Shared a diner booth" ? "Dot saw us splitting a waffle." : "I picked a piece of lint off your vest."} My mom’s in that chat. She works bags. She just sent a single thumbs-up.`,
    choices: [
      option(
        "Before I answer them, how are you feeling?",
        "A little exposed. I like having something that’s just ours, even if it’s only a running joke about the smell in Tug Six.",
        2,
        "Kept things private",
      ),
      option(
        "Tell her we registered at the uniform store.",
        "She says she’s getting us matching rain pants. Oh wow. She already knew your inseam.",
        1,
        "Registered for rain pants",
      ),
      option(
        "Post a screenshot in the station chat.",
        "Great. Now the station manager’s asking if I need to update my emergency contact. Can you take that down?",
        -1,
        "Spread the rumor",
      ),
    ],
  }),
  (s) => ({
    line: `Alex is on pushback today. They asked if you still take two sugars. ${s.partner === "Alex" ? "Glad you two got back together, by the way. I mean it." : "Look, I know you two have history."} I said “Ask the person who owns the mouth.” Why am I like this?`,
    choices: [
      option(
        "Thanks for letting me speak for my mouth.",
        "You’re welcome. For the record, I practiced “You should ask them” the whole walk over. Then my tongue did improv.",
        2,
        "Backed Jules up",
      ),
      option(
        "Let’s go get coffee with Alex after push.",
        "Okay. I’d like a second shot at being normal. That was a coffee joke. You can tell because I’m pointing at the machine.",
        1,
        "Got coffee with Alex",
      ),
      option(
        "Find out what else Alex wants to know.",
        "I run cones. I’m taking a break from running messages between people who have each other’s numbers.",
        -1,
        "Asked Jules to pry",
      ),
    ],
  }),
  (s) => ({
    line: "Mandatory OT. The lead says I’m up again, but our union contract says we rotate in reverse seniority after they ask for volunteers. I got held yesterday. Could you stand next to me while I ask to see the list?",
    choices: [
      option(
        "Right here. You talk. I’ll get the steward.",
        "They skipped a whole page! My hands are still shaking, but I get to pick Mom up after her shift. She hates taking the bus alone.",
        2,
        "Checked the OT list",
      ),
      option(
        "I’ll volunteer tonight. Check with the union tomorrow.",
        "Thank you. I’ll leave dinner in the fridge with your name on it. In permanent marker. On the container this time.",
        1,
        "Covered Jules’s overtime",
      ),
      option(
        "Just work it. You’re still junior.",
        "I know where I am on the seniority list. I’m asking where I am on the other list. I’ll find the steward myself.",
        -1,
        "Dismissed the OT issue",
      ),
    ],
  }),
  (s) => ({
    line: `Non-rev weekend! One open seat to Seattle. Two of us on standby. A guy in first just asked the gate agent to keep it empty for his emotional support cello. ${s.status === "dating" ? "Happy romantic getaway, babe." : "I think the cello outranks me."}`,
    choices: [
      option(
        "Skip Seattle. Let’s be tourists here together.",
        `I’ve always wanted to ride the ${s.station === "SFO" ? "cable car" : "Ferris wheel at Santa Monica"}. I’ve lived here five years. Somehow I needed somebody to miss a flight with first.`,
        2,
        "Played tourists together",
      ),
      option(
        "If you clear, go. Send me a postcard.",
        "I’ll buy one either way. Best case, Space Needle. Worst case, a remarkably flattering aerial view of this terminal.",
        1,
        "Asked for a postcard",
      ),
      option(
        "I’ll take the seat if they call me.",
        "Fair. I’ve got a backup plan involving a soft pretzel and a very intense review of the cello’s baggage allowance.",
        0,
        "Split up on standby",
      ),
    ],
  }),
  (s) => ({
    line: `I found my car! Only took three laps of employee parking. ${s.memory[4] === "Asked for a postcard" ? "Your postcard’s on the dash." : "The tiny cone on the antenna helps."} ${s.status === "ex" ? "I miss sitting here with you after work. Is that okay to say?" : "Sometimes I sit here for an hour. My apartment gets awfully quiet."}`,
    choices: [
      option(
        "Want company? We can just sit.",
        "Yeah. Here, the seat goes way back. If we time it right, we can see the belly of the last Honolulu flight through the sunroof.",
        2,
        "Watched planes through the sunroof",
      ),
      option(
        "Want to call me on the quiet nights?",
        "I’d like that. Sometimes I just want someone to tell me if the onion’s supposed to look like that.",
        1,
        "Offered evening calls",
      ),
      option(
        "I need some time alone tonight.",
        "Got it. Text when you get home safe? I’ll be here a bit. I’ve got a good view of departures.",
        0,
        "Took some space",
      ),
    ],
  }),
  (s) => ({
    line: `Heard about the SFO offer. ${s.status === "dating" ? "I want you close. I also want you to take the job if you want it. Both things are making me sweat." : s.status === "ex" ? "I used to think we’d bid a transfer together. Funny what sticks." : "I’m trying to be very casual about how much I’d miss you."} Can I ask one thing before you decide?`,
    choices: [
      option(
        "Of course. What’s on your mind?",
        s.memory[5] === "Watched planes through the sunroof"
          ? "One more Honolulu flight through the sunroof tonight? I washed the glass. You’ll finally see which of those stars was bird poop."
          : "Can we have breakfast tomorrow? I’ve got some big plans of my own, and you’re the first person I want to tell.",
        2,
        "Made time for Jules",
      ),
      option(
        "If it’s about staying in touch, yes.",
        s.memory[1] === "Registered for rain pants"
          ? "Good. Mom needs a shipping address for the rain pants. I have tried so hard to explain the joke."
          : "Good. You’re the only person I know who can identify a tug by the sound it makes when it shouldn’t be making a sound.",
        1,
        "Promised to stay in touch",
      ),
      option(
        "Can we talk after I decide?",
        "Yeah. I’ll be by the cone rack. There are twelve, in case I look busy counting them.",
        0,
        "Saved the talk for later",
      ),
    ],
  }),
];
