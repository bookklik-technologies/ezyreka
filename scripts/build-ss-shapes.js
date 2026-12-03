// Generates src/core/senangstart-shapes.js from @bookklik/senangstart-shapes.
//
// Run with: npm run build:ss-shapes
//
// The "solid" variant of each shape converts to a single filled path: Ezyreka
// redraws shapes with its own fill/stroke, so the flat silhouette is the
// geometry that survives. Shapes published only as a "tonal" variant (layers
// of one color at different opacities) convert to opacity layers instead.
// Stroke-drawn assets (outline silhouettes with no fill) cannot be filled, so
// the generator skips them instead of shipping invisible geometry.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PKG = fileURLToPath(new URL('../node_modules/@bookklik/senangstart-shapes/dist/', import.meta.url));
const OUT = fileURLToPath(new URL('../src/core/senangstart-shapes.js', import.meta.url));

// Duplicate built-in panel entries or assets that cannot be expressed as a
// single filled 0-100 path.
const SKIP_SLUGS = new Set([
  'square', // duplicates the built-in Square primitive
  'diamond', // duplicates the built-in Diamond primitive
  'circle', // duplicates the built-in Circle primitive
  'disc-over-bowl', // 103-wide viewBox; would overflow the element box
]);

const catalog = JSON.parse(readFileSync(`${PKG}catalog.json`, 'utf8'));
const svgDir = `${PKG}svg/`;
const files = new Set(readdirSync(svgDir).filter((f) => f.endsWith('.svg')));

// Largest amount by which any scalar in a path extends outside 0-100. Fine
// for a rough clip test: arc flags and rotations are 0/1, radii stay within
// the box, and only true coordinate overshoot can exceed it.
const overshoot = (d) => {
  let max = 0;
  for (const n of d.match(/-?\d*\.?\d+/g) || []) {
    const v = parseFloat(n);
    if (v < 0) max = Math.max(max, -v);
    else if (v > 100) max = Math.max(max, v - 100);
  }
  return max;
};
// Scalar primitives -> absolute path data on the same viewBox.
const primitiveToPath = (tag, source) => {
  const num = (name) => {
    const v = source.match(new RegExp(`\\s${name}="([-\\d.]+)"`));
    return v ? parseFloat(v[1]) : null;
  };
  if (tag === 'circle' || tag === 'ellipse') {
    const rx = num('rx') ?? num('r');
    const ry = num('ry') ?? num('r');
    const cx = num('cx');
    const cy = num('cy');
    if (rx === null || ry === null || cx === null || cy === null) return null;
    return `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
  }
  if (tag === 'rect') {
    const x = num('x') ?? 0;
    const y = num('y') ?? 0;
    const w = num('width');
    const h = num('height');
    if (w === null || h === null) return null;
    return `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  }
  return null;
};

// Source coordinates carry up to 15 decimals; two decimals in a 0-100 box
// stay below a tenth of a pixel even at 1000px. Only decimal literals are
// rounded (integers and packed arc flags are left untouched), and a space is
// inserted where a rounded value would otherwise fuse with the previous
// number, e.g. "1.5.001" -> "1.5 0". Paths with arcs keep full precision.
const PRECISION = 2;
const roundPath = (d) => {
  if (/[aA]/.test(d)) return d;
  return d.replace(/-?\d*\.\d+/g, (literal, offset) => {
    const rounded = String(Number(Number(literal).toFixed(PRECISION)));
    const value = rounded === '-0' ? '0' : rounded;
    return offset > 0 && /[\d.]/.test(d[offset - 1]) ? ' ' + value : value;
  });
};

const attr = (source, name) => source.match(new RegExp(`\\s${name}="([^"]+)"`))?.[1];

// Tonal assets often wrap their layers in a clip to the 0-100 viewBox. The
// clip is unwrapped and recorded so the renderer clips to the element box;
// any other clip or def is kept and the asset is skipped by the def check.
const FULL_BOX_CLIP = /<clipPath\b[^>]*>\s*<rect\s+width="100"\s+height="100"[^>]*\/>\s*<\/clipPath>/;
const unwrapBoxClip = (svg) => {
  const defs = svg.match(/<defs>([\s\S]*?)<\/defs>/);
  if (!defs || !FULL_BOX_CLIP.test(defs[1]) || defs[1].replace(FULL_BOX_CLIP, '').trim()) return null;
  const groups = svg.match(/<g\b/g) || [];
  if (groups.length !== 1) return null;
  return svg
    .replace(defs[0], '')
    .replace(/<g\s+clip-path="url\(#[^)]+\)">/, '')
    .replace(/<\/g>/, '');
};

const shapePaths = {};
const shapeLayers = {};
const panel = [];
const skipped = [];

for (const shape of catalog.shapes) {
  const tonal = !shape.assets.solid && Boolean(shape.assets.tonal);
  const file = shape.assets.solid || shape.assets.tonal;
  if (!file || SKIP_SLUGS.has(shape.slug)) continue;
  if (!files.has(`${file}.svg`)) continue;
  let svg = readFileSync(`${svgDir}${file}.svg`, 'utf8');
  const unwrapped = tonal ? unwrapBoxClip(svg) : null;
  const clip = unwrapped !== null;
  if (clip) svg = unwrapped;
  if (svg.match(/viewBox="([^"]+)"/)?.[1] !== '0 0 100 100') {
    skipped.push(`${shape.slug} (viewBox)`);
    continue;
  }
  if (/stroke|url\(|<(g|defs|use|clipPath|mask)\b/.test(svg)) {
    skipped.push(`${shape.slug} (stroke/def)`);
    continue;
  }
  const segments = [];
  const layers = [];
  let unsupported = '';
  for (const m of svg.matchAll(/<(path|circle|ellipse|rect)\b[^>]*>/g)) {
    const tag = m[1];
    const d = tag === 'path' ? m[0].match(/\sd="([^"]+)"/)?.[1] : primitiveToPath(tag, m[0]);
    if (!d) { unsupported = tag === 'path' ? 'pathless' : tag; break; }
    if (tonal) {
      const fill = attr(m[0], 'fill');
      if (fill && fill !== 'currentColor') { unsupported = `fill ${fill}`; break; }
      const opacity = Number(attr(m[0], 'opacity') ?? 1) * Number(attr(m[0], 'fill-opacity') ?? 1);
      if (!(opacity > 0 && opacity <= 1)) { unsupported = 'opacity'; break; }
      const layer = [Number(opacity.toFixed(3)), roundPath(d)];
      if (attr(m[0], 'fill-rule') === 'evenodd') layer.push(1);
      layers.push(layer);
    }
    segments.push(d);
  }
  if (!unsupported && !segments.length) unsupported = 'empty';
  if (unsupported) {
    skipped.push(`${shape.slug} (${unsupported})`);
    continue;
  }
  const id = `ss-${shape.slug}`;
  // Canvas rendering has no viewBox clip, so assets need to stay inside their
  // 0-100 box. Small paint overshoot (under 2 units) is tolerated; clipped
  // silhouettes that depend on the SVG viewport are skipped instead, unless
  // the asset clips to its box (tonal clip), which the renderer reproduces.
  const over = Math.max(...segments.map(overshoot));
  if (over > 2 && !clip) {
    skipped.push(`${shape.slug} (overflow ${over.toFixed(1)})`);
    continue;
  }
  if (tonal) shapeLayers[id] = clip && over > 0 ? { clip: 1, layers } : { layers };
  else shapePaths[id] = roundPath(segments.join(' '));
  panel.push([shape.slug, shape.name]);
}

const header = `// GENERATED FILE — do not edit by hand.
// Source: @bookklik/senangstart-shapes (solid and tonal variants), converted
// through scripts/build-ss-shapes.js. Regenerate with: npm run build:ss-shapes
`;

const out = `${header}
// Tonal shapes: [opacity, path, evenodd?] layers in paint order, all drawn in
// the element's fill color. \`clip\` marks artwork cropped to its 0-100 box.
export const SS_SHAPE_LAYERS = ${JSON.stringify(shapeLayers, null, 2)};

// Geometry for the kept shapes, keyed by the named shape id that saved
// documents reference. Tonal shapes contribute their combined silhouette
// (used for hit testing, strokes and capability checks), derived at load time
// so layer geometry is not duplicated in the bundle.
export const SS_SHAPE_PATHS = ${JSON.stringify(shapePaths, null, 2)};
for (const [id, tonal] of Object.entries(SS_SHAPE_LAYERS)) {
  SS_SHAPE_PATHS[id] = tonal.layers.map((layer) => layer[1]).join(' ');
}

// Panel preview markup: one path for solid shapes, one per layer for tonal
// (inside a nested <svg> viewport when the artwork is cropped to its box).
export function shapePreviewMarkup(d, tonal) {
  if (!tonal) return \`<path d="\${d}" transform="translate(8 8) scale(.84)" fill-rule="evenodd" />\`;
  const paths = tonal.layers.map(([opacity, path, evenodd]) =>
    \`<path d="\${path}"\${opacity < 1 ? \` opacity="\${opacity}"\` : ''}\${evenodd ? ' fill-rule="evenodd"' : ''} />\`).join('');
  return tonal.clip
    ? \`<svg x="8" y="8" width="84" height="84" viewBox="0 0 100 100">\${paths}</svg>\`
    : \`<g transform="translate(8 8) scale(.84)">\${paths}</g>\`;
}

// [slug, label] pairs in catalog order. Shapes are derived from the path
// table so the geometry is never duplicated in the bundle.
export const SS_LIST = ${JSON.stringify(panel)};

export const SS_SHAPES = SS_LIST.map(([slug, label]) => ({
  type: 'shape',
  label,
  props: { shape: \`ss-\${slug}\` },
  // Same padding transform as the built-in EXTRA_SHAPES previews.
  svg: shapePreviewMarkup(SS_SHAPE_PATHS['ss-' + slug], SS_SHAPE_LAYERS['ss-' + slug])
}));
`;

writeFileSync(OUT, out);
console.log(`senangstart shapes: kept ${panel.length} (${Object.keys(shapeLayers).length} tonal), skipped ${skipped.length}`);
console.log(`out: ${OUT}`);
if (skipped.length) console.log(`skipped:\n  ${skipped.join('\n  ')}`);
