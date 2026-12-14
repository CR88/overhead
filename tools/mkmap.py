# Builds public/map.json, the whole UK: python3 tools/mkmap.py <folder with the three files below> public/map.json
#   uk.geojson       countries of the UK, from the ONS Open Geography Portal (Open Government Licence v3.0)
#   cities500.txt    towns, from GeoNames (CC BY 4.0)
#   airports.csv     airfields, from OurAirports (public domain)
import csv, json, math, sys
src, out = sys.argv[1], sys.argv[2]
K = math.cos(math.radians(54.5))  # a degree east is shorter than a degree north
TOLERANCE, SMALLEST = 0.003, 0.012  # degrees: how much a coast is simplified, and the smallest island kept

def simplify(p, tol):
    keep = [False] * len(p); keep[0] = keep[-1] = True; todo = [(0, len(p) - 1)]
    while todo:
        i, j = todo.pop(); (ax, ay), (bx, by) = p[i], p[j]; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy; worst, at = 0, None
        for q in range(i + 1, j):
            x, y = p[q]; t = 0 if L == 0 else max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / L))
            d = math.hypot(x - ax - t * dx, y - ay - t * dy)
            if d > worst: worst, at = d, q
        if worst > tol: keep[at] = True; todo += [(i, at), (at, j)]
    return [a for a, k in zip(p, keep) if k]

land = []
for f in json.load(open(src + '/uk.geojson'))['features']:
    g = f['geometry']
    for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
        ring = [(x * K, y) for x, y in poly[0]]
        xs, ys = [x for x, _ in ring], [y for _, y in ring]
        if max(max(xs) - min(xs), max(ys) - min(ys)) < SMALLEST: continue
        s = simplify(ring, TOLERANCE)
        if len(s) >= 4: land.append([v for x, y in s for v in (round(x / K, 3), round(y, 3))])

# rank 1 always shows, 2 when zoomed in a little, 3 when zoomed in close
towns = []
for line in open(src + '/cities500.txt', encoding='utf8'):
    c = line.split('\t'); people = int(c[14])
    if c[8] != 'GB' or c[7] == 'PPLX' or people < 6000: continue
    towns.append([people, c[2], round(float(c[4]), 3), round(float(c[5]), 3), 1 if people >= 90000 else 2 if people >= 25000 else 3])
towns = [t[1:] for t in sorted(towns, reverse=True)]

fields = [[r['name'].replace('International ', '').replace('RAF ', '').replace('RNAS ', ''), round(float(r['latitude_deg']), 3), round(float(r['longitude_deg']), 3)]
          for r in csv.DictReader(open(src + '/airports.csv', encoding='utf8'))
          if r['iso_country'] == 'GB' and r['type'] in ('large_airport', 'medium_airport')]
json.dump({'land': land, 'towns': towns, 'fields': fields}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(land), 'coasts,', sum(len(x) // 2 for x in land), 'points,', len(towns), 'towns,', len(fields), 'airfields')
