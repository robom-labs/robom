#!/usr/bin/env python3
# 공원 경계선(한 바퀴) 옆 15m 안에 걸을 길이 있는 몫(0~1)을 잰다 -> data/osm-park-paths.json (scripts/build-data-places.mjs 가 읽음).
#   python3 scripts/measure-park-paths.py <D2 out 폴더> <south-korea-latest.osm.pbf>      (osmium 필요, 1~2분)
# 경계선을 20m마다 짚어, 15m 안에 OSM highway 가 지나면 길이 있는 자리로 센다. 고속도로, 자동차 전용, 공사 중, 못 들어가는 길은 뺀다.
import json, math, os, sys
from collections import Counter
import osmium
from osmium.osm import NODE, WAY

IN, PBF = sys.argv[1:3]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/osm-park-paths.json")
NEAR, STEP, CELL = 0.015, 0.02, 0.1  # km
SKIP = {"motorway", "motorway_link", "trunk", "trunk_link", "construction", "proposed", "raceway"}
data = json.load(open(os.path.join(IN, "osm_parks.json")))
parks = [r for r in data["records"] if r.get("polygon") and r.get("loop")]
KX = [111.32 * math.cos(math.radians(r["lat"])) for r in parks]

cells, spots, total = {}, set(), []
for n, park in enumerate(parks):
    line = [(lat * 111.2, lng) for lat, lng in park["path"]]
    line.append(line[0])
    count = 0
    for (y0, x0), (y1, x1) in zip(line, line[1:]):
        steps = max(1, math.ceil(math.hypot((x1 - x0) * KX[n], y1 - y0) / STEP))
        for j in range(steps):
            y, x = y0 + (y1 - y0) * j / steps, x0 + (x1 - x0) * j / steps
            cells.setdefault((int(x * 89 / CELL), int(y / CELL)), []).append((n, count, x, y))
            count += 1
    total.append(count)
for u, v in cells:
    spots.update((u + i, v + j) for i in (-1, 0, 1) for j in (-1, 0, 1))

nodes = {}
for node in osmium.FileProcessor(PBF, NODE):
    x, y = node.lon, node.lat * 111.2
    if (int(x * 89 / CELL), int(y / CELL)) in spots:
        nodes[node.id] = (x, y)

hit = set()
for way in osmium.FileProcessor(PBF, WAY).with_filter(osmium.filter.KeyFilter("highway")):
    tags = way.tags
    if tags.get("highway") in SKIP or tags.get("access") in ("no", "private") or tags.get("foot") == "no":
        continue
    refs = [n.ref for n in way.nodes]
    for a, b in zip(refs, refs[1:]):
        p, q = nodes.get(a), nodes.get(b)
        if not p or not q or math.hypot((q[0] - p[0]) * 89, q[1] - p[1]) > 1:
            continue
        for u in range(int((min(p[0], q[0]) * 89 - 0.02) / CELL), int((max(p[0], q[0]) * 89 + 0.02) / CELL) + 1):
            for v in range(int((min(p[1], q[1]) - NEAR) / CELL), int((max(p[1], q[1]) + NEAR) / CELL) + 1):
                for n, i, x, y in cells.get((u, v), ()):
                    if (n, i) in hit:
                        continue
                    k = KX[n]
                    dx, dy, ex, ey = (q[0] - p[0]) * k, q[1] - p[1], (x - p[0]) * k, y - p[1]
                    t = max(0, min(1, (ex * dx + ey * dy) / (dx * dx + dy * dy or 1e-12)))
                    if math.hypot(ex - t * dx, ey - t * dy) < NEAR:
                        hit.add((n, i))

got = Counter(n for n, _ in hit)
share = {park["id"]: round(got[n] / total[n], 2) for n, park in enumerate(parks)}
head = {"asOf": data["asOf"], "licence": "ODbL 1.0", "attribution": "© OpenStreetMap 기여자", "near": 15}
with open(OUT, "w") as f:
    f.write(json.dumps({**head, "share": dict(sorted(share.items()))}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(len(share), "곳,", sum(v < 0.8 for v in share.values()), "곳이 80% 아래")
