"""Regenerate the README swatches from the shared theme."""
import re
from pathlib import Path

here = Path(__file__).resolve().parent
css = (here.parent / "skills/tech-design/assets/theme.css").read_text(encoding="utf-8")
svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="960" height="504" viewBox="0 0 960 504" font-family="Arial, sans-serif">',
       '<title>Light / Dark — tech-design</title>']


def rect(x, y, w, h, fill, stroke="none"):
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}"/>')


def text(x, y, label, fill, size=16, weight=400, mono=False):
    font = ' font-family="Consolas, monospace"' if mono else ''
    svg.append(f'<text x="{x}" y="{y}" fill="{fill}" font-size="{size}" font-weight="{weight}"{font}>{label}</text>')


for index, (title, selector, reference) in enumerate([
    ("Light", ":root", "#FFFFFF"), ("Dark", ':root[data-theme="dark"]', "#000000")
]):
    block = css.split(selector, 1)[1].split("}", 1)[0]
    colors = dict(re.findall(r'--([a-z0-9-]+):\s*(#[a-fA-F0-9]{6});', block))
    ink, muted, rule = (colors[k] for k in ("ink", "muted", "rule"))
    svg.append(f'<g transform="translate({480 * index} 0)">')
    rect(0, 0, 480, 504, colors["paper"])
    text(26, 44, title, ink, 26, 600)
    text(26, 76, 'paper   ' + colors["paper"], muted, mono=True)
    rect(324, 22, 130, 60, reference, rule)
    text(355, 58, reference, ink, mono=True)
    rect(26, 104, 428, 1, rule)
    for i, key in enumerate(["wash", "rule", "muted", "ink"]):
        x = 26 + i * 110
        rect(x, 128, 98, 40, colors[key])
        text(x, 191, key, ink, 16, 600)
        text(x, 212, colors[key], muted, 15, mono=True)
    for x, name in [(26, 'Role'), (148, 'Dark'), (196, 'Base'), (244, 'Light'), (368, 'Soft + text')]:
        text(x, 258, name, muted, 14)
    for i, key in enumerate(["accent", "important", "tip", "warning", "error"]):
        y = 272 + i * 42
        text(26, y+22, key, ink, 16, 600)
        for j, suffix in enumerate(["-dark", "", "-light"]):
            rect(148+j*48, y, 48, 32, colors[key+suffix])
        text(302, y+22, colors[key], ink, 14, mono=True)
        rect(384, y, 70, 32, colors[key+"-soft"])
        alias = re.search(rf'--{key}-text:\s*var\(--([a-z-]+)\)', block)[1]
        text(408, y+22, "Aa", colors[alias], 17, 600)
    svg.append('</g>')
svg.append('</svg>')
(here / "palette.svg").write_text("\n".join(svg)+"\n", encoding="utf-8")
