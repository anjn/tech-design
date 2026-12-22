"""Build standalone reports from trusted HTML fragments. Escape untrusted data."""
from html import escape
from pathlib import Path
import re
from urllib.parse import quote
from math import isfinite
from inline_lucide import render
from basic_highlight import basic_highlight

ASSETS = Path(__file__).resolve().parents[1] / "assets"
ALERTS = {
    "note": ("補足", "info"), "tip": ("ヒント", "lightbulb"),
    "important": ("重要", "circle-alert"), "warning": ("注意", "triangle-alert"),
    "caution": ("警告", "octagon-alert"),
}


def linear(value, low, high, start, end):
    """Use the same transformation for ticks, data and reference lines."""
    if not all(map(isfinite, (value, low, high, start, end))) or high <= low:
        raise ValueError("Expected finite coordinates and a positive data range")
    return start + (value - low) / (high - low) * (end - start)


def callout(kind, body_html, label=None):
    key = kind.lower()
    title, icon = ALERTS[key]
    return (f'<aside class="callout {key}"><strong>{{{{lucide:{icon}}}}}'
            f'{escape(label or title)}</strong>{body_html}</aside>')


def highlight(source, language):
    if language.lower() in ("", "text", "plaintext"):
        return escape(source)
    try:
        from pygments import lex
        from pygments.lexers import get_lexer_by_name
        from pygments.token import Keyword, String, Number, Comment, Name
        lexer = get_lexer_by_name(language, stripnl=False, ensurenl=False)
    except (ImportError, ValueError):
        return basic_highlight(source, language)
    styles = [(Keyword, "kw"), (String, "str"), (Number, "literal"),
              (Comment, "comment"), (Name.Function, "literal"),
              (Name.Attribute, "literal"), (Name.Builtin, "literal")]
    parts = []
    for token, value in lex(source, lexer):
        cls = next((c for t, c in styles if token in t), None)
        value = escape(value)
        parts.append(f'<span class="{cls}">{value}</span>' if cls else value)
    return "".join(parts) if any(part.startswith("<span ") for part in parts) else basic_highlight(source, language)


def listing(source, language, filename="", *, formatter=highlight, lang="ja",
            collapse=None, preview_lines=None, download=None):
    """Show all lines unless folding is requested. Explicit False wins."""
    if collapse is not None and not isinstance(collapse, bool):
        raise TypeError("collapse must be a boolean or None")
    if preview_lines is not None and (type(preview_lines) is not int or preview_lines < 1):
        raise ValueError("preview_lines must be a positive integer")
    preview = ""
    if collapse is True or (collapse is None and preview_lines is not None):
        preview = f' data-preview-lines="{preview_lines or 4}"'
    if download is not None and not isinstance(download, bool):
        raise TypeError("download must be a boolean or None")
    basename = filename.replace("\\", "/").split("/")[-1].strip()
    stem, _, extension = basename.rpartition(".")
    if download is None:
        download = bool(stem.strip(". ") and re.fullmatch(r"[\w+-]+", extension))
    download_button = ""
    if download:
        target = escape(basename if basename.strip(". ") else "code.txt")
        action = target + " をダウンロード" if lang.startswith("ja") else "Download " + target
        download_button = (
            f'<button type="button" class="download" hidden data-filename="{target}" '
            f'aria-label="{action}">{{{{lucide:download}}}}</button>')
    name = escape(filename or language)
    label = name + " をコピー" if lang.startswith("ja") else "Copy " + name
    file_html = f"<small>{escape(filename)}</small>" if filename else ""
    code = formatter(source, language).replace("{", "&#123;")
    return (f'<div class="listing"{preview}><header><strong>{escape(language)}</strong>{file_html}'
            '<button type="button" class="wrap" aria-pressed="false" hidden>{{lucide:wrap-text}}</button>'
            f'<button type="button" class="copy" hidden aria-label="{label}">'
            '{{lucide:copy}}{{lucide:check}}</button>'
            f'{download_button}</header>'
            f'<pre><code>{code}</code></pre></div>')


def layers(*, background="", grid="", connection="", node="", label=""):
    """Assemble trusted SVG fragments in paint order, independent of argument order."""
    groups = (("background", background), ("grid", grid), ("connection", connection),
              ("node", node), ("label", label))
    return "".join(f'<g data-layer="{name}">{content}</g>'
                   for name, content in groups if content)


def lifeline(x, top, bottom):
    """Draw a continuous participant timeline, including through branch bands."""
    if not all(isfinite(v) for v in (x, top, bottom)) or bottom <= top:
        raise ValueError("Invalid lifeline coordinates")
    return (f'<path class="lifeline" d="M{x} {top} V{bottom}" fill="none" '
            'stroke="var(--muted)" stroke-width="1" stroke-dasharray="5 4" '
            'vector-effect="non-scaling-stroke"/>')


def arrow(number, path, tone="muted", *, reply=False, emphasis=False):
    """Connect nodes with an SVG path. Use a unique figure number per document."""
    if tone not in ("muted", "accent", "important", "tip"):
        raise ValueError("Unknown arrow tone")
    stroke = 2 if emphasis else 1.6
    dash = ' stroke-dasharray="5 4"' if reply else ''
    return (f'<path d="{escape(path)}" fill="none" stroke="var(--{tone})" '
            f'stroke-width="{stroke}" vector-effect="non-scaling-stroke" marker-end="url(#fig-{number}-{tone})"{dash}/>')


def _markers(ident, width, content):
    # Scale arrowheads independently from stroke width (10 x 9 CSS px at full width).
    unit = width / 760
    pieces = []
    for tone in ("muted", "accent", "important", "tip"):
        if f"url(#{ident}-{tone})" in content:
            pieces.append(f'<marker id="{ident}-{tone}" markerUnits="userSpaceOnUse" '
                          f'markerWidth="{10*unit:.4f}" markerHeight="{9*unit:.4f}" '
                          'viewBox="0 0 10 9" refX="10" refY="4.5" orient="auto">'
                          f'<path d="M0 0L10 4.5L0 9Z" fill="var(--{tone})"/></marker>')
    return '<defs>' + ''.join(pieces) + '</defs>' if pieces else ''


def figure(number, title, description, svg_content, width, height, *, lang="ja", min_font=None):
    """Fit diagram labels to 14–15 CSS pixels, using viewBox coordinates."""
    if min_font is None:
        min_font = width * 15 / 760
    if not all(isfinite(v) and v > 0 for v in (width, height, min_font)):
        raise ValueError("Invalid figure dimensions")
    if not isinstance(number, int) or number < 1:
        raise ValueError("Expected a positive figure number")
    label = ("図 " if lang.startswith("ja") else "Figure ") + str(number)
    title, description = escape(title), escape(description)
    ident = f"fig-{number}"
    font = min(min_font, width * 15 / 760)
    minimum = width * 14 / font
    if minimum > 760:
        raise ValueError("Reflow figure to fit 760px with labels at least 14px")
    return (f'<figure id="{ident}"><figcaption><span>{label}</span>{title}</figcaption>'
            f'<div class="pan" tabindex="0" aria-label="{label} {title}" style="--diagram-min:{min(760, minimum + 0.1):.3f}px;--diagram-font:{font:.5f}px">'
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" '
            f'aria-labelledby="{ident}-title {ident}-desc"><title id="{ident}-title">{title}</title>'
            f'<desc id="{ident}-desc">{description}</desc>{_markers(ident, width, svg_content)}{svg_content}</svg></div></figure>')


def document(title, body_html, *, lang="ja"):
    """body_html excludes the title. Pass trusted markup, not raw user input."""
    css = "\n".join((ASSETS / f).read_text(encoding="utf-8") for f in ("theme.css", "report.css"))
    # Inline the same Lucide mask used by the standalone stylesheet.
    check = (ASSETS / "lucide/check.svg").read_text(encoding="utf-8")
    css = css.replace('url("lucide/check.svg")', f'url("data:image/svg+xml,{quote(check)}")')
    js = (ASSETS / "report.js").read_text(encoding="utf-8")
    title = escape(title).replace("{", "&#123;")
    contents = "目次" if lang.startswith("ja") else "Contents"
    actions = (("minus", "縮小", "Zoom out"), ("plus", "拡大", "Zoom in"),
               ("expand", "画面に合わせる", "Fit to screen"), ("x", "閉じる", "Close"))
    controls = "".join(
        f'<button type="button" data-action="{icon}" aria-label="{jp if lang.startswith("ja") else en}">'
        f'{{{{lucide:{icon}}}}}</button>' for icon, jp, en in actions)
    return render(f'<!doctype html><html lang="{escape(lang)}"><head><meta charset="utf-8">'
                  '<meta name="viewport" content="width=device-width, initial-scale=1">'
                  f'<title>{title}</title><style>{css}</style></head><body class="tech">'
                  '<main class="report"><div class="toolbar" hidden>'
                  '<details class="toc" hidden><summary>{{lucide:menu}}'
                  f'{contents}<span class="current" aria-hidden="true"></span>'
                  '{{lucide:chevron-down}}</summary>'
                  f'<nav aria-label="{contents}"></nav></details>'
                  '<button type="button" class="switch" hidden>{{lucide:sun}}{{lucide:moon}}</button>'
                  '<template class="fold-icon">{{lucide:chevron-down}}</template></div>'
                  f'<header class="title-row"><h1>{title}</h1></header>{body_html}'
                  '<dialog class="media-viewer"><header><strong></strong>'
                  f'{controls}</header><div class="media-stage" tabindex="0"></div></dialog>'
                  f'</main><script>{js}</script></body></html>')
