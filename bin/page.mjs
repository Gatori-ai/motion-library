// Opens index.html in headless Chrome with a query and returns the JSON the page writes into <pre id="...">.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findChrome } from './chrome.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function chromeOrExit() {
  const chrome = findChrome();
  if (!chrome) {
    console.error('No Chrome, Edge, Chromium or Brave found. Install one, or set CHROME_PATH to its program file.');
    process.exit(2);
  }
  return chrome;
}

export function readPage(query, preId, { reducedMotion = false } = {}) {
  const chrome = chromeOrExit();
  const url = pathToFileURL(join(root, 'index.html')).href + '?' + query;
  const profile = mkdtempSync(join(tmpdir(), 'motion-library-'));
  try {
    const flags = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
      '--allow-file-access-from-files', '--window-size=1600,1200', '--user-data-dir=' + profile,
      '--virtual-time-budget=20000', '--dump-dom'];
    if (reducedMotion) flags.unshift('--force-prefers-reduced-motion');
    const dom = execFileSync(chrome, [...flags, url],
      { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'], timeout: 120000 });
    const all = [...dom.matchAll(new RegExp(`<pre id="${preId}">([\\s\\S]*?)</pre>`, 'g'))];
    if (!all.length) throw new Error(`the page wrote no ${preId} report (open index.html?${query} in Chrome and look at the console)`);
    const txt = all[all.length - 1][1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    return JSON.parse(txt);
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
}
