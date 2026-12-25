# ApronSim leaderboard proposal

[Try the airport and gate picker](https://cablebox.github.io/apronsim/gates/). This is a directory preview. It sends no selections to a score service. The proposed ranked mode below has not shipped.

## What players see

1. Choose a challenge, then search by city, airport name, IATA or ICAO code. Select a listed gate. Show **DEN · B12** on the scorecard and board. No name, account, location permission or affiliation claim. The airport is a team label and does not change the simulated stand geometry.
2. Remember the last choice on the device. Lock the pair when a ranked run starts. Many players can represent the same gate. For each challenge, show one row per gate with its best verified run, plus the player's own result and previous local best. Group ties at the same rank. Offer worldwide and within-airport views.
3. After sign-off, display safety checks, final alignment, elapsed operating time and the reason for any disqualification. Upload only on explicit submission. Practice stays available offline without a gate selection.

## What the data supports

| Source | Coverage |
| --- | ---: |
| [Large scheduled IATA airports](airports/major.csv) | 1,147 |
| [Other scheduled IATA airports](airports/additional.csv) | 2,862 |
| [Distinct airport and gate pairs](gates/gates.json) | 18,716 |
| Airports with mapped gates | 885, including 607 large airports |
| Gate labels near a mapped jet bridge | 9,516 |

[OurAirports](airports/README.md) supplies the airport size and service filters. [Gate methodology](gates/README.md) covers the geographic match and exclusions. The public maps leave 540 major airports without matched gate labels. Even mapped terminals can have gaps. A nearby bridge is a clue, not confirmation of its gate assignment. Some labels serve buses or walking routes.

For ranked play, exclude the 251 repeated labels until verified against terminal maps. Key records by stable airport ID, terminal where needed and literal gate label, preserving leading zeros. Version the directory and retain historical aliases. For missing gates, offer a correction form with an airport operator map link for review. Never publish free text directly. Start verification with the busiest missing airports and keep a source URL, review date and status per correction. Refresh monthly, review large deletions and renamed terminals, and run the directory checks before release.

Airport metadata is public domain. Gate data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep attribution and the downloadable database visible on picker and ranking screens. Keep scores separate from map data.

## Ranking and safety

- Start with a weekly full docking and withdrawal challenge. Use the same aircraft, load, bridge, initial pose, weather, hazards, fault seed and simulator version for everyone in a challenge. Keep fault exercises on a separate board. Allow gamepad, touch and keyboard.
- Require a clean pre-check, safe approach, stopped auto-level engagement with the nearest bumper edge 2–3 inches clear, successful service, safe withdrawal and sign-off. Aircraft contact, collisions, skipped required checks and unresolved faults make a run ineligible. Preserve correct E-stop use. Report safe aborts separately without a speed penalty.
- Sort eligible runs by fewest coaching interventions, then smallest worst normalized alignment error at auto-level, then active time rounded to tenths. Divide absolute lateral, height and angular errors by their simulator tolerances and take the maximum. Treat the entire allowed gap band equally. Exclude scripted waiting, crew handoffs and mandated holds from the clock. Do not reward getting closer to the aircraft.
- For a stuck-stick challenge that ends at E-stop, rank successful containment separately by clearance preserved after the jam. Only compare identical fault onset conditions.

## Delivery plan

1. Validate labels and score breakdown locally. Extract a shared deterministic 100 Hz step from the frame loop using a time accumulator. Seed the existing drill generator. Record quantized axes, creep, camera checks, discrete actions and elapsed ticks. Verify identical outcomes across mobile and desktop frame rates with replay fixtures.
2. Keep [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) as the static client. Add a separate HTTPS API and database. POST /runs validates the directory pair and issues a single-use expiring run ID with version and challenge seed. POST /runs/{id}/finish accepts a bounded input log. Replay it server-side through the same physics, hazard, wind and training code. Reject duplicate, expired, invalid or impossible runs. Recompute metrics and timing on the server. Replay validates feasibility but cannot prove a human drove.
3. Store verified results by challenge, airport ID and gate ID. Update a gate's best atomically. GET /boards/{challenge} returns paged ranks with an optional airport filter. Keep credentials server-side, rate-limit writes, expire input logs after review and avoid persistent player tracking. Test repeated submissions, ties, directory changes and offline recovery before opening rankings publicly.
