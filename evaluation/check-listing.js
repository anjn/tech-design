// Executed in Chrome by check-listing.py. Keep the system clipboard untouched.
const blocks = [...document.querySelectorAll('.listing')];
const previews = [0, 0, 4, 2, 1, 0, 0, 0];
const source = blocks[0].querySelector('code').textContent;
const lines = source.replace(/\n$/, '').split('\n');
const check = (ok, message) => { if (!ok) throw Error(message); };
check(blocks.length === previews.length && lines.length === 7, 'fixture');
let copied;
Object.defineProperty(navigator, 'clipboard', {value: {writeText(text) { copied = text; }}});
for (const [i, block] of blocks.entries()) {
  const code = block.querySelector('code');
  const fold = block.querySelector('.fold');
  const n = previews[i];
  check(!!fold === !!n && code.textContent === source, 'source and button ' + i);
  block.querySelector('.wrap').click();
  check(block.classList.contains('wrapped'), 'wrap ' + i);
  copied = null;
  block.querySelector('.copy').click();
  check(copied === source, 'copy ' + i);
  if (!n) {
    check(!block.querySelector('.code-tail') && code.innerText === source, 'full ' + i);
    continue;
  }
  const preview = lines.slice(0, n).join('\n');
  check(code.innerText === preview && fold.textContent.trim() === '残り' + (7-n) + '行を表示', 'preview ' + i);
  fold.click();
  check(code.innerText === source && fold.getAttribute('aria-expanded') === 'true', 'expand ' + i);
  fold.click();
  check(code.innerText === preview && fold.getAttribute('aria-expanded') === 'false', 'collapse ' + i);
}
