# Airport choices for the leaderboard

Start the airport picker with [major.csv](major.csv), which contains 1,147 large airports across 216 country and territory codes. Include [additional.csv](additional.csv) in searches to cover another 2,895 medium and small airports. Together the files contain 4,042 distinct IATA codes. Search both by code, airport name and municipality. Display the IATA code and country alongside the name to distinguish similar results. Store `ourairports_id` as the stable airport key because airport codes can change.

Both lists require an IATA code and evidence of scheduled airline service. The original 4,009 airports have the [OurAirports scheduled service flag](https://ourairports.com/help/data-dictionary.html). “Major” means the source classifies the airport as `large_airport`. The classification does not rank passenger traffic or confirm jet bridge availability. The scheduled service flag is a proxy for passenger service. Community updates can lag openings, closures or service changes. The lists exclude heliports, seaplane bases and airports without IATA codes. ICAO or municipality fields can be blank. Read the CSV as UTF-8 with standard CSV quoting and preserve literal codes such as Namibia's `NA`.

## Additional service checks

[Service checks](service-checks.csv) link 33 more airports in 10 countries to published passenger schedules, airport or airline records, or official opening notices checked in December 2026. They cover 32 medium airports and one small airport whose scheduled service flag was missing or negative. The files retain OurAirports coordinates and IDs. The display name for DEJ omits its construction suffix following the [Tongren government opening announcement](https://www.tongren.gov.cn/2026/0518/348346.shtml).

For example, [Farmington](https://farmingtonnm.gov/airport) reports daily service to Denver and [LATAM](https://www.latamairlines.com/pe/es/destinos/vuelos-a-huaraz) advertises service between Lima and Anta/Huaraz. Airline schedules change and can include seasonal routes. No timetable data is distributed. Airport inclusion does not establish the existence of a mapped gate or a jet bridge.

## Source and verification

Derived from [OurAirports public-domain open data](https://ourairports.com/data/), [24 December 2026 revision](https://github.com/davidmegginson/ourairports-data/commit/43299cf4f504f743eca25bf0ba21758eea37ff1c). Use for game selection only.

Run from this directory with Python 3.9 or later. The generator retrieves the pinned CSV and verifies its SHA-256 digest before processing. For an offline run, append the path to a previously downloaded copy.

```sh
python3 generate.py --check
python3 generate.py
```

The first command verifies both files byte for byte. The second rewrites them. To refresh, update the revision and digest in the script together, regenerate, review added and removed airport IDs and any code changes, and update the counts and source link here. Review each service link for continued operation before refreshing. The check fails if an exception becomes redundant or its code and ID no longer match. Remove obsolete entries and regenerate.
