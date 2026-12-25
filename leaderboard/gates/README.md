# Mapped boarding gates

[gates.json](gates.json) contains 20,518 distinct airport and gate label combinations at 919 airports across 147 country and territory codes. It covers 625 of 1,147 [major airports](../airports/major.csv) and 294 of 2,895 [additional airports](../airports/additional.csv). Excluding repeated labels leaves 20,195 options at 915 airports. These figures describe this OpenStreetMap extract alone, before any independently sourced additions.

Look up an IATA code to get the airport name, city, country code, ICAO code and three arrays of strings. Preserve leading zeros.

- `gates` lists mapped [passenger gate](https://wiki.openstreetmap.org/wiki/Tag:aeroway%3Dgate) references. Some serve buses or walking routes.
- `nearBridge` includes 9,608 individual labels at 516 airports within about 25 metres of a mapped [jet bridge](https://wiki.openstreetmap.org/wiki/Tag:aeroway%3Djet_bridge). Proximity is a hint. The bridge might serve the next gate, or a nearby bridge may be missing from the map. This field cannot verify equipment, current operation or a one-to-one gate assignment.
- `repeated` identifies 323 labels with multiple source points at one airport. These may represent mapping duplicates or separate terminals. Each appears once in `gates` and is excluded from `nearBridge`. Ask for a terminal if distinguishing these gates matters.

## Source and reuse

Gate and bridge geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), accessed through [QLever OSM Planet](https://qlever.dev/osm-planet) with updates through 23 December 2026 at 23:00 UTC. Airport metadata comes from the [OurAirports public-domain extract](../airports/README.md). The derived gate directory is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Credit OpenStreetMap contributors visibly where the data is used, link to the copyright page, and provide the directory and its licence when redistributing it.

## Method and refresh

We obtained 20,372 gate points with references, another 453 named gates without a reference and 14,106 jet bridge geometries. The generator uses the following rules.

1. Require a mapped passenger gate point. Skip stand, bay and check-in descriptions. Do not turn jet bridge equipment IDs, aircraft parking positions or unlabeled points into gates.
2. Normalize case, remove common gate words and retain leading zeros. Split lists of fully specified labels such as `A05/A06`. A range like `A1-A4` contributes the named endpoints only. Skip ambiguous shortcuts such as `A1/2`. This excludes 477 unsupported records.
3. Match the nearest airport from the two CSVs within 5 km. Reject a match if the next airport is less than 1 km farther away. This excluded 249 distant points and no ambiguous matches. Geographic assignments are estimates.
4. Group 20,099 matched points by IATA code and gate label. These include 308 matched by name and 723 listing multiple gates. Test bridge proximity only for individually mapped labels with a single source point. Measure distance to bridge lines and polygon edges sampled every 2 m or less.

Compared with the original directory, this adds 1,802 airport and gate pairs and 34 airports while preserving all previous labels. Airport and gate data can change independently. Use this snapshot for simulation only.

To refresh, run these commands in this directory with curl, Python 3.10+ and SciPy. The live index changes. Review counts and the [index timestamp](https://qlever.dev/api/osm-planet?cmd=stats) after rebuilding.

```sh
data=$(mktemp -d)
endpoint=https://qlever.dev/api/osm-planet
prefix='PREFIX geo: <http://www.opengis.net/ont/geosparql#> PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>'
curl -fsSLG "$endpoint" -H 'Accept: text/csv' --data-urlencode \
  "query=$prefix "'SELECT ?gate ?ref ?geometry WHERE { ?gate osmkey:aeroway "gate"; osmkey:ref ?ref; geo:hasGeometry/geo:asWKT ?geometry . }' -o "$data/gates.csv"
curl -fsSLG "$endpoint" -H 'Accept: text/csv' --data-urlencode \
  "query=$prefix "'SELECT ?gate ?name ?geometry WHERE { ?gate osmkey:aeroway "gate"; osmkey:name ?name; geo:hasGeometry/geo:asWKT ?geometry . FILTER NOT EXISTS { ?gate osmkey:ref ?ref } }' -o "$data/names.csv"
curl -fsSLG "$endpoint" -H 'Accept: text/csv' --data-urlencode \
  "query=$prefix "'SELECT ?bridge ?geometry WHERE { ?bridge osmkey:aeroway "jet_bridge"; geo:hasGeometry/geo:asWKT ?geometry . }' -o "$data/bridges.csv"
python3 -B test_generate.py
python3 generate.py "$data"
```
