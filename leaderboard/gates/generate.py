"""Build the ODbL gate directory from two OSM query exports and the airport CSVs."""
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from itertools import pairwise
from math import cos, dist, radians, sin
from pathlib import Path

from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent


def rows(path):
    with path.open(encoding='utf-8', newline='') as f:
        yield from csv.DictReader(f)


def xyz(lon, lat):
    # Earth-centred coordinates in metres. Chord lengths approximate local distances.
    lon, lat = radians(float(lon)), radians(float(lat))
    r = 6371000
    return r * cos(lat) * cos(lon), r * cos(lat) * sin(lon), r * sin(lat)


def vertices(geometry):
    for point in re.findall(r'([-+.0-9]+) ([-+.0-9]+)', geometry):
        yield xyz(*point)


def bridges(path):
    for row in rows(path):
        for ring in re.findall(r'\(([^()]+)\)', row['geometry']):
            for a, b in pairwise(vertices(ring)):
                # Sample each line or polygon edge at most 2 m apart.
                n = int(dist(a, b) / 2) + 1
                for i in range(n + 1):
                    yield tuple(x + (y - x) * i / n for x, y in zip(a, b))


def gate_code(raw):
    code = re.sub(r'^(GATE|PUERTA)\s+', '', raw.strip().upper())
    if re.fullmatch(r'[A-Z]{1,2}|[A-Z]{0,3}-?\d{1,4}-?[A-Z]{0,2}', code):
        return code.strip('-')


def gate_order(code):
    return [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', code)], code


def main(folder):
    airports = {}
    for category in ['major', 'additional']:
        for airport in rows(HERE.parent / 'airports' / (category + '.csv')):
            airports[airport['iata']] = airport
    codes = list(airports)
    locations = cKDTree([xyz(a['longitude'], a['latitude']) for a in airports.values()])
    lines = cKDTree(list(bridges(folder / 'bridges.csv')))
    matches = defaultdict(lambda: defaultdict(list))
    stats = Counter()
    for row in rows(folder / 'gates.csv'):
        ref = gate_code(row['ref'])
        if not ref or not row['geometry'].startswith('POINT('):
            stats['unsupported'] += 1
            continue
        point, = vertices(row['geometry'])
        (first, second), (idx, _) = locations.query(point, k=2)
        if first > 5000:
            stats['outside'] += 1
        elif second - first < 1000:
            stats['ambiguous'] += 1
        else:
            matches[codes[idx]][ref].append(point)
            stats['matched'] += 1

    directory = {}
    for code, refs in sorted(matches.items()):
        airport = airports[code]
        gates = sorted(refs, key=gate_order)
        repeated = [g for g in gates if len(refs[g]) > 1]
        nearby = [g for g in gates if len(refs[g]) == 1 and lines.query(refs[g][0])[0] <= 25]
        directory[code] = dict(name=airport['name'], city=airport['municipality'],
                               country=airport['country_code'], icao=airport['icao'],
                               gates=gates, nearBridge=nearby, repeated=repeated)
        stats['major' if airport['airport_type'] == 'large_airport' else 'additional'] += 1
        stats['gates'] += len(gates)
        stats['repeated'] += len(repeated)
        stats['nearBridge'] += len(nearby)
        stats['airportsNearBridge'] += bool(nearby)

    with (HERE / 'gates.json').open('w', encoding='utf-8') as f:
        print('{', file=f)
        print(',\n'.join(f'  "{k}": ' + json.dumps(v, ensure_ascii=False)
                         for k, v in directory.items()), file=f)
        print('}', file=f)
    print(stats, 'airports', len(directory), 'countries', len({v['country'] for v in directory.values()}))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
