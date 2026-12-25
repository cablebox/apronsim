"""Rebuild the two leaderboard directories from a pinned OurAirports CSV."""
import argparse
import csv
import hashlib
import io
import re
import urllib.request
from pathlib import Path

REVISION = '43299cf4f504f743eca25bf0ba21758eea37ff1c'
URL = f'https://raw.githubusercontent.com/davidmegginson/ourairports-data/{REVISION}/airports.csv'
SHA256 = '7826a6680bbd1b8a5199cf62df5fd5d6a7c3debac5d10cb7ee7c49d7d19cd73d'
FIELDS = ('iata_code', 'icao_code', 'name', 'municipality', 'iso_country',
          'iso_region', 'type', 'latitude_deg', 'longitude_deg', 'id')
HEADER = ('iata', 'icao', 'name', 'municipality', 'country_code', 'region_code',
          'airport_type', 'latitude', 'longitude', 'ourairports_id')
GROUP = {'large_airport': 'major', 'medium_airport': 'additional', 'small_airport': 'additional'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', nargs='?', type=Path, help='Local copy of the pinned CSV')
    parser.add_argument('--check', action='store_true', help='Compare instead of writing')
    args = parser.parse_args()
    if args.source:
        data = args.source.read_bytes()
    else:
        with urllib.request.urlopen(URL, timeout=60) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError('Unexpected source checksum. Check the revision before updating.')

    with Path(__file__).with_name('service-checks.csv').open(encoding='utf-8', newline='') as f:
        checks = {}
        for row in csv.DictReader(f):
            code = row['iata']
            if code in checks or not row['evidence'].startswith('https://'):
                raise ValueError(f'Invalid or duplicate service evidence for {code}')
            checks[code] = row['ourairports_id']

    groups = {'major': [], 'additional': []}
    codes, ids = set(), set()
    for airport in csv.DictReader(io.StringIO(data.decode('utf-8-sig'), newline='')):
        group = GROUP.get(airport['type'])
        code = airport['iata_code']
        if not group or not code:
            continue
        if airport['scheduled_service'] != 'yes':
            if checks.get(code) != airport['id']:
                continue
            del checks[code]
        # Tongren's airport opening announcement supersedes the older status suffix.
        if code == 'DEJ':
            airport['name'] = airport['name'].removesuffix(' (Under Construction)')
        row = tuple(airport[field].strip() for field in FIELDS)
        code, _, name, _, country, _, _, lat, lon, airport_id = row
        if (not re.fullmatch('[A-Z]{3}', code) or code in codes or airport_id in ids
                or not airport_id.isdigit() or not name or not country
                or not -90 <= float(lat) <= 90 or not -180 <= float(lon) <= 180):
            raise ValueError(f'Invalid or duplicate airport {row}')
        codes.add(code)
        ids.add(airport_id)
        groups[group].append(row)

    if checks:
        raise ValueError(f'Review outdated service evidence for {sorted(checks)}')

    for group, rows in groups.items():
        path = Path(__file__).with_name(group + '.csv')
        output = io.StringIO(newline='')
        writer = csv.writer(output, lineterminator='\n')
        writer.writerow(HEADER)
        writer.writerows(sorted(rows))
        payload = output.getvalue().encode('utf-8')
        if args.check:
            if path.read_bytes() != payload:
                raise ValueError(f'{path} differs from the generated directory')
        else:
            path.write_bytes(payload)
        print(path.name, len(rows), 'airports in', len({row[4] for row in rows}), 'country codes')


if __name__ == '__main__':
    main()
