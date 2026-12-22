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
    const download = block.querySelector('.download');
    if (download) {
      download.hidden = false;
      download.dataset.tip = ja ? 'ダウンロード' : 'Download';
      download.onclick = () => {
        const blob = new Blob([code.textContent], {type:'text/plain;charset=utf-8'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = download.dataset.filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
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
  function setupMediaViewer(dialog) {
    if (!dialog?.showModal) return;
    const stage = dialog.querySelector('.media-stage');
    const title = dialog.querySelector('strong');
    const button = name => dialog.querySelector('[data-action="' + name + '"]');
    const minus = button('minus'), plus = button('plus'), fit = button('expand');
    const fallback = ja ? '画像' : 'Image';
    for (const control of dialog.querySelectorAll('button')) {
      control.title = control.getAttribute('aria-label');
    }
    let source, placeholder, ratio, scale, trigger, savedViewBox;
    function resize(next = scale) {
      if (!dialog.open) return;
      scale = Math.max(1, Math.min(next, 8));
      const space = dialog.clientWidth - 24;
      const width = Math.min(space, (parseFloat(getComputedStyle(stage).maxHeight) - 24) * ratio);
      stage.style.setProperty('--media-width', width * scale + 'px');
      stage.style.setProperty('--media-height', width * scale / ratio + 'px');
      minus.disabled = scale <= 1;
      fit.disabled = minus.disabled;
      plus.disabled = scale >= 8;
    }
    function zoom(factor) {
      const x = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth;
      const y = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
      resize(scale * factor);
      stage.scrollLeft = x * stage.scrollWidth - stage.clientWidth / 2;
      stage.scrollTop = y * stage.scrollHeight - stage.clientHeight / 2;
    }
    function show(media, opener, name) {
      if (dialog.open) return;
      const box = media.getBoundingClientRect();
      if (!box.width || !box.height) return;
      source = media;
      trigger = opener;
      title.textContent = name;
      dialog.setAttribute('aria-label', name);
      if (source.localName === 'img') {
        const image = new Image();
        image.alt = source.alt;
        image.src = source.currentSrc || source.src;
        ratio = source.naturalWidth ? source.naturalWidth / source.naturalHeight : box.width / box.height;
        stage.append(image);
      } else {
        // Move, rather than duplicate, IDs used by markers, gradients and labels.
        const view = source.viewBox.baseVal;
        savedViewBox = source.getAttribute('viewBox');
        if (!view.width || !view.height) source.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
        ratio = view.width / view.height;
        const style = getComputedStyle(source);
        stage.classList.toggle('pan', !!source.closest('.pan'));
        stage.style.setProperty('--diagram-font', style.getPropertyValue('--diagram-font') || '15px');
        placeholder = document.createElement('span');
        Object.assign(placeholder.style, {display:style.display, width:box.width+'px', height:box.height+'px'});
        source.replaceWith(placeholder);
        stage.append(source);
      }
      dialog.showModal();
      resize(1);
      stage.scrollTo(0, 0);
      button('x').focus({preventScroll:true});
    }
    function restore() {
      if (!source) return;
      if (placeholder) {
        if (savedViewBox === null) source.removeAttribute('viewBox');
        else source.setAttribute('viewBox', savedViewBox);
        placeholder.replaceWith(source);
        placeholder = null;
      }
      stage.replaceChildren();
      stage.classList.remove('pan');
      source = null;
      trigger.focus({preventScroll:true});
    }
    function close() {
      dialog.close();
      restore();
    }
    minus.onclick = () => zoom(1/1.5);
    plus.onclick = () => zoom(1.5);
    fit.onclick = () => resize(1);
    button('x').onclick = close;
    dialog.oncancel = e => { e.preventDefault(); close(); };
    dialog.onclose = () => { if (!dialog.open) restore(); };
    function outside(e) {
      const r = dialog.getBoundingClientRect();
      return e.target === dialog && (e.clientX < r.left || e.clientX > r.right ||
        e.clientY < r.top || e.clientY > r.bottom);
    }
    let pressedOutside = false;
    dialog.onpointerdown = e => { pressedOutside = outside(e); };
    dialog.onpointerup = e => {
      if (pressedOutside && outside(e)) close();
      pressedOutside = false;
    };
    addEventListener('resize', () => resize());
    addEventListener('beforeprint', () => { if (dialog.open) close(); });
    for (const media of report.querySelectorAll('img,svg')) {
      if (media.closest('a,button,label,summary,dialog,.toolbar,.lucide,[aria-hidden="true"],[data-no-zoom],[role="button"],[role="link"]') ||
          media.ownerSVGElement || media.matches('[usemap],[onclick],[role="presentation"],[role="none"]') ||
          media.querySelector('a,[onclick],[role=button],[tabindex]')) continue;
      const figure = media.closest('figure');
      const name = media.closest('.pan')?.getAttribute('aria-label') ||
        figure?.querySelector('figcaption')?.textContent.trim() || media.alt ||
        media.getAttribute('aria-label') || media.querySelector('title')?.textContent || fallback;
      const opener = media.parentElement.matches('.pan') && media.parentElement.childElementCount === 1
        ? media.parentElement : media;
      media.dataset.zoomable = '';
      opener.tabIndex = 0;
      opener.setAttribute('role', 'button');
      opener.setAttribute('aria-haspopup', 'dialog');
      opener.setAttribute('aria-label', ja ? name + 'を拡大表示' : 'Enlarge ' + name);
      media.addEventListener('click', () => show(media, opener, name));
      opener.addEventListener('keydown', e => {
        if (e.target !== opener || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        show(media, opener, name);
      });
    }
  }
  setupMediaViewer(report.querySelector('.media-viewer'));
})();
