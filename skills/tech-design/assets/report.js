(() => {
  const root = document.documentElement;
  const ja = root.lang.startsWith('ja');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const toggle = document.querySelector('.report .switch');
  function applyTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    toggle.title = ja ? (dark ? 'ライトテーマに切り替え' : 'ダークテーマに切り替え')
                      : (dark ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.setAttribute('aria-label', toggle.title);
    toggle.hidden = false;
  }
  if (toggle) {
    applyTheme(system.matches);
    system.onchange = e => applyTheme(e.matches);
    toggle.onclick = () => {
      system.onchange = null;
      applyTheme(root.dataset.theme !== 'dark');
    };
  }
  const report = document.querySelector('main.report');
  const toolbar = report.querySelector('.toolbar');
  const toc = toolbar.querySelector('.toc');
  toolbar.hidden = false;
  const headings = [...report.querySelectorAll('h2,h3')];
  if (headings.length) {
    const nav = toc.querySelector('nav');
    const summary = toc.querySelector('summary');
    let section = 0;
    const links = headings.map((heading, i) => {
      if (!heading.id) {
        let id = 'section-' + (i + 1);
        while (document.getElementById(id)) id += '-';
        heading.id = id;
      }
      const link = document.createElement('a');
      link.href = '#' + encodeURIComponent(heading.id);
      link.className = heading.localName;
      if (heading.localName === 'h2') {
        const number = document.createElement('span');
        number.textContent = ++section;
        link.append(number);
      }
      link.append(heading.textContent.trim());
      link.onclick = () => {
        toc.open = false;
        for (let node = heading.parentElement; node !== report; node = node.parentElement) {
          if (node.localName === 'details') node.open = true;
        }
      };
      nav.append(link);
      return link;
    });
    toc.hidden = false;
    const title = report.querySelector('.title-row h1');
    const titleText = title.textContent.trim();
    const caption = toc.querySelector('.current');
    let current;
    function track() {
      const barBottom = toolbar.getBoundingClientRect().bottom;
      const text = title.getBoundingClientRect().bottom <= barBottom ? titleText : '';
      if (caption.textContent !== text) caption.textContent = text;
      const limit = barBottom + 48;
      let next = -1;
      const bottom = scrollY > 0 && innerHeight + scrollY >= root.scrollHeight - 2;
      for (let i = 0; i < headings.length; i++) {
        const heading = headings[i];
        if (!heading.getClientRects().length) continue;
        if (!bottom && heading.getBoundingClientRect().top > limit) break;
        next = i;
      }
      if (next === current) return;
      links[current]?.removeAttribute('aria-current');
      links[next]?.setAttribute('aria-current', 'location');
      current = next;
    }
    addEventListener('scroll', track, {passive:true});
    addEventListener('resize', track);
    addEventListener('load', track);
    report.addEventListener('toggle', track, true);
    track();
    toc.ontoggle = () => {
      if (toc.open) nav.scrollTop = links[current] ? links[current].offsetTop - nav.clientHeight / 2 : 0;
    };
    for (const event of ['click', 'focusin']) {
      document.addEventListener(event, e => { if (!toc.contains(e.target)) toc.open = false; });
    }
    toc.onkeydown = e => {
      if (e.key === 'Escape') { toc.open = false; summary.focus(); }
    };
  }

  function setupListing(block, index) {
    const code = block.querySelector('pre code');
    if (!code) return;
    const wrap = block.querySelector('.wrap');
    if (wrap) {
      wrap.hidden = false;
      wrap.setAttribute('aria-label', ja ? 'コードの折り返し' : 'Wrap lines');
      wrap.dataset.tip = ja ? '折り返す' : 'Wrap lines';
      wrap.onclick = () => {
        const on = block.classList.toggle('wrapped');
        wrap.setAttribute('aria-pressed', String(on));
        wrap.dataset.tip = on ? (ja ? '折り返しを解除' : 'Unwrap lines') : (ja ? '折り返す' : 'Wrap lines');
      };
    }
    const preview = Number(block.dataset.previewLines);
    if (!Number.isSafeInteger(preview) || preview < 1) return;
    // Split at the requested boundary without losing highlight spans or source text.
    const lines = code.textContent.replace(/\n$/, '').split('\n');
    if (lines.length <= preview) return;
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    let offset = lines.slice(0, preview).join('\n').length;
    let node = walker.nextNode();
    while (node && offset > node.length) {
      offset -= node.length;
      node = walker.nextNode();
    }
    if (!node) return;
    const range = document.createRange();
    range.setStart(node, offset);
    range.setEnd(code, code.childNodes.length);
    const tail = document.createElement('span');
    tail.className = 'code-tail';
    tail.id = 'code-tail-' + index;
    while (document.getElementById(tail.id)) tail.id += '-';
    tail.append(range.extractContents());
    code.append(tail);
    const fold = document.createElement('button');
    fold.type = 'button';
    fold.className = 'fold';
    fold.setAttribute('aria-controls', tail.id);
    const label = document.createElement('span');
    fold.append(toolbar.querySelector('.fold-icon').content.cloneNode(true), label);
    function setOpen(open) {
      block.classList.toggle('collapsed', !open);
      fold.setAttribute('aria-expanded', String(open));
      label.textContent = open ? (ja ? '折りたたむ' : 'Collapse')
        : (ja ? '残り' + (lines.length - preview) + '行を表示' : 'Show remaining lines (' + (lines.length - preview) + ')');
    }
    fold.onclick = () => {
      const open = block.classList.contains('collapsed');
      setOpen(open);
      if (!open && fold.getBoundingClientRect().top < toolbar.offsetHeight) {
        block.scrollIntoView({block:'start'});
      }
    };
    setOpen(false);
    block.append(fold);
  }
  report.querySelectorAll('.listing').forEach(setupListing);
  for (const button of document.querySelectorAll('.report .copy')) {
    const code = button.closest('.listing').querySelector('pre code');
    if (!code) continue;
    const label = button.getAttribute('aria-label');
    let timer;
    function reset() {
      button.classList.remove('done');
      button.dataset.tip = ja ? 'コピー' : 'Copy';
      button.setAttribute('aria-label', label);
    }
    reset();
    button.hidden = false;
    button.onclick = async () => {
      clearTimeout(timer);
      reset();
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.classList.add('done');
        button.dataset.tip = ja ? 'コピー済み' : 'Copied';
      } catch {
        button.closest('.listing').querySelector('.fold[aria-expanded="false"]')?.click();
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.dataset.tip = ja ? '選択しました。手動でコピーしてください' : 'Selected. Copy manually.';
      }
      button.setAttribute('aria-label', button.dataset.tip);
      timer = setTimeout(reset, 1800);
    };
  }
  // Measure unwrapped columns before sharing space. Never override explicit widths.
  function balanceColumns(table) {
    const first = table.rows[0];
    if (!first || table.querySelector('colgroup,[colspan],[rowspan],[width]') ||
        [...table.rows].some(row => row.cells.length !== first.cells.length ||
          [...row.cells].some(cell => cell.style.width))) return;
    const cells = [...first.cells];
    const data = cells.filter((_, i) =>
      ![...table.tBodies].some(body => body.rows[0]?.cells[i]?.matches('th[scope=row]')));
    if (data.length < 2) return;
    const wrapper = table.closest('.table-wrap') || table.parentElement;
    function fit() {
      table.classList.remove('balanced');
      const available = wrapper.clientWidth;
      if (!available) return;
      table.classList.add('measuring');
      const widths = cells.map(cell => cell.getBoundingClientRect().width);
      table.classList.remove('measuring');
      const headWidth = cells.reduce((sum, cell, i) => sum + (data.includes(cell) ? 0 : widths[i]), 0);
      const share = (available - headWidth) / data.length;
      if (cells.some((cell, i) => data.includes(cell) && widths[i] > share)) return;
      cells.forEach((cell, i) => cell.style.setProperty('--column-width',
        (data.includes(cell) ? share : widths[i]) + 'px'));
      table.classList.add('balanced');
    }
    let lastWidth;
    new ResizeObserver(() => {
      if (lastWidth === wrapper.clientWidth) return;
      lastWidth = wrapper.clientWidth;
      fit();
    }).observe(wrapper);
    document.fonts.ready.then(fit);
  }
  document.querySelectorAll('.report table').forEach(balanceColumns);
})();
