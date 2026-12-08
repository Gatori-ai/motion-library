#!/usr/bin/env node
// Turns a plan into a HyperFrames composition you can preview and render to MP4.
//   node video/build.mjs studio/videos/<name>/plan.json
// Writes index.html, meta.json and hyperframes.json into the plan's folder, with the Motion Library's own CSS
// and template markup inside, so the video looks exactly like the page. docs/MAKE-A-VIDEO.md has the plan format.
import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve, relative, basename } from 'node:path';
import { readPage, root } from '../bin/page.mjs';

const planPath = process.argv[2];
if (!planPath) { console.error('Usage: node video/build.mjs studio/videos/<name>/plan.json'); process.exit(1); }
const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const out = dirname(resolve(planPath));
const fail = (m) => { console.error('plan.json: ' + m); process.exit(1); };

const size = plan.size === 'vertical' ? 'vertical' : plan.size === 'wide' ? 'wide' : fail('size must be "wide" or "vertical"');
const FW = size === 'wide' ? 1280 : 720, FH = size === 'wide' ? 720 : 1280, K = 1.5;   // the page frame, drawn at 1.5x
const W = FW * K, H = FH * K;
const fps = plan.fps || 30;
if (!Array.isArray(plan.scenes) || !plan.scenes.length) fail('needs at least one scene');

const lib = readPage('export', 'ml-export');
const style = plan.style || lib.styles[0].id;
if (!lib.styles.some((s) => s.id === style)) fail(`no style "${style}". The page has: ${lib.styles.map((s) => s.id).join(', ')}`);
const th = plan.talkingHead || null;
const place = th ? (th.place || 'blend') : null;
if (th && size === 'vertical' && !lib.places.some((p) => p.id === place)) fail(`no placement "${place}". Choose one of: ${lib.places.map((p) => p.id).join(', ')}`);

// scenes: in order, each runs until the next one starts; the last runs to the end
const scenes = plan.scenes.map((s, i) => ({ ...s, i })).sort((a, b) => a.start - b.start);
const duration = plan.duration || fail('needs "duration" in seconds');
scenes.forEach((s, i) => { s.end = i + 1 < scenes.length ? scenes[i + 1].start : duration; if (!(s.end > s.start)) fail(`scene ${i + 1} has no time to run`); });

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function markup(s, n) {
  if (s.html) return s.html;
  const t = lib.templates.find((x) => x.id === s.template);
  if (!t) fail(`scene ${n}: no template "${s.template}" (node bin/templates.mjs lists them)`);
  let h = t[size].html;
  for (const [from, to] of Object.entries(s.text || {})) {
    if (!h.includes(from)) fail(`scene ${n} (${s.template}): the text "${from}" is not in the template. node bin/templates.mjs ${s.template} shows its words.`);
    h = h.split(from).join(to);
  }
  return h;
}

// the page's CSS and your studio CSS (styles, then templates), as the page loads them
const page = readFileSync(join(root, 'index.html'), 'utf8');
const pageCss = page.match(/<style>([\s\S]*?)<\/style>/)[1];
const fontLink = (page.match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com[^"]+)"/) || [])[1];
const css = [pageCss];
for (const f of ['studio/styles.css', 'studio/clips.css']) if (existsSync(join(root, f))) css.push(readFileSync(join(root, f), 'utf8'));
const studioJs = existsSync(join(root, 'studio/studio.js')) ? readFileSync(join(root, 'studio/studio.js'), 'utf8') : '';
const fitJs = page.slice(page.indexOf('function sideText('), page.indexOf('function fitAll()'));

// files the composition plays: copied next to it, so the folder renders on its own
mkdirSync(join(out, 'assets'), { recursive: true });
function asset(p, what) {
  const src = resolve(dirname(resolve(planPath)), p);
  if (!existsSync(src)) fail(`${what} not found: ${p} (paths are relative to plan.json)`);
  const name = basename(src);
  copyFileSync(src, join(out, 'assets', name));
  return 'assets/' + name;
}
copyFileSync(join(root, 'assets/living/living-backgrounds.js'), join(out, 'assets/living-backgrounds.js'));
const bg = plan.background === undefined ? { scene: 'lake' } : plan.background;
// a picture scene loads its picture file; it sits beside the engine and is loaded up front
const picture = bg && existsSync(join(root, 'assets/living/pictures', (bg.scene || '') + '.js'));
if (picture) {
  mkdirSync(join(out, 'assets/pictures'), { recursive: true });
  copyFileSync(join(root, 'assets/living/pictures', bg.scene + '.js'), join(out, 'assets/pictures', bg.scene + '.js'));
}

let track = 10;
const camVideo = th ? asset(th.video, 'talkingHead.video') : null;
const scenesHtml = scenes.map((s, n) => {
  const dur = s.end - s.start;
  let h = markup(s, n + 1);
  // the template's own exit (.c fades over .45 s) ends where the next scene starts; the last scene holds
  const exit = n + 1 === scenes.length ? 'animation:none' : `animation-delay:${(dur - 0.45).toFixed(3)}s`;
  h = h.replace(/<div class="c( |")/, (m, q) => `<div style="${exit}" class="c${q}`);
  return `<div class="clip scn" data-start="${s.start.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="${track++}">` +
    `<div class="stage play${th ? ' cam-on' : ''}" data-style="${style}"${th ? ` data-cam="${place}"` : ''}>${h}</div></div>`;
}).join('\n');

const caps = (plan.captions || []).map((c, i) =>
  `<div class="cg clip" data-start="${(+c.start).toFixed(3)}" data-duration="${(c.end - c.start).toFixed(3)}" data-track-index="${track++}"><span>${esc(c.text)}</span></div>`).join('\n');

const P = lib.places.find((p) => p.id === place) || { s: 1, ty: 0 };
const box = size === 'wide' ? (th ? [.06, .15, .7, .85] : [.08, .12, .92, .88]) : (th ? [.08, .1, .92, .58] : [.08, .12, .92, .8]);
const lbgOpts = bg ? { W: FW, H: FH, q: 2, mode: bg.mode || 'ascii', cell: bg.cell || 7, strength: bg.strength ?? .6, tint: bg.tint ?? true,
  speed: bg.speed ?? 1, quiet: bg.quiet ?? .65, box, scene: bg.scene } : null;

const doc = `<!doctype html>
<html lang="en" data-size="${size}"><head><meta charset="UTF-8"><meta name="viewport" content="width=${W}, height=${H}">
<title>${esc(plan.title || basename(out))}</title>
${fontLink ? `<link rel="stylesheet" href="${fontLink}">` : ''}
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
<script>${studioJs}</script>
<script src="assets/living-backgrounds.js"></script>
${picture ? `<script src="assets/pictures/${bg.scene}.js"></script>` : ''}
<style>${css.join('\n')}
/* ---------- the video (video/build.mjs) ---------- */
html,body{margin:0;padding:0;width:${W}px;height:${H}px;overflow:hidden;background:#000}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden}
#root .stage{--s:${K}}
.bgst{z-index:0}
.camst{z-index:2;background:transparent}
.camst::before,.camst::after{display:none}
.scn{position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:3;pointer-events:none}
.scn .stage{background:transparent}
.scn .stage::before,.scn .stage::after,.scn .cam{display:none}
.cg{position:absolute;left:${size === 'wide' ? 240 : 90}px;right:${size === 'wide' ? 240 : 90}px;top:${size === 'wide' ? H - 200 : (th ? Math.round(H * .5) : H - 520)}px;z-index:5;
  display:flex;justify-content:center;text-align:center}
.cg span{font:700 ${size === 'wide' ? 52 : 58}px/1.18 var(--f-b,sans-serif);letter-spacing:-.02em;color:#fff;text-wrap:balance;
  text-shadow:0 2px 14px rgba(0,0,0,.9),0 0 3px rgba(0,0,0,.8)}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${duration.toFixed(3)}" data-width="${W}" data-height="${H}">
<div class="stage bgst${bg ? ' lbg-on' : ''}" data-style="${style}">${bg ? '<canvas class="lbg" id="lbg"></canvas>' : ''}</div>
${th ? `<div class="stage camst cam-on" data-style="${style}" data-cam="${place}"><div class="cam"><video id="face" src="${camVideo}" data-start="0" data-duration="${duration.toFixed(3)}" data-media-start="${th.from || 0}" data-track-index="1" muted playsinline></video></div></div>` : ''}
${scenesHtml}
${caps}
</div>
<script>
${fitJs}
(function(){
  /* HyperFrames 0.9 seeks each CSS animation from the start of the clip it sits in, so a template's own delays
     work as written inside its scene (0.7 seeked from time 0 and needed the scene start added) */
  [].forEach.call(document.querySelectorAll('.scn'),function(sc){
    var t0=+sc.dataset.start;
    /* counters follow the seek time */
    [].forEach.call(sc.querySelectorAll('.count'),function(el){el.dataset.abs=t0+(+el.dataset.at||0)+.25;});
  });
  var counts=[].slice.call(document.querySelectorAll('.count')).map(function(el){return {el:el,to:+el.dataset.to,at:+el.dataset.abs,d:+el.dataset.dec||0,pre:el.dataset.pre||'',suf:el.dataset.suf||''};});
  function paintCounts(t){counts.forEach(function(c){var p=Math.min(1,Math.max(0,(t-c.at)/1.1));var v=c.to*(1-Math.pow(1-p,3));v=c.d?+v.toFixed(c.d):Math.round(v);c.el.textContent=c.pre+v.toLocaleString('en-US',{minimumFractionDigits:c.d,maximumFractionDigits:c.d})+c.suf;});}
  /* the living background: the engine's own draw, its clock set from the seek time */
  var LB=null,cv=document.getElementById('lbg');
  if(cv&&window.LivingBG&&LivingBG.supported()){
    var cs=getComputedStyle(document.querySelector('.bgst')),o=${JSON.stringify(lbgOpts)};
    o.bg=cs.getPropertyValue('--bgc')||'#000';o.ink=cs.getPropertyValue('--ink')||'#fff';o.acc=cs.getPropertyValue('--acc')||'#fff';
    LB=LivingBG.create(cv,o);
  }
  function paintBg(t){if(LB){LB.lt=t;LB.st=t;LB.draw(t);}}
  function paint(t){paintCounts(t);paintBg(t);}
  window.addEventListener('hf-seek',function(e){paint(e.detail.time);});
  function build(){
    /* the headline rule, measured with every scene shown */
    [].forEach.call(document.querySelectorAll('.scn'),function(el){
      var prev=el.getAttribute('style');el.style.display='block';el.style.visibility='visible';el.style.opacity='1';
      fitHeads(el.querySelector('.stage'));
      if(prev===null){el.removeAttribute('style');}else{el.setAttribute('style',prev);}
    });
    paint(0);
    var tl=gsap.timeline({paused:true});
    tl.set({},{},${duration.toFixed(3)});
    window.__timelines=window.__timelines||{};window.__timelines['main']=tl;
  }
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(build);}else{build();}
})();
</script>
</body></html>
`;
const ascii = doc.replace(/[\u0080-￿]/g, (c) => `&#${c.charCodeAt(0)};`);
writeFileSync(join(out, 'index.html'), ascii);
writeFileSync(join(out, 'meta.json'), JSON.stringify({ id: basename(out), name: basename(out), width: W, height: H, fps }, null, 1) + '\n');
writeFileSync(join(out, 'hyperframes.json'), JSON.stringify({ paths: { blocks: 'compositions', components: 'compositions/components', assets: 'assets' } }, null, 1) + '\n');
const rel = relative(process.cwd(), out) || '.';
console.log(`Wrote ${rel}/index.html: ${size} ${W}x${H}, ${duration}s, ${scenes.length} scenes, style ${style}${th ? ', talking head ' + place : ''}${bg ? ', background ' + bg.scene : ''}.`);
console.log(`Check frames:  cd "${rel}" && npx --yes hyperframes@0.9.79 snapshot . --at ${scenes.slice(0, 3).map((s) => (s.start + Math.min(2.5, (s.end - s.start) * .8)).toFixed(1)).join(',')}`);
console.log(`Render:        cd "${rel}" && npx --yes hyperframes@0.9.79 render --output renders/picture.mp4`);
if (th) console.log(`Add the sound: ffmpeg -i renders/picture.mp4 -ss ${th.from || 0} -i "${camVideo}" -map 0:v -map 1:a -c:v copy -c:a aac -shortest ${basename(out)}.mp4`);
