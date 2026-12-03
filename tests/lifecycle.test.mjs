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

global.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
document.body.innerHTML = '<div id="host"><div data-ezr-editor data-ezr-theme="dark" data-ezr-width="800"></div><div data-ezr-editor data-ezr-width="600"></div></div>';
const assert = (await import('node:assert/strict')).default;
const mod = await import('../src/index.js');
const [a] = document.querySelectorAll('[data-ezr-editor]');
const ea = mod.getEditor(a);
assert.ok(ea, 'auto-init mounted');
assert.equal(ea.theme, 'dark');
assert.equal(ea.page.width, 800);
assert.ok(a.classList.contains('ez-dark'));
assert.equal(mod.autoInit(document.getElementById('host')).length, 0, 'no double mount');
await new Promise(r => setTimeout(r, 0));
assert.equal(ea.canUndo(), false);
ea.addElement({ type: 'rect' });
assert.equal(ea.canUndo(), true);
assert.equal(ea.canRedo(), false);
ea.undo();
assert.equal(ea.canRedo(), true);
let destroyed = 0; ea.on('destroy', () => destroyed++);
ea.destroy(); ea.destroy();
assert.equal(destroyed, 1);
assert.equal(ea.destroyed, true);
assert.equal(mod.getEditor(a), null);
assert.ok(!a.classList.contains('ez-dark'));
const created = mod.autoInit(a);
assert.equal(created.length, 1, 'remount after destroy');
assert.equal(mod.getEditor('#host [data-ezr-editor]'), created[0]);
const host2 = document.createElement('div'); host2.setAttribute('data-ezr-editor',''); host2.dataset.ezrTheme='nope';
document.body.append(host2);
assert.equal(mod.autoInit(document.body).length, 1);
assert.equal(mod.getEditor(host2).theme, 'light');
// Untrusted document names are escaped into the topbar filename field.
const named = new mod.Editor({ target: document.body.appendChild(document.createElement('div')), name: 'a"><img src=x onerror=alert(1)>&b' });
assert.equal(named.container.querySelector('.ez-filename').value, 'a"><img src=x onerror=alert(1)>&b');
assert.equal(named.container.querySelector('.ez-topbar img'), null, 'no injected markup');
named.destroy();

console.log('All lifecycle and auto-init tests passed.');
