"""Dependency-free, conservative token colouring for report excerpts."""
import re
from html import escape

_WORDS = frozenset("""
async await def class return yield import from as in if else elif try except finally
for while break continue pass with lambda and or not is raise assert global nonlocal del
const let var function new export default switch case throw catch typeof this public
private static void int float double string bool fn struct enum match mut use impl pub
func range package interface type echo do then fi done end local
select where order by group having join on insert update into values create table limit
""".split())
_CONSTANTS = {'true', 'false', 'null', 'none', 'undefined', 'nil'}
_TOKEN = re.compile(
    r"""(?P<str>'''[\s\S]*?'''|"{3}[\s\S]*?"{3}|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\x60(?:\\.|[^\x60\\])*\x60)"""
    r"|(?P<comment>/\*[\s\S]*?\*/|//[^\n]*|\#[^\n]*|--[ \t][^\n]*)"
    r"|(?P<number>\b(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)"
    r"|(?P<word>\b[A-Za-z_]\w*\b)"
)
_HTTP = re.compile(r"^(?:(?P<kw>[A-Z]+)(?= )|(?P<literal>[\w-]+)(?=:)|(?P<str>HTTP/[\d.]+))", re.M)


def basic_highlight(source, language):
    """Return escaped HTML. Never change the source text or execute it."""
    lang = language.casefold()
    pattern = _HTTP if lang in {'http', 'https'} else _TOKEN
    parts, start = [], 0
    for match in pattern.finditer(source):
        parts.append(escape(source[start:match.start()]))
        token, cls = match[0], match.lastgroup
        if cls == 'number':
            cls = 'literal'
        elif cls == 'word':
            word = token.lower() if lang == 'sql' else token
            if word in _WORDS:
                cls = 'kw'
            elif token.lower() in _CONSTANTS or source.startswith('(', match.end()):
                cls = 'literal'
            else:
                cls = None
        value = escape(token)
        parts.append(f'<span class="{cls}">{value}</span>' if cls else value)
        start = match.end()
    parts.append(escape(source[start:]))
    return ''.join(parts)
