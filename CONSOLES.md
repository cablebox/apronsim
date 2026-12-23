# Passenger boarding bridge console references

Oshkosh publishes two useful photographs of different Jetway control desks. Neither photograph identifies a particular A2 or AT2 model or specifies camera calibration. The visible details below apply to the photographed installations. Assigning an example to a simulator preset is a design choice.

## Desk with a separate monitor on the left

[Oshkosh AeroTech, Jetway gate equipment overview, p. 2](https://oshkoshaerotech.com/hubfs/pdf/Gate-Equipment-Jetway-Overview-2024.pdf). The photo shows a pale console directly beneath the cab windows.

- A small monitor on the lower left looks along the underside of the bridge. The tunnel fills the upper part of the image, with the wheel assembly near the centre, the apron below and a strip of sky at the side.
- The centre has a hooded Schneider Electric Magelis screen. A light plan view of the rotunda and telescoping tunnel runs from left to right on a dark blue background. A circular indicator alongside it shows a two-wheel axle and red triangle. The lower screen has a narrow message strip, an **Additional Controls** window, green tiles and a red close button. The small numeric values and scale graduations cannot be reliably read.
- Beneath the screen are a round red button on yellow, a green **CAB ROT** rocker with left/right arrows, and a rotary selector labelled **OFF**, **OPERATE** and **AUTO LEVEL**.
- On the right, amber **WAIT TO DRIVE** and green **DRIVE ENABLED** lamps sit above a black joystick surrounded by four direction arrows. A blue vertical-drive rocker is below it.

## Desk with stacked displays

[Oshkosh console photograph](https://oshkoshaerotech.com/hubfs/images/CCTV.jpg) from [Gate Equipment Safety](https://oshkoshaerotech.com/customer-care/safety/gate-equipment).

- The upper-left black panel has split warning lights and switches for floodlights, cab floor de-icing and ventilation. The lower green panel groups manual and automatic cab floor controls, cab rotation and two canopy switches. A yellow strip carries a red button and an auto-level control.
- The central screen shows **Maintenance Screen**, with blue and coloured status tiles. This photograph does not establish the normal driving screen. The smaller monitor below it shows a single oblique view under the bridge, with the undercarriage left of centre and the apron in the foreground.
- The two drive lamps and four-arrow joystick are again on the right, above a blue travel warning bell button and vertical drive control. The manufacturer separately illustrates a [joystick with a red enable switch](https://oshkoshaerotech.com/hubfs/images/Joystick-187w.jpg) and describes a momentary warning delay. It gives no duration.

## Other installations and limits

[ADELTE APRONAUT](https://www.adelte.com/airports/apronaut-pbb-docking-simulator/) shows a [training desk](https://www.adelte.com/wp-content/uploads/2019/07/custom_desk_realistic_airport_passenger_boarding_bridge.jpg) with a forward view above the console. Its [control close-up](https://www.adelte.com/wp-content/uploads/2019/07/real_desk_interface_airport_passenger_boarding_bridge_docking_operator.jpg) shows a keyed switch, ring-lit pushbuttons, a red emergency stop, a blue graphic panel and a touchscreen with bridge and apron diagrams. This is evidence for a training installation. It does not establish the controls of a specific hydraulic bridge or nose loader.

The photos do not specify camera field of view, mounting coordinates, steering graduations, approach tolerances or a complete sequence of control states. Simulated values, keyboard controls, extra viewpoints and docking guidance are practice aids. For equipment-specific instruction see the [training resources](TRAINING.md).

## How the game uses these references

The A2 and compact AT2 share the first desk's general arrangement. On screens at least 1120 × 740, the AT2 places its six readings over the live undercarriage display in a layout inspired by the stacked reference. That assignment is illustrative. The on-screen schematic shows extension and slope in side elevation. The dial shows simulated wheel steering with a fixed red pointer. The readings, markings and annunciator logic follow simulation state. The mode selector and canopy button on wide screens invoke the guided operating sequence. The selector does not independently cut electrical power. The green and blue button bank duplicates joystick travel and steering for keyboard and touch use.

The hydraulic and nose-loader presets borrow the tiled screen and contrasting key bank from the older desk. Both layouts keep the live monitor at left to preserve usable size and consistent touch positions. A single fixed under-cab camera looks down toward the wheels and travel path for obstruction drills. Its placement and field of view are estimates. Enlarging the monitor shows the same lens, with framing adjusted to the screen. The bumper view is a downward sightline from the cab. No additional vendor video feeds were established by these photos.

The game omits utility toggles, maintenance menus, independent left/right canopy operation, a physical enable trigger and installation-specific protection circuits. Lighting, de-icing, ventilation and maintenance functions cannot be practiced. Use the applicable operator manual and authorized training for real equipment.
