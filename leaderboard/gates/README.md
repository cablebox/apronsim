# Mapped boarding gates

[gates.json](gates.json) contains 18,716 distinct airport and gate label combinations at 885 airports across 145 country and territory codes. It covers 607 of 1,147 [major airports](../airports/major.csv) and 278 of 2,862 [additional airports](../airports/additional.csv). Use the directory for game suggestions. Allow manual entry for missing or outdated labels.

Look up an IATA code to get the airport name, city, country code, ICAO code and three arrays of strings. Preserve leading zeros.

- `gates` lists mapped [passenger gate](https://wiki.openstreetmap.org/wiki/Tag:aeroway%3Dgate) references. Some serve buses or walking routes.
- `nearBridge` includes 9,516 labels at 510 airports within about 25 metres of a mapped [jet bridge](https://wiki.openstreetmap.org/wiki/Tag:aeroway%3Djet_bridge). Proximity is a hint. The bridge might serve the next gate, or a nearby bridge may be missing from the map. This field cannot verify equipment, current operation or a one-to-one gate assignment.
- `repeated` identifies 251 labels with multiple source points at one airport. These may represent mapping duplicates or separate terminals. Each appears once in `gates` and is excluded from `nearBridge`. Ask for a terminal if distinguishing these gates matters.

## Source and reuse

Gate and bridge geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), accessed through [QLever OSM Planet](https://qlever.dev/osm-planet) with updates through 23 December 2026 at 23:00 UTC. Airport metadata comes from the [OurAirports public-domain extract](../airports/README.md). The derived gate directory is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Credit OpenStreetMap contributors visibly where the data is used, link to the copyright page, and provide the directory and its licence when redistributing it.

## Method and refresh

The export contained 20,372 gate points with references and 14,106 bridge geometries. The generator uppercases references, removes a leading Gate or Puerta word and accepts short individual codes. It skips 1,152 unsupported labels, including ranges and grouped gates, without inventing codes. It matches the nearest airport from the two CSVs within 5 km, dropping 229 points outside this radius. It would skip matches where the runner-up is less than 1 km farther away. None met that ambiguity rule. Airport assignments are geographic estimates. The generator groups the remaining 18,991 points by IATA code and label and measures proximity to bridge lines and polygon edges sampled every 2 m or less.

To refresh, run these commands in this directory with curl, Python 3.10+ and SciPy. The live index changes. Review counts and the [index timestamp](https://qlever.dev/api/osm-planet?cmd=stats) after rebuilding.

```sh
data=$(mktemp -d)
endpoint=https://qlever.dev/api/osm-planet
prefix='PREFIX geo: <http://www.opengis.net/ont/geosparql#> PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>'
curl -fsSLG "$endpoint" -H 'Accept: text/csv' --data-urlencode \
  "query=$prefix "'SELECT ?gate ?ref ?geometry WHERE { ?gate osmkey:aeroway "gate"; osmkey:ref ?ref; geo:hasGeometry/geo:asWKT ?geometry . }' -o "$data/gates.csv"
curl -fsSLG "$endpoint" -H 'Accept: text/csv' --data-urlencode \
  "query=$prefix "'SELECT ?bridge ?geometry WHERE { ?bridge osmkey:aeroway "jet_bridge"; geo:hasGeometry/geo:asWKT ?geometry . }' -o "$data/bridges.csv"
python3 generate.py "$data"
```
