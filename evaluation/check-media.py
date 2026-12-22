"""Run the image viewer regression test with python3 evaluation/check-media.py."""
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

scripts = Path(__file__).resolve().parents[1] / "skills/tech-design/scripts"
sys.path.insert(0, str(scripts))
from report import arrow, document, figure

png = ('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwC'
       'AAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=')
body = '<h2>画像</h2><p style="height:100vh">本文</p>'
body += figure(1, '経路', '左から右', arrow(1, 'M30 90 H680'), 720, 180)
body += f'<p><img src="{png}" width="90" alt="PNG"></p>'
body += f'<a href="#fig-1"><img src="{png}" alt="図に戻る"></a>'
body += '<svg width="100" height="50"><title>SVG</title><rect width="100" height="50"/></svg>'
body += '<svg data-no-zoom width="100" height="50"></svg>'
body += '<p style="height:100vh">末尾</p>'
with TemporaryDirectory() as directory:
    page = Path(directory) / 'report.html'
    page.write_text(document('拡大テスト', body), encoding='utf-8')
    run(['node', str(scripts / 'capture.mjs'), str(page),
         '--setup', str(Path(__file__).with_suffix('.js').resolve()),
         '--out', str(page.parent / 'screens')], check=True)
