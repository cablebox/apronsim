# ApronSim weekly leaderboard

[Choose a gate and compete](https://cablebox.github.io/apronsim/gates/). Each weekly challenge runs from Monday 00:00 UTC until the next Monday. Start in the directory or select **Drills → Weekly leaderboard**. Choose Full procedure or Fault exercise, search by airport code, city or name, and select a boarding gate. For airport standings select **Only** followed by your airport code. Select the same button again for worldwide standings.

Your team is an airport and gate, such as **DEN · B12**. Anyone can represent a gate. It does not imply affiliation. The simulator stand remains B12. The best verified result per gate counts. Equal scores share a rank.

## How to finish

1. Request approval and inspect the wheel path. Stop the nearest bumper edge 2–3 inches from the aircraft. Get all axes stationary and within tolerance before engaging auto-level.
2. Deploy the canopy, handle any faults, oversee service and secure the entrance. Check the withdrawal route and stop 6.6–9.8 feet clear. Wait for pushback, command HOME, sign off and record the inspection.
3. Select **Submit to leaderboard** in the review. The server checks the replay before accepting a score. If submission fails, retry from Review before leaving. Reloading, changing graphics settings that restart the game, or leaving the run loses unsubmitted progress. Practice is available without submitting anything.

Each challenge uses a fixed aircraft, nominal load, bridge and clear daytime stand. A four-week rotation covers the 737 MAX 8, E175, 787 and A350. Fault exercise has its own board for the folded canopy and tracking failure. Random equipment, jam and wind drills remain in practice.

## How ranking works

1. Fewer coached decisions wins. Mistakes that require coaching must still be corrected. Contact, a failed run or missing sign-off cannot qualify.
2. Higher alignment wins next. At auto-level engagement, divide the absolute lateral, height and angle errors by their respective tolerances of 6.30 in, 2.17 in and 3°. Subtract the largest ratio from one and express as a percentage rounded to tenths. No bonus for getting closer to the aircraft inside the gap band.
3. Shorter active time breaks remaining ties. Time includes hesitation and E-stop time during authorized travel. It excludes the drive warning, scripted handoffs, modal dialogs and automatic HOME travel.

## Verification and storage

The browser remembers team selection and device bests locally. Starting a run reserves a single-use token for one gate, challenge version and mode. The run must finish within 15 simulated minutes and 14,500 input records. Submit within one hour of reservation and before weekly rollover. The HTTP body limit is 600,000 bytes.

Submission sends quantized motion inputs, creep state, camera selections, E-stop and procedure decisions. The server reruns the same 100 Hz physics and training logic. This verifies feasibility, not whether a human drove. The database stores gate results, expiring attempts and short-lived rate limits. Input logs are processed in memory. No name, registration, geolocation or controller identifier is required.

The static game uses GitHub Pages and the shared [worker](worker.js) uses Cloudflare D1 via the existing ApronSim Site. GET /api/board lists 25 gates per page with optional airport and mode filters. POST /api/start reserves an attempt. POST /api/finish verifies a replay and atomically updates the best result and consumes the token. API routes use the existing ApronSim Site origin in [api.js](api.js).

Run `npm test` with Node 24 to test the simulator, fixed-step replays and SQLite ranking logic. Run `npm run build` for Pages and `npm run build:api` for the Worker module and initial D1 migration in dist-api. Keep deployed game and server versions in sync and increment the challenge version when changing scoring or physics.

## Coverage and sources

| Directory | Count |
| --- | ---: |
| [Major scheduled airports](airports/major.csv) | 1,147 |
| [Additional airports](airports/additional.csv) | 2,895 |
| [Combined airport and boarding gate pairs](https://cablebox.github.io/apronsim/gates/gates.json) | 20,672 |
| Airports with gate listings | 931 |
| Eligible ranked pairs | 20,349 |
| Airports with at least one eligible gate | 927 |

[Airport records](airports/README.md) combine OurAirports with published service checks. [Mapped gates](gates/README.md) are supplemented by [airport operator publications](supplements/README.md). The directory excludes 323 repeated labels from competition pending terminal verification. Coverage is incomplete. Some labels represent bus gates. A mapped bridge nearby does not verify the gate assignment.

Airport metadata comes from [OurAirports](https://ourairports.com/data/). Gate data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Scores are stored separately.
