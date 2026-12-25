"""Build the ODbL gate directory from three OSM query exports and the airport CSVs."""
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from itertools import chain, pairwise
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


def gate_codes(raw):
    """Return only individually spelled gate labels, never expand ranges."""
    code = re.sub(r'^(?:(?:BUS GATE|GATES?|PUERTA(?:/GATE)?|ВЫХОД)\s+|搭乗口\s*)',
                  '', raw.strip().upper())
    # Some US gates include the airline in a parenthesized suffix.
    code = re.sub(r'\s+\((?:AMERICAN|ALLEGIANT|DELTA|UNITED)\)$', '', code)
    # Some maps put spaces between the parts of one code, e.g. B 18C.
    if re.fullmatch(r'[A-Z]{0,2}\s*\d{1,4}\s*[A-Z]?', code):
        return [re.sub(r'\s+', '', code)]
    if re.fullmatch(r'[A-Z]{1,2}', code):
        return [code]
    # Preserve only the explicitly named endpoints of ranges such as A1-A4.
    code = re.sub(r'(?<=\d)\s*-\s*(?=[A-Z]{0,2}\d)', '/', code)
    labels = re.split(r'\s*[,;/&+|]\s*|\s+', code)
    if not all(re.fullmatch(r'(?:[A-Z]{1,3}-?)?\d{1,4}(?:-?[A-Z]{1,2})?', part)
               for part in labels):
        return []
    if len(labels) > 1:
        # "A1/2" may abbreviate A1/A2. Don't turn that into plain gate 2.
        if any(label[0].isalpha() for label in labels) and not all(
                label[0].isalpha() for label in labels):
            return []
    return list(dict.fromkeys(labels))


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
    for row in chain(rows(folder / 'gates.csv'), rows(folder / 'names.csv')):
        labels = gate_codes(row.get('ref', row.get('name', '')))
        if not labels or not row['geometry'].startswith('POINT('):
            stats['unsupported'] += 1
            continue
        point, = vertices(row['geometry'])
        (first, second), (idx, _) = locations.query(point, k=2)
        if first > 5000:
            stats['outside'] += 1
        elif second - first < 1000:
            stats['ambiguous'] += 1
        else:
            for label in labels:
                # A grouped sign cannot identify each gate's individual bridge.
                matches[codes[idx]][label].append(point if len(labels) == 1 else None)
            if len(labels) > 1:
                stats['groupedPoints'] += 1
            if 'name' in row:
                stats['namePoints'] += 1
            stats['matched'] += 1

    directory = {}
    for code, refs in sorted(matches.items()):
        airport = airports[code]
        gates = sorted(refs, key=gate_order)
        repeated = [g for g in gates if len(refs[g]) > 1]
        nearby = [g for g in gates if len(refs[g]) == 1 and refs[g][0] is not None
                  and lines.query(refs[g][0])[0] <= 25]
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
