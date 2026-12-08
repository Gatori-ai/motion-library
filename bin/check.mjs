#!/usr/bin/env node
// Layout check for every template, in headless Chrome, on each template's final frame.
//   node bin/check.mjs                         both sizes, every style
//   node bin/check.mjs --size vertical --style my-brand --only title,stat
//   node bin/check.mjs --size vertical --cam blend   with the talking head in one 9:16 placement
//   node bin/check.mjs --cam all                    with the talking head in every placement (and the 16:9 window)
// Finds text outside the frame, text inside the 9:16 safe zones and text boxes that overlap.
// Exits 1 when it finds a problem, so an agent can loop until it passes.
import { readPage } from './page.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './page.mjs';

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };

// the placements, read from the page so the list never drifts
const PLACES = [...readFileSync(join(root, 'index.html'), 'utf8').matchAll(/\{id:'([a-z]+)',name:'[^']+',s:/g)].map((m) => m[1]);
const camArg = opt('cam');
if (camArg && camArg !== 'all' && !PLACES.includes(camArg)) {
  console.error(`No placement "${camArg}". Use one of: ${PLACES.join(', ')}, or all.`);
  process.exit(2);
}

function run(size, style, cam) {
  const q = ['check', 'size=' + size];
  if (style) q.push('style=' + style);
  if (cam) q.push('cam=' + cam);
  if (opt('only')) q.push('only=' + opt('only'));
  return readPage(q.join('&'), 'ml-check', { reducedMotion: true });
}

const sizes = opt('size') ? [opt('size')] : ['wide', 'vertical'];
// the style list comes from the page itself, so a style added in studio/ is checked too
const styles = opt('style') ? [opt('style')] : run('wide', null).styles;
let bad = 0;
for (const size of sizes) {
  // in 16:9 the talking head is one window, so every placement checks the same layout there
  const cams = !camArg ? [null] : camArg !== 'all' ? [camArg] : size === 'wide' ? [PLACES[0]] : PLACES;
  for (const style of styles) for (const cam of cams) {
    const r = run(size, style, cam);
    if (r.style !== style) { console.log(`${size} / ${style}: no such style (the page has ${r.styles.join(', ')})`); bad++; continue; }
    const head = `${size} / ${r.style}${r.cam ? (size === 'wide' ? ' / talking head window' : ' / talking head ' + r.cam) : ''}: ${r.templates} templates`;
    if (!r.problems.length) { console.log(`${head}, no problems`); continue; }
    console.log(`${head}, ${r.problems.length} with problems`);
    for (const p of r.problems) {
      bad++;
      console.log(`  ${size}/${r.style}/${p.id} (${p.name})`);
      for (const f of p.findings) console.log(`    - ${f}`);
    }
  }
}
process.exit(bad ? 1 : 0);
