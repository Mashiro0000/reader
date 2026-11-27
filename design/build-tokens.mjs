// tokens.json -> tokens.css (CSS variables + Tailwind v4 @theme mapping).
// Run after any token change: node design/build-tokens.mjs
// Writes design/tokens.css and src/app/tokens.css.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const t = JSON.parse(readFileSync(join(here, 'tokens.json'), 'utf8'));

// Tailwind names: the "text" roles get short names so classes read text-ink / text-muted, not text-text-muted.
const twName = { text: 'ink', 'text-muted': 'muted' };

const root = [], theme = [];
for (const [k, v] of Object.entries(t.color)) {
  root.push(`  --${k}: ${v};`);
  theme.push(`  --color-${twName[k] ?? k}: var(--${k});`);
}
for (const [k, v] of Object.entries(t.font)) theme.push(`  --font-${k}: ${v};`);
for (const [k, v] of Object.entries(t.type)) {
  theme.push(`  --text-${k}: ${v.size}px;`, `  --text-${k}--line-height: ${v.line}px;`, `  --text-${k}--font-weight: ${v.weight};`);
}
for (const [k, v] of Object.entries(t.radius)) theme.push(`  --radius-${k}: ${v}px;`);
for (const [k, v] of Object.entries(t.shadow)) theme.push(`  --shadow-${k}: ${v};`);
theme.push(`  --ease-out: ${t.motion.ease};`);
root.push(`  --motion-fast: ${t.motion.fast};`, `  --motion-base: ${t.motion.base};`);
const L = t.layout;
theme.push(
  `  --spacing-sidebar: ${L.sidebar}px;`, `  --spacing-header: ${L.header}px;`, `  --spacing-player: ${L.player}px;`,
  `  --container-content: ${L['content-max']}px;`, `  --container-reading: ${L['reading-max']}px;`,
);

const css = `/* Generated from design/tokens.json by build-tokens.mjs. Do not edit by hand. */
:root {
${root.join('\n')}
}

@theme inline {
${theme.join('\n')}
}
`;

const outs = [join(here, 'tokens.css')];
const app = join(here, '..', 'src', 'app');
if (existsSync(app)) outs.push(join(app, 'tokens.css'));
for (const o of outs) writeFileSync(o, css);
console.log('wrote', outs.join(', '));
