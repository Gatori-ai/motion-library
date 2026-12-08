#!/usr/bin/env node
// Where this person is in the process, and the next step. The agent reads it at the start of every session.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './page.mjs';

const S = (p) => join(root, 'studio', p);
const has = (p) => existsSync(S(p));
const read = (p) => (has(p) ? readFileSync(S(p), 'utf8') : '');
const mtime = (p) => (has(p) ? statSync(S(p)).mtimeMs : 0);

const styles = [...read('studio.js').matchAll(/\{\s*id\s*:\s*'([\w-]+)'/g)].map((m) => m[1]);
const styleIsExample = read('styles.css').includes('#f5c542') && styles.includes('my-brand');
const clipsJs = read('clips.js').replace(/\/\*[\s\S]*?\*\//g, '');
const templates = [...clipsJs.matchAll(/\bid\s*:\s*'([\w-]+)'/g)].map((m) => m[1]);
const picks = read('picks.md');
const keep = (picks.match(/^Keep:(.*)$/gm) || []).join(',').split(/[,\s]+/).filter((x) => x.includes('/')).map((x) => x.split('/').pop());
const cut = (picks.match(/^Cut:(.*)$/gm) || []).join(',').split(/[,\s]+/).filter((x) => x.includes('/')).map((x) => x.split('/').pop());
const rounds = (read('bank.md').match(/^## Round \d+/gm) || []).length;
const feedbackFresh = picks && mtime('picks.md') > mtime('clips.js');
const videos = has('videos') ? readdirSync(S('videos'), { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => ({ name: d.name, built: has(`videos/${d.name}/index.html`), rendered: has(`videos/${d.name}/renders/picture.mp4`) })) : [];

const out = {
  studio: has('studio.js'),
  interviewDone: read('brand.md').trim().length > 40,
  styles, styleIsStillTheExample: styleIsExample,
  templates: templates.length, rounds,
  feedbackSinceLastRound: !!feedbackFresh,
  kept: [...new Set(keep)].length, cut: [...new Set(cut)].length,
  footage: has('footage') ? readdirSync(S('footage')).filter((f) => /\.(mp4|mov|webm)$/i.test(f)) : [],
  videos,
};
out.next =
  !out.studio ? 'Setup: copy examples/studio to studio' :
  !out.interviewDone ? 'Step 1: the short interview, into studio/brand.md' :
  styleIsExample || !styles.length ? 'Step 2: their style, from their site' :
  templates.length === 0 ? 'Step 3: round 1, the first 12 templates' :
  !feedbackFresh ? `Step 4: feedback on round ${rounds || 1} (Keep, Cut and notes on the page, then Copy picks into studio/picks.md)` :
  templates.length < 100 ? `Step 5: round ${rounds + 1}, from their feedback (${templates.length} of 100 in the bank)` :
  !videos.some((v) => v.rendered) ? 'Step 6: their first video' :
  'The bank is full: take requests (a new video, a new template, a second style)';
console.log(JSON.stringify(out, null, 1));
