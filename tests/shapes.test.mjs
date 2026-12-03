import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"></div></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true
});

global.window = dom.window;
global.document = dom.window.document;
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
global.HTMLElement = dom.window.HTMLElement;
global.Image = dom.window.Image;
global.FileReader = dom.window.FileReader;
global.Blob = dom.window.Blob;
global.requestAnimationFrame = (cb) => cb();
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

global.Path2D = class Path2D {
  moveTo() {} lineTo() {} arc() {} arcTo() {} ellipse() {}
  rect() {} bezierCurveTo() {} quadraticCurveTo() {} closePath() {}
  addPath() {}
};
global.DOMMatrix = global.DOMMatrix || class {
  constructor() {}
  scale() { return this; }
};

const gradient = { addColorStop() {} };
dom.window.HTMLCanvasElement.prototype.getContext = function () {
  return new Proxy(
    { canvas: this },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        if (prop === 'measureText') return (s) => ({ width: String(s).length * 10 });
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
        return () => {};
      },
      set(target, prop, value) {
        target[prop] = value;
        return true;
      }
    }
  );
};
dom.window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,x';
dom.window.Element.prototype.getBoundingClientRect = function () {
  return { left: 0, top: 0, right: 1200, bottom: 800, width: 1200, height: 800, x: 0, y: 0 };
};

const assert = (await import('node:assert/strict')).default;
const { SS_SHAPE_LAYERS, SS_SHAPE_PATHS, SS_SHAPES } = await import('../src/core/senangstart-shapes.js');
const { drawElement } = await import('../src/core/renderer.js');
const { Editor } = await import('../src/index.js');

// ---- Generated tonal data ----
const tonalIds = Object.keys(SS_SHAPE_LAYERS);
assert.ok(tonalIds.length > 0, 'tonal shapes are bundled');
for (const id of tonalIds) {
  const { layers } = SS_SHAPE_LAYERS[id];
  assert.ok(layers.length > 0, `${id} has layers`);
  for (const [opacity, d] of layers) {
    assert.ok(opacity > 0 && opacity <= 1, `${id} opacity in range`);
    assert.equal(typeof d, 'string');
  }
  assert.equal(SS_SHAPE_PATHS[id], layers.map((l) => l[1]).join(' '), `${id} silhouette derives from layers`);
  const entry = SS_SHAPES.find((s) => s.props.shape === id);
  assert.ok(entry, `${id} listed in the Elements panel`);
  assert.equal((entry.svg.match(/<path /g) || []).length, layers.length, `${id} preview draws every layer`);
}
assert.ok(tonalIds.some((id) => SS_SHAPE_LAYERS[id].clip), 'some tonal shapes are cropped to their box');

// ---- Rendering: each layer at its own opacity, then restored alpha ----
const recorder = () => {
  const calls = [];
  const ctx = new Proxy({ globalAlpha: 1, calls }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return (...args) => calls.push({ op: prop, alpha: target.globalAlpha, args });
    },
    set(target, prop, value) { target[prop] = value; return true; }
  });
  return ctx;
};
const editor = new Editor({ target: '#app', ui: false });
const plain = tonalIds.find((id) => !SS_SHAPE_LAYERS[id].clip);
const el = { type: 'shape', shape: plain, x: 0, y: 0, w: 200, h: 200, opacity: 0.5, fill: '#ff0000', strokeWidth: 0 };
let ctx = recorder();
drawElement(ctx, el, { registry: editor.registry });
const fills = ctx.calls.filter((c) => c.op === 'fill');
assert.deepEqual(fills.map((c) => c.alpha), SS_SHAPE_LAYERS[plain].layers.map(([o]) => 0.5 * o), 'layer alpha multiplies element opacity');
assert.ok(!ctx.calls.some((c) => c.op === 'clip'), 'unclipped tonal shape draws without a clip');

const cropped = tonalIds.find((id) => SS_SHAPE_LAYERS[id].clip);
ctx = recorder();
drawElement(ctx, { ...el, shape: cropped, stroke: '#000000', strokeWidth: 4 }, { registry: editor.registry });
assert.ok(ctx.calls.some((c) => c.op === 'clip'), 'cropped tonal shape clips to its box');
assert.equal(ctx.calls.filter((c) => c.op === 'stroke').length, 1, 'border strokes the silhouette once');

ctx = recorder();
drawElement(ctx, { ...el, fill: 'none', strokeWidth: 2 }, { registry: editor.registry });
assert.equal(ctx.calls.filter((c) => c.op === 'fill').length, 0, 'fill none skips the layers');

// ---- registerShapes with layers ----
editor.registerShapes({ label: 'Two tone', layers: [{ path: 'M0 0H100V100H0Z', opacity: 0.25 }, { path: 'M25 25H75V75H25Z', evenodd: true }], clip: true });
assert.deepEqual(editor.registry.shapeLayers['two-tone'], { clip: 1, layers: [[0.25, 'M0 0H100V100H0Z'], [1, 'M25 25H75V75H25Z', 1]] });
assert.equal(editor.registry.shapePaths['two-tone'], 'M0 0H100V100H0Z M25 25H75V75H25Z');
const panelEntry = editor.registry.shapes.find((s) => s.label === 'Two tone');
assert.match(panelEntry.svg, /opacity="0.25"/, 'generated preview keeps layer opacity');
assert.throws(() => editor.registerShapes({ label: 'Bad', layers: [{ path: 'M0 0Z', opacity: 2 }] }), /opacity/);
assert.throws(() => editor.registerShapes({ label: 'Empty', layers: [] }), /at least one layer/);
// Re-registering the id as a single path drops the stale layers.
editor.registerShapes({ label: 'Two tone', path: 'M0 0H100V100H0Z' });
assert.equal(editor.registry.shapeLayers['two-tone'], undefined, 'path registration replaces layers');
// Registrations stay per editor.
const other = new Editor({ target: document.body.appendChild(document.createElement('div')), ui: false });
assert.equal(other.registry.shapeLayers['two-tone'], undefined, 'layered shapes are instance-scoped');

// ---- Tonal shapes are exportable capabilities ----
editor.addElement({ type: 'shape', shape: cropped });
assert.deepEqual(editor._missingCapabilities(editor.page), [], 'tonal shapes never block export');

editor.destroy();
other.destroy();
console.log('All shape pack tests passed.');
