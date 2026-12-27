# ApronSim

[Open ApronSim](https://cablebox.github.io/apronsim/) in Google Chrome or a mobile browser. The standalone ApronSim.html download can also be opened directly in desktop Chrome. The simulator uses a first-person operator station, a bumper sightline and a live under-cab camera.

## Love on Standby

[Play the ramp dating sim](https://cablebox.github.io/apronsim/#ramp) or select **Ramp dating sim** under the gate number. Bid a line at LAX and spend each of seven shifts with Mina from customer service, Jules from the ramp or Alex, your ex on the pushback crew. Relationships and memories follow you between shifts, even when you switch crews.

1. Choose a crewmate and respond, then **Take the bridge controls**. Use your selected aircraft and bridge. Complete pre-check, dock with a 2–3 inch gap, engage auto-level, deploy the canopy and confirm the seal.
2. Answer **Gate call** during service. You’re now the customer service rep at the podium. Your decision affects your crewmate's trust. The bridge stays secured until you acknowledge the outcome.
3. Select **Undock**, confirm the withdrawal checks, reverse to 6.6–9.8 ft and stop. Select **Stand clear**, then **Clock out** to continue the conversation. Reset retries the drive. Reloading restores the conversation and gate decisions but restarts any unfinished drive.

The intoxication scenes follow [14 CFR § 121.575(c)](https://www.law.cornell.edu/cfr/text/14/121.575). The airline must prevent boarding when a person appears intoxicated. The station's escalation procedures, including the response to the ICE manifest request, are fictional. The standalone Passenger drama episodes still offer a relief operator.

Build at least two hearts with someone to unlock an invitation after a positive or neutral conversation. You can keep things friendly, date one person at a time, break up or reconnect. Your final station decision leads to a one-month epilogue. The airline, bid rules and union contract are fictional.

Choices save automatically in this browser on this site, including mid-conversation. Open **Shift log** for a recap. **Start over** asks before erasing the season. If storage is blocked, progress lasts for the current page session only.

### Breakdown episodes

[Start the night shift](https://cablebox.github.io/apronsim/#standby) or open **Drills → Love on Standby**. Pick a cable tray collapse, a blown drive fuse or a loose access panel. **Surprise me** picks one. **The worst shift ever** puts all three on the same approach.

Meet Mina or Jules, complete Pre-check, then move the bridge. Watch Wheel cam on your first forward move. Jules has a cone to collect and a very unfortunate open mic. Coast to a full stop and choose **Reply** to flirt back or keep it professional, or keep driving to ignore him. On a fault, the simulator cuts the drive. Check Wheel cam for debris and choose **Call crew**. Divert the flight to end the shift early, or request a qualified crew. After the simulated handback, press **Resume** and continue docking. Complete service and withdrawal, then select **Clock out**. Your dialogue choices affect how the night ends.

This fictional comedy uses compressed repair times and invented interlocks. It stays separate from training and weekly rankings. Choose a normal drill to leave the story. The cast artwork was generated for this game.

### Passenger drama

[Play Passenger drama](https://cablebox.github.io/apronsim/#passengers) or choose it in Love on Standby. Six shifts pair you with Mina at the gate or Jules on the ramp. How you handle a passenger sets up an invitation. Flirt back or keep things friendly and see what the passenger demands when they return.

Drive the bridge yourself, choose **Gate call** during service, then undock and **Clock out** once parked. For a quick story, let the relief operator drive.

The California station's airline employees work under a fictional collective bargaining agreement. Each management request comes with a contract clause. You can challenge the request directly or involve Sam, the shop steward. These disputes are satire and make no legal determinations. For context, see [California Wage Order 9](https://www.dir.ca.gov/IWC/WageOrders2022/IWCArticle09.pdf), especially §§ 1(E), 11 and 12.

## Playing with a controller

Connect a USB or Bluetooth controller that the browser recognizes with the [standard gamepad mapping](https://www.w3.org/TR/gamepad/#remapping). Focus the simulator, press a button and release all controls. The first controller stays active until disconnected.

| Control | Action |
| --- | --- |
| Left stick | Travel and steer together |
| Right stick / click | Look around / recenter |
| RT / LT | Raise / lower proportionally |
| LB / RB | Rotate cab left / right |
| A / Cross | Next action, confirm, or resume from E-stop with motion controls centered |
| B / Circle | Latch E-stop, including during a jam |
| X / Square | Toggle creep |
| Y / Triangle | Cycle cameras |
| Back / Share | Call ramp in Wheel cam |
| Start / Options | Open guide or close dialog |
| D-pad up / down | Move focus between dialog controls |

A disconnect during motion triggers E-stop. Recenter after a reset, focus change or dialog. A jam still requires a reset. Use touch or mouse for setup menus. Run `npm test` for mapping tests and `npm run build` followed by `CHROME=/path/to/chrome node gamepad.browser.test.js` for simulated gamepad input in Chromium.

## Weekly leaderboard

Open **Drills → Weekly leaderboard** or [choose a gate here](https://cablebox.github.io/apronsim/gates/). Select Full procedure or Fault exercise and start a ranked run. Complete the return HOME and sign off. Press **Submit to leaderboard** to send your replay for verification. The best run for each airport and boarding gate appears on the board. Practice stays separate.

[Rules, verification and data sources](leaderboard/README.md). The gate directory is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Playing on a phone

Rotate to landscape for a wider cab view. Drag the window to look around and pinch to zoom. Use the joystick to drive and steer together, or hold individual direction buttons. Tap Creep for precision speed. You can tap E-stop with your other thumb while driving. The three-dot menu holds the operator guide, specifications and full-screen mode on supported browsers.

### iPhone Duo

Use the same simulator link on either display and in split windows. Switching displays releases held controls. Safari 27.1 optionally exposes the fold through the Device Posture and Viewport Segments feature flags. With both enabled, laptop mode puts the operator view above the console and book mode separates the instruments from the drive controls. See [WebKit’s Safari 27.1 notes](https://webkit.org/blog/18486/webkit-features-for-safari-27-1/). Run `node duo.test.js` after building to check the ten published viewport endpoints and simulated fold positions in Playwright WebKit.

## Graphics

Open the gear on desktop or **… → Graphics settings** on a phone. Auto uses up to 3× on touchscreens. Native follows the device pixel ratio. The pixel readout includes the render budget for both cameras. Apply changes to resolution, rain streaks and light halos during a run. Changing shadow quality or multisample antialiasing (MSAA) reloads the page and resets the run. Select Defaults and apply to restore automatic settings. Settings are saved in this browser. If a setting prevents startup, use the low graphics link on the loading screen, then restore Defaults.

## Training

Open **Drills**, select **Full procedure** or **Fault exercise**, then pick a stand. Quick practice remains the default. Request receiving approval, inspect the path in Wheel cam and confirm from that view. Stop and call ramp if blocked. Stop with a 2–3 inch gap at the closest bumper point. Any bumper contact fails immediately. This local no-contact procedure applies to every mode. The flexible canopy seals separately.

Inspect the seal, coordinate crew opening, choose safety shoe placement and check the threshold. The fault exercise adds a folded canopy and loss of tracking. Stop the transfer and report the problem. Follow the handback, stow the shoe, request closure and recheck the route after canopy retraction. Once 6.6–9.8 ft clear stop every axis. Wait for departure, command HOME and sign off. Review shows the decisions that needed coaching.

The scenario combines selected local procedures from the [operating review](operations-audit.md). The entry uses a generic galley and switches between closed and open door states. Maintenance, aircraft departure and parking are scripted. The release sequence, auto-level lag, guide markings, sound cues and alarm timing are illustrative.

Enable the speaker in the header for procedural Web Audio. Travel speed, hydraulic movement, canopy position, rain and warning states drive separate sounds. The simulator starts muted. Opening a dialog or hiding the page fades the output.

## Conditions

Open Weather (the sky icon on phones) to switch between day, dusk and night or clear, rain and fog during an approach. Both cameras follow the selected conditions. Paint, glazing and wet concrete use approximate reflections. Distant vehicles are scenery. The wheel camera covers the active obstacle and the rotating carriage.

Changing the wind drill setting starts a new run. Two seconds into enabled travel, an advisory suspends motion for eight seconds. Release all motion controls and acknowledge clearance with the yellow button or Enter. Separate obstructions and emergency stops still need attention. The timings are illustrative. Weather does not alter braking or steering.

## Operator station

The Jetway A2 uses a schematic and steering dial. On wide desktop screens the AT2 stacks numerical readouts above a live camera. On full-size desktops, click the rotary selector to start pre-check, engage auto-level once aligned or begin withdrawal after service. The canopy switch becomes active after auto-level. The yellow action button and Enter provide the same sequence on smaller screens. The legacy and nose-loader presets use a tile display. Portrait phone mode keeps the joystick, motion buttons and camera in view and hides the instrument screen.

The under-cab monitor renders the same simulated apron as the forward view. Click it to expand or return. Its aim prioritizes the wheels and nearby obstructions. The bumper view and exact alignment readouts are simulator aids. See the [console evidence and differences](CONSOLES.md).

## Local development

Install Node 22.12+ and run `npm ci`, then `npm run dev`. Open the localhost URL with graphics acceleration enabled. WebGPU requires a secure context. Use localhost or HTTPS for hosted builds. The operator guide (?) shows the active backend. Three.js uses WebGL 2 when Chrome cannot supply a WebGPU adapter. On software WebGPU, a second canvas presents completed frames to work around missing compositor output. Software rendering may be slow. Build static files with `npm run build`. This also creates a standalone `scratch/ApronSim.html` with scripts, fonts and styles embedded.

## GitHub Pages

Run `npm ci`, `npm test` and `npm run build` on Node 22.12+ or Node 24. Publish the contents of `dist/` at the root of the `gh-pages` branch, including `.nojekyll`. In Settings → Pages select **Deploy from a branch**, **gh-pages**, **/ (root)**. The simulator, [gallery](public/media.html) and reference pages use relative links so they can run at a project path such as `/apronsim/`. Keep source and tests on `main`.

## First run in quick practice

1. Choose the aircraft and bridge. Open **Aircraft data** to compare turning radii, choose a forward door height or open the manufacturer manual. See the [aircraft audit](AIRCRAFT.md) for the measured changes and limitations. Check **Wheel cam** and clear obstructions as described below. Select **Pre-check**, review the simulated clearance and confirm. The two Jetway presets have a short startup warning.
2. Hold the labelled buttons, or drag the stick up/down for travel and sideways to steer. It springs back on release while the wheels hold their steering angle. Tap Creep to toggle precision speed. On a keyboard, hold W/S for travel, A/D for wheel steering, R/F for lift, Q/E for cab rotation. Hold Shift to creep. Space latches or releases the emergency stop. Use 1/2/3 for Operator, Bumper and Wheel cam. Drag to look around the cab and scroll to zoom.
3. Try 15–18° of right steering (1–4° on Nose Loader) before driving. Watch the wheel angle change as the tunnel swings. Positive lateral error means the bumper is too far right. Expect a short dead zone on reversals and a kick when the drive catches. Releasing the control preserves any remaining slack. The simulated full-command reversal times are 90 ms (A2), 180 ms (AT2), 320 ms (Legacy Hydraulic) and 140 ms (Nose Loader). These are illustrative wear settings. Use Creep to soften engagement.
4. Set height and angle by 3.28 ft out. Aim for zero angle error relative to the local fuselage taper. Height is relative to the target floor, 3.94 in below the estimated L1 sill. Stop the nearest bumper edge 2–3 inches short. Release early and let all motion settle. If closer without touching, reverse gently. Use the yellow button or Enter for each action. Engage auto-level, deploy the canopy and inspect the seal. The simulated aircraft moves up or down by 1.97 in as the bridge follows.
5. Select **Undock**, confirm the simulated door and shoe checks, wait for retraction, then reverse 6.6–9.8 ft and stop. Select **Stand clear** to finish. Reset repeats the same pairing.

In **Drills → Stuck joystick**, hold any direction for half a second after drive enable. Both travel and steering stay at their current deflection when you release. Hit E-stop or Space, then Reset. Each Random run has a 2% chance of arming a jam, independent of other hazards. Half of these wait for an active input on final approach. The rest trigger after 0.5–8 seconds of cumulative joystick input. This frequency is a simulation choice. The operator displays use feet, inches and feet per second. Engineering data and physics use SI internally.

## Realism review

[Published findings and changes](https://cablebox.github.io/apronsim/audit.html) · [Operating procedures](operations-audit.md) · [Visuals](visual-audit.md) · [Equipment](equipment-audit.md)

## Ramp drills

Use **Drills** (shuffle icon) for a clear stand, a parked tug in the blind spot, a full-size pushback tractor, an unattended baggage cart, a stray cone or a moving cart entering the wheel path. Random is the default. Each reset draws again from two clear outcomes and one of each obstruction.

Check the **Wheel cam** before moving. If the path is blocked, stop all motion and use **Call ramp** in that view. Wait for the crew to clear the equipment and verify the route again. Release the motion controls before resuming. In the incursion drill, respond to the ramp alert during the approach. The simulated wheel carriage has a rotating rectangular footprint. A conservative equipment box also checks clearance under the circular cab base, including during removal. Contact with the active obstacle ends the run. Background vehicles and other decorative props are outside this collision model.

See the [training guide](TRAINING.md) for public assessments, operator competencies, demonstrations and supervised training options. This is an illustrative simulation, never a substitute for airport-specific instruction.

## What matches the published material

I could verify manufacturer specification sheets, safety information and airport operating documents. I could not verify complete OEM operator manuals. Oshkosh offers [equipment training](https://oshkoshaerotech.com/customer-care/training). The simulation combines selected elements from several airports. No airport or manufacturer has validated the resulting procedure.

| Published Jetway parameter | [Corrugated A2-72/111, p. 2](https://oshkoshaerotech.com/hubfs/images/Corrugated_Sell-Sheet_2025.2-1.pdf) | [Glass AT2 66/105, p. 2](https://oshkoshaerotech.com/hubfs/images/Jetway%20SteelGlass_Truss_Sell-Sheet_2025.pdf) |
|---|---:|---:|
| Maximum travel | 60 ft/min | 27 m/min |
| Lift | 1.10 m/min | 1.09 m/min |
| Cab rotation | 145°/min | 145°/min |
| Cab arc relative to tunnel, CCW / CW | 92.5° / 32.5° | 32.5° / 92.5° |
| Operational limits used for rotunda-to-cab travel | 19.81–29.26 m | 17.466–27.504 m |

The code uses the sheets’ metric figures where available and converts to seconds. The AT2 sheet also quotes 90 ft/min, rounded to 27 m/min. Operational travel is distinct from the nominal model length. The custom gate envelope further constrains reachable positions.

- [Oshkosh safety features](https://oshkoshaerotech.com/customer-care/safety/gate-equipment) informed the stop, motion warning and optional wait-to-drive behavior. The 1.2 s delay at simulated clearance is an estimate. The game substitutes held buttons for the enable switch.
- [Melbourne practical assessment v6.0](https://www.melbourneairport.com.au/_assets/be08d7b0-97a1-02f9-2be6-a0c139c3c337/afba702c-b491-4d3d-ac67-afe7916d1074/Aerobridge%20Driver%20Authority%20Practical%20Assesment%20APAM-1830-TE-CHK-0002%206.0.pdf), pp. 2–3, informs the clearance, parallel height/angle check at 1 m, auto-level, canopy and initial 2–3 m withdrawal. The 1 m protective stop is a game aid. Door, shoe and personnel checks are summarized. The exercise ends before pushback and return HOME.
- [Perth AOS004](https://www.perthairport.com.au/-/media/Files/CORPORATE/Work-with-us/Airport-Operating-Standards/AOS004-Aircraft-Turnaround.pdf), p. 9, calls for chocks, engine shutdown, beacons off, crew and receiving staff clearance and light contact.
- [Manchester ASI 026](https://assets.live.dxp.maginfrastructure.com/f/73114/x/802372ec9b/egcc-i-aops-026-asi-026-airbridge-operations.pdf), §7, requires full canopy deployment around the doorway.
- [ADELTE](https://www.adelte.com/airports/passenger-boarding-bridges/) describes hydraulic and electromechanical elevation and steel and glazed telescoping tunnels. [TK Elevator](https://www.tkelevator.com/global-en/products/airport-solutions/) describes flexible apron drives and confined nose loaders. Legacy Hydraulic and Nose Loader are generic scenarios. Their response, backlash and movement envelopes are original estimates.

## Limits and validation

Aircraft shapes are approximate. The L1 sill presets come from manufacturer data and selected midpoints. Contact samples the bumper across a curved fuselage. There is no full-airframe, person or equipment collision model. Steering rate, inertia, approach slowdown, seal and loading animation, the 3.94 in floor target, 2.17 in height tolerance, 6.30 in lateral tolerance and 3° angle are simulator assumptions. Physical wind loads, actual control panels, sensor failures, full interlocks and local procedures are outside this exercise. Do not use this game for operator qualification or real equipment operation.

Run `npm test` for 52 docking, service and withdrawal scenarios plus five safety and limit checks and nine model geometry and profile checks. Additional tests exercise the five obstruction drills, ramp clearance, analog steering and four recorded control sequences. Run `CHROME=/path/to/chrome node mobile.test.js` after the offline build for a touch emulation test. For automated rendering checks, start the dev server on port 3000 and run `CHROME=/path/to/chrome node check.js` on Linux. The browser flags are specific to the headless software graphics test.
