// Executed inside Chrome by check-media.py.
const q = s => document.querySelector(s);
const check = (ok, label) => { if (!ok) throw Error(label); };
const dialog = q('.media-viewer'), stage = q('.media-stage');
const click = action => dialog.querySelector('[data-action='+action+']').click();
function checkFit(initial, label) {
  for (const action of ['minus', 'expand']) {
    check(dialog.querySelector('[data-action='+action+']').disabled === initial, label+' '+action);
  }
}
const pan = q('#fig-1 .pan'), svg = pan.querySelector('svg');
check(document.querySelectorAll('[data-zoomable]').length === 3, 'exclude controls and links');
pan.focus();
pan.scrollIntoView({block:'center'});
const y = scrollY;
pan.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
check(dialog.open && stage.contains(svg), 'open via keyboard');
check(document.querySelectorAll('marker').length === 1, 'unique SVG marker');
const width = svg.getBoundingClientRect().width;
check(width > 0 && width <= innerWidth && stage.scrollWidth <= stage.clientWidth+1, 'fit');
checkFit(true, 'initial');
click('plus');
check(svg.getBoundingClientRect().width > width && stage.scrollWidth > stage.clientWidth, 'zoom');
checkFit(false, 'zoomed');
click('minus');
check(Math.abs(svg.getBoundingClientRect().width-width)<1,'reduce');
checkFit(true, 'reduced');
click('plus');
click('expand');
check(Math.abs(svg.getBoundingClientRect().width-width)<1,'fit again');
checkFit(true, 'reset');
click('x');
check(!dialog.open && pan.contains(svg) && document.activeElement===pan && Math.abs(scrollY-y)<2,'restore');
const img=q('img[alt=PNG]');
img.click();
await stage.querySelector('img').decode();
check(dialog.open && stage.querySelector('img').width > img.width,'enlarge PNG');
checkFit(true, 'reopened');
dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
check(!dialog.open && document.activeElement===img,'cancel');
const plain=q('svg[data-zoomable]:not(.pan svg)');
plain.querySelector('rect').dispatchEvent(new MouseEvent('click',{bubbles:true}));
check(dialog.open && plain.hasAttribute('viewBox'),'SVG without viewBox');
const point = (type,x,y) => dialog.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:y}));
point('pointerdown',innerWidth/2,innerHeight/2);
point('pointerup',1,1);
check(dialog.open,'drag from inside');
point('pointerdown',1,1);
point('pointerup',1,1);
check(!dialog.open && !plain.hasAttribute('viewBox'),'backdrop');
svg.dispatchEvent(new MouseEvent('click'));
window.dispatchEvent(new Event('beforeprint'));
check(!dialog.open && pan.contains(svg),'print original');
