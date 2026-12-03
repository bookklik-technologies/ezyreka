# Ezyreka

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![GitHub](https://img.shields.io/badge/GitHub-bookklik--technologies%2Fezyreka-blue.svg)](https://github.com/bookklik-technologies/ezyreka)

Embeddable, dependency-free JavaScript library for adding a Canva-style design
editor to web apps by [Bookklik Technologies](https://github.com/bookklik-technologies).
Ships as a single JS bundle and runs with the built-in UI or as a headless
canvas engine, initialized **programmatically** with JavaScript or
**declaratively** via `<div data-ezr-editor></div>`.

No frameworks. No runtime dependencies. One script tag.

![Ezyreka preview](https://raw.githubusercontent.com/bookklik-technologies/ezyreka/main/ezyreka-preview.png)

## Features

- Canvas engine with a DOM overlay for handles and guides
- Elements: text, images, shapes, lines and icons with full transform, snapping and inline text editing
- Editable charts (data + style), multi-page documents, 36 editable templates including four six-page business collections
- Layers panel, undo/redo, copy/paste, zoom & pan, context menu, keyboard shortcuts
- PNG/JPEG/JSON export, themes, headless mode, customizable UI
- Extensible: custom element types, renderers, chart types, sidebar panels and **community plugins**

## Documentation

Full guides and API reference: <https://bookklik-technologies.github.io/ezyreka/>

## Quick start

### Declarative (browser bundle)

```html
<div
  id="app"
  data-ezr-editor
  data-ezr-width="1080"
  data-ezr-height="1080"
  data-ezr-name="My design"
></div>
<script src="https://unpkg.com/@bookklik/ezyreka/dist/ezyreka.umd.js"></script>
```

Size the container with CSS (e.g. `#app { width: 100vw; height: 100vh; }`).

### npm / ESM

```bash
npm install @bookklik/ezyreka
```

```js
import { Editor } from '@bookklik/ezyreka';

const editor = new Editor({ target: '#app', width: 1080, height: 1080 });
```

Importing the package also mounts any `data-ezr-editor` containers already on
the page. TypeScript definitions ship with the package.

### Programmatic

```js
const { Editor } = Ezyreka; // UMD global

const editor = new Editor({
  target: '#app',          // selector or HTMLElement
  width: 1080,             // page width in px
  height: 1080,            // page height in px
  name: 'Untitled design'  // file name
});

editor.on('ready', () => {
  editor.addText({ text: 'Hello Ezyreka', fontSize: 96, fontWeight: 800 });
  editor.addElement({ type: 'rect', x: 340, y: 620, w: 400, h: 110, radius: 55 });
});
```

### Persisting and restoring

```js
editor.on('change', () => save(editor.getJSON()));
editor.loadJSON(savedDoc);        // or pass `initialDoc` to the constructor
await editor.exportImage('png');  // resolves with a data URL
editor.destroy();                 // releases listeners and DOM
```

### Extending

Plugins register element types, chart types, renderers, sidebar panels, image
sources and assets through an isolated, instance-scoped context that is torn
down automatically on `destroy()`:

```js
const stickers = {
  id: 'stickers',
  version: '1.0.0',
  apiVersion: 1,
  setup(ctx) {
    ctx.registerPanel({ id: 'stickers', label: 'Stickers', render(el) { el.textContent = 'Hi'; } });
  }
};

new Editor({ target: '#app', plugins: [stickers] });
```

See [Plugins](https://bookklik-technologies.github.io/ezyreka/advanced/plugins)
and [Extensibility](https://bookklik-technologies.github.io/ezyreka/advanced/extensibility).

## Examples

Four self-contained HTML examples (declarative, programmatic, events, and an
advanced community-plugin example)
live in the [examples folder](examples/README.md). React and Vue integrations
are documented in the [docs](https://bookklik-technologies.github.io/ezyreka/examples/).

## Development

```bash
npm install
npm run build     # typecheck + build dist/ (ESM, CJS, UMD; minified)
npm run dev       # watch + in-memory dev server: http://localhost:8080/examples/declarative.html
npm test          # unit + DOM tests (node + jsdom)
npm run check     # typecheck + tests + build (also runs before publish)
npm run docs:dev  # documentation dev server
```

Commit the rebuilt `dist/` with source changes; CI fails when it is stale.
See the [changelog](CHANGELOG.md) for release notes.

## Browser support

Runs in modern evergreen browsers (Chrome, Edge, Firefox, Safari) using HTML5
canvas 2D, `Path2D`, `ResizeObserver`, `contenteditable` and pointer events.
Node.js is only needed for building and testing (Node 18+).

## License

MIT
