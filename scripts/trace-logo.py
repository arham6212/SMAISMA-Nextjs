"""Trace public/brand/smaisma-logo.png into SVG outlines.

shortcut: traces a 182x74 bitmap, so small details (the Arabic tagline) are approximate; replace with the designer's vector file if one turns up.
Usage: python3 scripts/trace-logo.py  (needs Pillow)
"""
from PIL import Image

SRC, SCALE, GOLD = "public/brand/smaisma-logo.png", 8, "#C9A062"

alpha = Image.open(SRC).convert("RGBA").getchannel("A")
W, H = alpha.size
big = alpha.resize((W * SCALE, H * SCALE), Image.LANCZOS)
bw, bh = big.size
data = big.load()
inside = lambda x, y: 0 <= x < bw and 0 <= y < bh and data[x, y] >= 128

# Directed boundary edges with the filled side on the right; each loop is one outline or hole.
edges = {}
for y in range(bh):
    for x in range(bw):
        if not inside(x, y):
            continue
        if not inside(x, y - 1): edges.setdefault((x, y), []).append((x + 1, y))
        if not inside(x + 1, y): edges.setdefault((x + 1, y), []).append((x + 1, y + 1))
        if not inside(x, y + 1): edges.setdefault((x + 1, y + 1), []).append((x, y + 1))
        if not inside(x - 1, y): edges.setdefault((x, y + 1), []).append((x, y))

loops = []
while edges:
    start = next(iter(edges))
    loop, point = [start], start
    while True:
        nxt = edges[point].pop()
        if not edges[point]: del edges[point]
        if nxt == start: break
        loop.append(nxt)
        point = nxt
    loops.append(loop)

def simplify(points, eps):
    """Ramer-Douglas-Peucker on a closed loop."""
    def rdp(pts):
        if len(pts) < 3: return pts
        (x1, y1), (x2, y2) = pts[0], pts[-1]
        dx, dy = x2 - x1, y2 - y1
        norm = (dx * dx + dy * dy) ** 0.5 or 1
        far, index = 0, 0
        for i in range(1, len(pts) - 1):
            d = abs(dy * (pts[i][0] - x1) - dx * (pts[i][1] - y1)) / norm
            if d > far: far, index = d, i
        if far <= eps: return [pts[0], pts[-1]]
        return rdp(pts[:index + 1])[:-1] + rdp(pts[index:])
    half = len(points) // 2
    return rdp(points[:half + 1])[:-1] + rdp(points[half:] + [points[0]])[:-1]

def smooth(pts, rounds=2):
    """Chaikin corner cutting: removes the pixel-step wobble."""
    for _ in range(rounds):
        out = []
        for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
            out += [(0.75 * x1 + 0.25 * x2, 0.75 * y1 + 0.25 * y2), (0.25 * x1 + 0.75 * x2, 0.25 * y1 + 0.75 * y2)]
        pts = out
    return pts

def area(loop):
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(loop, loop[1:] + loop[:1]))) / 2 / SCALE ** 2

def path_data(loop):
    pts = smooth(simplify(loop, 2.5))
    f = lambda v: f"{v / SCALE:.2f}".rstrip("0").rstrip(".")
    return "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + "Z"

# Under 3 px² are the illegible "EST. 2011" specks.
paths = "".join(path_data(loop) for loop in loops if area(loop) >= 3)
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
       f'<title>Smaisma</title><path fill="{GOLD}" fill-rule="evenodd" d="{paths}"/></svg>\n')
open("public/brand/smaisma-logo.svg", "w").write(svg)
print(f"{len(loops)} outlines, {len(svg)} bytes")
