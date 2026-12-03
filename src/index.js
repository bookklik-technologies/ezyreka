import { Editor } from './core/editor.js';

export { Editor };
// Injected at build time from package.json (scripts/build.js); the fallback
// only applies when importing src/ directly without the build pipeline.
export const version =
  typeof __EZREKA_VERSION__ === 'string' ? __EZREKA_VERSION__ : '0.1.6';

/**
 * Returns the editor mounted on a container (element or selector), or null.
 */
export function getEditor(target) {
  if (typeof document === 'undefined') return null;
  const node = typeof target === 'string' ? document.querySelector(target) : target;
  const editor = node && node.__ezyreka;
  return editor instanceof Editor && !editor.destroyed ? editor : null;
}

/**
 * Turns every `[data-ezr-editor]` element inside `root` (default: document)
 * into an editor. Already-mounted containers are skipped; a container that
 * fails to initialize is reported without stopping the others.
 * Returns the editors created by this call.
 */
export function autoInit(root) {
  if (typeof document === 'undefined') return [];
  const scope = root || document;
  const nodes = [];
  if (scope.matches?.('[data-ezr-editor]')) nodes.push(scope);
  nodes.push(...scope.querySelectorAll('[data-ezr-editor]'));
  const created = [];
  for (const node of nodes) {
    if (getEditor(node)) continue;
    const data = node.dataset;
    try {
      const options = {
        target: node,
        width: parseInt(data.ezrWidth, 10) || 1080,
        height: parseInt(data.ezrHeight, 10) || 1080,
        name: data.ezrName || 'Untitled design'
      };
      if (data.ezrTheme) options.theme = data.ezrTheme;
      created.push(new Editor(options));
    } catch (error) {
      console.error('ezyreka: failed to initialize', node, error);
    }
  }
  return created;
}

if (typeof document !== 'undefined') {
  const run = () => autoInit();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
}

export default { Editor, version, autoInit, getEditor };
