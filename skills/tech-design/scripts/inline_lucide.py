"""Expand {{lucide:name}} in an HTML or SVG template using bundled Lucide assets."""
import argparse
from pathlib import Path
import re

ASSETS = Path(__file__).resolve().parents[1] / "assets" / "lucide"


def icon(match):
    name = match[1]
    source = ASSETS / (name + ".svg")
    if not source.is_file():
        raise ValueError(f"Lucide icon not bundled: {name}")
    svg = source.read_text(encoding="utf-8")
    return svg[svg.index("<svg"):].strip().replace(
        "<svg", '<svg aria-hidden="true" focusable="false"', 1
    )


def render(template):
    result, count = re.subn(r"\{\{lucide:([a-z0-9-]+)\}\}", icon, template)
    if "{{lucide:" in result:
        raise ValueError("Malformed Lucide placeholder")
    if count:
        notice = (ASSETS / "LICENSE").read_text(encoding="utf-8").strip()
        comment = f"<!-- lucide-static 0.468.0\n{notice}\n-->"
        if comment not in result:
            result += "\n" + comment + "\n"
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("template", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.template.resolve() == args.output.resolve():
        parser.error("Use separate input and output paths")
    args.output.write_text(render(args.template.read_text(encoding="utf-8")), encoding="utf-8")
