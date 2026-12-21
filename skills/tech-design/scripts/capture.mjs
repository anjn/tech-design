#!/usr/bin/env node
// Offline screenshots via Chrome DevTools Protocol. No npm dependencies.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const profiles = {
  light: [1280, 900, 'light'],
  dark: [1280, 900, 'dark'],
  mobile: [390, 844, 'light'],
  desktop: [1920, 1080, 'light'],
};
const demos = [];
for (const [w,h] of [[1920,1080],[2560,1440],[1920,1200]]) {
  for (const theme of ['light','dark']) {
    const key = w+'x'+h+'-'+theme;
    demos.push(key);
    profiles[key] = [w,h,theme];
  }
}
const usage = 'node capture.mjs report.html [--out preview] [--profile light|dark|mobile|desktop|demo|all] [--setup state.js] [--browser PATH]';

async function findBrowser(explicit) {
  if (explicit) return explicit;
  const names = process.platform === 'win32' ? ['chrome.exe', 'msedge.exe'] :
    ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'];
  const paths = (process.env.PATH || '').split(delimiter).filter(Boolean)
    .flatMap(dir => names.map(name => resolve(dir, name)));
  if (process.platform === 'darwin') paths.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium');
  if (process.platform === 'win32') {
    for (const dir of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]) {
      if (dir) paths.push(join(dir, 'Google/Chrome/Application/chrome.exe'), join(dir, 'Microsoft/Edge/Application/msedge.exe'));
    }
  }
  for (const path of paths) {
    try { await access(path, constants.X_OK); return path; } catch { /* next candidate */ }
  }
  throw Error('Chrome/Chromium not found. Specify --browser PATH or CHROME_PATH.');
}

// Chrome reads null-delimited JSON on fd 3 and replies on fd 4.
function connect(child) {
  const input = child.stdio[3], output = child.stdio[4];
  let serial = 0, buffer = '', failure;
  const pending = new Map();
  function fail(error) {
    failure = error;
    for (const task of pending.values()) task.reject(error);
    pending.clear();
  }
  child.on('error', fail);
  child.on('exit', (code,signal) => fail(Error('Chrome exited: ' + (signal || code))));
  input.on('error', fail);
  output.on('error', fail);
  output.setEncoding('utf8');
  output.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\0')) !== -1) {
      const msg = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const task = pending.get(msg.id);
      if (!task) continue;
      pending.delete(msg.id);
      if (msg.error) task.reject(Error(task.method + ': ' + msg.error.message));
      else task.resolve(msg.result);
    }
  });
  return (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (failure) return reject(failure);
    const id = ++serial;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(Error('Timeout: ' + method));
    }, 30000);
    pending.set(id, {method, resolve: value => {clearTimeout(timer); resolve(value);},
      reject: error => {clearTimeout(timer); reject(error);}});
    input.write(JSON.stringify({id, method, params, sessionId}) + '\0');
  });
}

// Evaluated in the rendered page, after fonts and images have settled.
function measure() {
  const root = document.documentElement;
  const items = [];
  function layerWarnings(svg) {
    const issues = [];
    const order = ['background','grid','connection','node','label'];
    let last = -1;
    for (const group of svg.querySelectorAll(':scope > g[data-layer]')) {
      const rank = order.indexOf(group.dataset.layer);
      if (rank < 0 || rank <= last) issues.push('Unexpected layer order: ' + group.dataset.layer);
      last = rank;
    }
    // Also check older ungrouped diagrams for tall dashed lines under opaque rectangles.
    const lines = [];
    for (const shape of svg.querySelectorAll('path,line,rect')) {
      if (shape.closest('defs,marker,clipPath,mask,pattern,symbol')) continue;
      const style = getComputedStyle(shape);
      const r = shape.getBoundingClientRect();
      if (!r.height || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      if (shape.matches('path,line')) {
        if (shape.matches('.lifeline') || (r.width < 1 && r.height > 60 &&
            style.strokeDasharray !== 'none' && style.stroke !== 'none')) lines.push(r);
        continue;
      }
      if (style.fill === 'none' || !style.fill.startsWith('rgb(') ||
          Number(style.fillOpacity) < 1 || Number(style.opacity) < 1) continue;
      for (const line of lines) {
        const overlap = Math.min(r.bottom,line.bottom) - Math.max(r.top,line.top);
        if (line.left > r.left && line.left < r.right && overlap > 10) {
          issues.push('Possible covered lifeline at x=' + Math.round(line.left - svg.getBoundingClientRect().left)
            + 'px, overlap=' + Math.round(overlap) + 'px');
        }
      }
    }
    return issues;
  }
  for (const el of document.querySelectorAll('figure,table,svg,img')) {
    if (el !== root && el.matches('svg,img') && (el.closest('figure,button,summary,table') ||
        el.matches('.lucide') || el.getBoundingClientRect().width < 96)) continue;
    if (el.matches('table') && el.closest('figure')) continue;
    const box = el.closest('.table-wrap,.pan') || el;
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const x = Math.max(0, Math.floor(r.left) - 8);
    const y = Math.max(0, Math.floor(r.top) - 8);
    const width = Math.min(root.clientWidth, Math.ceil(r.right) + 8) - x;
    if (width <= 0) continue;
    const label = el.querySelector('figcaption,caption,title')?.innerText || el.querySelector('title')?.textContent || el.getAttribute('alt') || '';
    const diagrams = el.matches('svg') ? [el] : [...el.querySelectorAll('svg:not(.lucide)')];
    const warnings = diagrams.flatMap(layerWarnings);
    items.push({warnings, type:el.matches('table') ? 'table' : 'figure', label,
      clip:{x,y,width,height:Math.min(root.scrollHeight,Math.ceil(r.bottom)+8)-y}});
  }
  return {theme:root.dataset.theme || null, scrollWidth:root.scrollWidth,
    clientWidth:root.clientWidth, height:root.scrollHeight, items};
}

// Inventory rendered DOM and SVG text. Canvas labels need a visual check.
function textStyles() {
  const groups = new Map();
  const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.trim();
    const el = walker.currentNode.parentElement;
    if (!text || !el || !el.getClientRects().length) continue;
    const css = getComputedStyle(el);
    if (css.visibility !== 'visible') continue;
    let size = parseFloat(css.fontSize);
    if (el instanceof SVGGraphicsElement) {
      const m = el.getScreenCTM();
      if (m) size *= Math.hypot(m.c,m.d);
    }
    const key = Number(size.toFixed(1))+'px / '+css.fontWeight;
    if (!groups.has(key)) groups.set(key,[]);
    const examples = groups.get(key);
    if (examples.length < 3) examples.push(text.slice(0,30));
  }
  return Object.fromEntries(groups);
}

// Flag internal overflow even if the page has no scrollbars.
function checkLayout() {
  const issues = [];
  const scrollable = /^(auto|scroll)$/;
  for (const el of document.querySelectorAll('body,body *')) {
    if (!(el instanceof HTMLElement) || !el.clientWidth || !el.clientHeight ||
        el.matches('input,select,textarea,canvas,script,style')) continue;
    const css = getComputedStyle(el);
    // Intentionally clipped, screen-reader-only input labels have no visual box.
    if (el.matches('.sr-only') && el.clientWidth<=1 && el.clientHeight<=1 &&
        css.position==='absolute' && css.overflow==='hidden') continue;
    const dx = el.scrollWidth - el.clientWidth;
    const dy = el.scrollHeight - el.clientHeight;
    if ((dx > 2 && !scrollable.test(css.overflowX)) ||
        (dy > 2 && !scrollable.test(css.overflowY))) {
      issues.push({element:el.localName, id:el.id, classes:el.className, dx, dy});
    }
  }
  return issues;
}

async function capture(send, url, out, name, setup) {
  const [width,height,scheme] = profiles[name];
  const {targetId} = await send('Target.createTarget', {url:'about:blank'});
  const {sessionId} = await send('Target.attachToTarget', {targetId,flatten:true});
  const call = (method,params) => send(method,params,sessionId);
  async function evaluate(expression) {
    const response = await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if (response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description || 'Page evaluation failed');
    return response.result.value;
  }
  await call('Network.enable');
  await call('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']});
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:scheme}]});
  const nav = await call('Page.navigate',{url});
  if (nav.errorText) throw Error(nav.errorText);
  for (let i=0; i<150; i++) {
    if (await evaluate('location.href !== "about:blank" && document.readyState === "complete"')) break;
    if (i === 149) throw Error('Page load timed out');
    await new Promise(resolve => setTimeout(resolve,100));
  }
  await evaluate(`(async()=>{
    document.documentElement.dataset.theme=${JSON.stringify(scheme)};
    await Promise.allSettled([...document.images].map(img=>{img.loading='eager';return img.decode()}));
    if (document.fonts) await document.fonts.ready;
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  })()`);
  if (setup) await evaluate('(async()=>{'+setup+'\n})()');
  if (demos.includes(name)) await evaluate('new Promise(done=>setTimeout(done,300))');
  const meta = await evaluate('('+measure.toString()+')()');
  if (demos.includes(name)) {
    meta.textStyles = await evaluate('('+textStyles.toString()+')()');
    meta.layoutWarnings = await evaluate('('+checkLayout.toString()+')()');
    if (meta.height > height || meta.scrollWidth > width) console.warn(name,'page overflow');
    if (meta.layoutWarnings.length) console.warn(name,'possible internal overflow',meta.layoutWarnings.slice(0,8));
  }
  const dir = join(out,name);
  await mkdir(dir,{recursive:true});
  async function png(stem,rect) {
    const files = [];
    for (let dy=0;dy<rect.height;dy+=8000) {
      const clip = {...rect,y:rect.y+dy,height:Math.min(8000,rect.height-dy),scale:1};
      const suffix = rect.height > 8000 ? '-' + String(files.length+1).padStart(2,'0') : '';
      const file = stem+suffix+'.png';
      const {data} = await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});
      await writeFile(join(dir,file),Buffer.from(data,'base64'));
      files.push(file);
    }
    return files;
  }
  meta.viewport = {width,height};
  meta.overview = await png('overview',{x:0,y:0,width,height});
  meta.full = await png('full',{x:0,y:0,width,height:meta.height});
  const counts = {figure:0,table:0};
  for (const item of meta.items) {
    const index = String(++counts[item.type]).padStart(2,'0');
    item.files = await png(item.type+'-'+index,item.clip);
    for (const warning of item.warnings) console.warn(name, item.files[0], warning);
  }
  await send('Target.closeTarget',{targetId});
  console.log(name, counts, meta.scrollWidth>meta.clientWidth ? 'horizontal overflow' : 'captured');
  return meta;
}

async function main() {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{
    out:{type:'string',default:'preview'},browser:{type:'string'},
    setup:{type:'string'},profile:{type:'string',default:'all'},help:{type:'boolean',short:'h'},
  }});
  if (values.help) return console.log(usage);
  if (positionals.length!==1 || !['all','demo',...Object.keys(profiles)].includes(values.profile)) throw Error(usage);
  const setup = values.setup ? await readFile(values.setup,'utf8') : '';
  const url = pathToFileURL(await realpath(positionals[0])).href;
  const browser = await findBrowser(values.browser || process.env.CHROME_PATH);
  const out = resolve(values.out);
  const dir = await mkdtemp(join(tmpdir(),'tech-design-'));
  const child = spawn(browser,['--headless','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-extensions','--remote-debugging-pipe',
    '--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']});
  let log = '';
  child.stderr.on('data',data=>{log=(log+data).slice(-1200);});
  const send = connect(child);
  try {
    const manifest = {};
    for (const name of values.profile==='demo'?demos:values.profile==='all'?['light','dark','mobile']:[values.profile]) {
      manifest[name] = await capture(send,url,out,name,setup);
    }
    await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    console.log(out);
  } catch (error) {
    if (log) console.error(log);
    throw error;
  } finally {
    if (child.pid && child.exitCode===null && !child.signalCode) {
      const exited = once(child,'exit');
      const timer = setTimeout(()=>child.kill('SIGKILL'),3000);
      send('Browser.close').catch(()=>{});
      await exited;
      clearTimeout(timer);
    }
    await rm(dir,{recursive:true,force:true,maxRetries:3});
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
