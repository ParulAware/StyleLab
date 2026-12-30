"""Draws docs/learning.svg from evaluation/results.json.   python docs/chart.py"""
import json, pathlib
root = pathlib.Path(__file__).parent.parent
data = json.loads((root / "evaluation/results.json").read_text())
rows, chance = data["rows"], data["chance"]
W, H, L, R, T, B = 760, 360, 56, 150, 30, 50
x = lambda n: L + (W - L - R) * n / rows[-1]["ratings"]
y = lambda v: H - B - (H - T - B) * v / 0.8
line = " ".join(f"{x(r['ratings']):.1f},{y(r['liked_in_top_6']):.1f}" for r in rows)
parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="system-ui, sans-serif" font-size="13" fill="#6f5f65" role="img" aria-label="Share of suggested outfits that were liked, by number of ratings">', f'<rect width="{W}" height="{H}" fill="#fff"/>']
for v in (0, .2, .4, .6, .8):
    parts.append(f'<path d="M{L} {y(v):.1f}H{W-R}" stroke="#e8dedd"/><text x="{L-10}" y="{y(v)+4:.1f}" text-anchor="end">{v:.0%}</text>')
for r in rows[::2]:
    parts.append(f'<text x="{x(r["ratings"]):.1f}" y="{H-B+22}" text-anchor="middle">{r["ratings"]}</text>')
last = rows[-1]
parts += [f'<text x="{(L+W-R)/2}" y="{H-8}" text-anchor="middle">Outfits rated</text>',
          f'<path d="M{L} {y(chance):.1f}H{W-R}" stroke="#9a8a8f" stroke-dasharray="4 4"/><text x="{W-R+10}" y="{y(chance)+4:.1f}">Chance, {chance:.0%}</text>',
          f'<polyline points="{line}" fill="none" stroke="#561527" stroke-width="2.5"/>',
          *[f'<circle cx="{x(r["ratings"]):.1f}" cy="{y(r["liked_in_top_6"]):.1f}" r="3.5" fill="#561527"/>' for r in rows],
          f'<text x="{W-R+10}" y="{y(last["liked_in_top_6"])+4:.1f}" fill="#561527" font-weight="600">Stylist, {last["liked_in_top_6"]:.0%}</text>', "</svg>"]
(root / "docs/learning.svg").write_text("\n".join(parts), encoding="utf-8")
