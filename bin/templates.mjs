#!/usr/bin/env node
// Lists the templates, styles and talking-head placements, or prints one template's markup.
//   node bin/templates.mjs                     every template: id, name, what it does
//   node bin/templates.mjs title               one template's markup in both sizes
//   node bin/templates.mjs --styles            the styles, your own included
//   node bin/templates.mjs --places            the 9:16 talking-head placements
//   node bin/templates.mjs --json > all.json   everything, for a script
import { readPage } from './page.mjs';

const args = process.argv.slice(2);
const data = readPage('export', 'ml-export');
if (args.includes('--json')) { process.stdout.write(JSON.stringify(data, null, 1)); process.exit(0); }
if (args.includes('--styles')) { for (const s of data.styles) console.log(`${s.id.padEnd(16)} ${s.name}: ${s.from || ''}`); process.exit(0); }
if (args.includes('--places')) { for (const p of data.places) console.log(`${p.id.padEnd(8)} ${p.name}: ${p.desc}`); process.exit(0); }
const id = args.find((a) => !a.startsWith('--'));
if (id) {
  const t = data.templates.find((x) => x.id === id);
  if (!t) { console.error(`No template "${id}". Run node bin/templates.mjs for the list.`); process.exit(1); }
  console.log(`${t.id}: ${t.wide.name}${t.bleed ? ' (full-frame footage)' : ''}\n${t.wide.desc}\n\n16:9 markup:\n${t.wide.html}\n`);
  if (t.vertical.html !== t.wide.html) console.log(`9:16 markup (${t.vertical.name}):\n${t.vertical.html}\n`);
  else console.log('9:16 uses the same markup.');
  process.exit(0);
}
for (const t of data.templates) console.log(`${t.id.padEnd(22)} ${t.wide.name}: ${t.wide.desc}`);
console.log(`\n${data.templates.length} templates. node bin/templates.mjs <id> prints one.`);
