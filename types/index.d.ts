export as namespace Ezyreka;

/**
 * Built-in chart types, open to plugin-registered identifiers. When a
 * document references an unavailable type it is preserved and rendered as a
 * labeled placeholder instead of being coerced to another type.
 */
export type ChartType =
  | 'bar' | 'row' | 'grouped-bar' | 'line' | 'multi-line' | 'pie' | 'donut' | 'area' | 'stacked-area'
  | (string & {});

export interface ChartSeries {
  name: string;
  values: (number | null)[];
  color?: string;
}

export interface ChartData {
  categories: string[];
  series: ChartSeries[];
}

export interface ChartConfig extends ChartData {
  type: ChartType;
  categoryColors?: string[];
  title?: string;
  showLegend?: boolean;
  showValues?: boolean;
  showAxes?: boolean;
  showGrid?: boolean;
  fontSize?: number;
  textColor?: string;
}

export interface GradientStop {
  color: string;
  /** Position along the gradient, 0–1. */
  offset: number;
}

export interface GradientFill {
  type: 'gradient';
  from?: string;
  to?: string;
  /** Multi-stop gradient; when present it overrides from/to. */
  stops?: GradientStop[];
  /** Degrees clockwise from left-to-right (0); defaults to 135. */
  angle?: number;
}

export type PaletteEntry = string | { label: string; colors: string[] };

export interface HistoryLike {
  push(snapshot: unknown): void;
  undo(current: unknown): unknown;
  redo(current: unknown): unknown;
  reset(): void;
  canUndo?(): boolean;
  canRedo?(): boolean;
}

export interface DesignElement {
  id?: string;
  /** Built-in types are known to the editor; plugin types are simple identifiers. */
  type:
    | 'text' | 'rect' | 'ellipse' | 'triangle' | 'star' | 'hexagon' | 'diamond' | 'heart'
    | 'line' | 'image' | 'icon' | 'shape' | 'chart'
    | (string & {});
  /** Plugin-defined custom fields; JSON-compatible values survive save/load. */
  [key: string]: unknown;
  chart?: ChartConfig;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  opacity?: number;
  locked?: boolean;
  hidden?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  color?: string;
  lineHeight?: number;
  letterSpacing?: number;
  fill?: string | GradientFill;
  stroke?: string;
  strokeWidth?: number;
  radius?: number;
  arrow?: boolean;
  src?: string;
  icon?: string;
  shape?: string;
}

export interface PageBackground {
  /** Built-in backgrounds are solid/gradient/image; plugins can register painters. */
  type: 'solid' | 'gradient' | 'image' | (string & {});
  color?: string;
  from?: string;
  to?: string;
  angle?: number;
  src?: string;
  /** Plugin-defined custom fields. */
  [key: string]: unknown;
}

export interface DesignPage {
  width: number;
  height: number;
  background: PageBackground;
  elements: DesignElement[];
}

export interface DesignDocument {
  version: number;
  pages: DesignPage[];
}

export type EditorTemplate = {
  name: string;
  category?: string;
  format?: string;
} & (
  | { page: DesignPage; pages?: never }
  | { pages: DesignPage[]; page?: never }
);

export interface EditorOptions {
  target: string | HTMLElement;
  width?: number;
  height?: number;
  name?: string;
  /** Built-in ('light' | 'dark' | 'system') or a name registered via `themes`/registerTheme(). */
  theme?: 'light' | 'dark' | 'system' | (string & {});
  /** Additional templates shown in the Templates panel after the built-ins. */
  templates?: EditorTemplate[];
  /** Extra font family names offered in the font pickers. */
  fonts?: string[];
  /** Extra Google Fonts css2 family specs, e.g. "Familia:wght@400;700". */
  googleFonts?: string[];
  /** Replaces the default color swatches for this editor; entries are hex strings or { label, colors } groups. */
  palette?: PaletteEntry[];
  /** Replaces the default gradient presets for this editor. */
  gradients?: { from: string; to: string; angle?: number }[];
  /** Replaces the default chart series colors (applies to all editors on the page). */
  chartColors?: string[];
  /** Design document to load during initialization. */
  initialDoc?: DesignDocument;
  /** Image source providers shown in the Uploads panel. */
  imageSources?: ImageSource[];
  /** Injects a custom history strategy implementing the snapshot interface. */
  history?: HistoryLike;
  /** Maximum number of undo snapshots kept (default 100). */
  historyLimit?: number;
  /** Named custom themes (CSS variable sets) usable via `theme` and setTheme(). */
  themes?: Record<string, Record<string, string>>;
  /** CSS custom properties applied to the editor container on top of the theme. */
  cssVars?: Record<string, string>;
  /**
   * Trusted, developer-installed plugins, initialized in configuration order
   * after core setup and before UI construction and initialDoc loading. A
   * bare PluginDefinition is shorthand for an entry without options.
   */
  plugins?: (PluginDefinition | PluginEntry)[];
  /**
   * UI module configuration. `false` runs headless (canvas API only);
   * set a module key to `false` to disable it, or to a constructor to
   * replace it (each module is instantiated with the editor).
   */
  ui?: boolean | Partial<Record<'topbar' | 'sidepanel' | 'toolbar' | 'contextMenu' | 'pagesBar', false | (new (editor: Editor) => unknown)>>;
}

/** One layer of a multi-tone shape, painted in the element fill. */
export interface ShapeLayer {
  /** 0–100 viewBox path data. */
  path: string;
  /** Layer opacity in (0, 1]; multiplies the element opacity. Default 1. */
  opacity?: number;
  /** Use the even-odd fill rule for this layer. */
  evenodd?: boolean;
}

/** An Elements-panel entry passed to registerShapes(). */
export interface ShapeDefinition {
  label: string;
  /** Element type to create; defaults to 'shape'. */
  type?: string;
  props?: Partial<DesignElement>;
  /** Panel preview markup (0–100 viewBox); derived from the geometry when omitted. */
  svg?: string;
  /** Single filled 0–100 viewBox path. */
  path?: string;
  /** Multi-tone geometry: layers of one color at different opacities. */
  layers?: ShapeLayer[];
  /** With `layers`: crop the artwork to the element box. */
  clip?: boolean;
  /** Shape id saved in documents; defaults to the kebab-cased label. */
  shape?: string;
}

export interface ImageSource {
  id: string;
  label?: string;
  /** Returns image items for a search query; called debounced and on panel open. */
  search(query: string): Promise<{ src: string; name?: string; thumb?: string }[]> | { src: string; name?: string; thumb?: string }[];
}

export interface PanelDefinition {
  id: string;
  label?: string;
  /** SVG markup for the tool rail icon; defaults to the shapes icon. */
  icon?: string;
  /** May return a cleanup function, invoked before rerender, tab replacement and destruction. */
  render(contentEl: HTMLElement, editor: Editor): void | undefined | null | (() => void);
}

export type ElementRenderer = (ctx: CanvasRenderingContext2D, el: DesignElement, registry: unknown) => void;

export type ChartRenderer = (
  ctx: CanvasRenderingContext2D,
  chart: ChartConfig,
  series: ChartSeries[],
  plotBox: { x: number; y: number; w: number; h: number },
  font: number,
  bounds: { w: number; h: number; top: number; bottom: number },
  registry: unknown
) => void;

export interface ChartPreset {
  type: string;
  label: string;
  group?: string;
  kind?: string;
  circular?: boolean;
  multiSeries?: boolean;
  horizontal?: boolean;
  validate?: (chart: ChartConfig) => void;
}

export interface PluginElementTypeDefinition {
  defaults?: Record<string, unknown>;
  manifest?: Record<string, unknown>;
  render?: ElementRenderer;
}

/**
 * The isolated, tracked environment handed to a plugin's synchronous
 * `setup(ctx, options)`. Registrations are scoped to the editor instance and
 * never write to module-global registries; `on`/`once` subscriptions and
 * `onDispose` callbacks are cleaned up automatically on destroy.
 */
export interface PluginContext {
  readonly pluginId: string;
  readonly apiVersion: number;
  readonly editor: Editor;
  /** Aborted when the editor is destroyed; use for async work started in setup. */
  readonly signal: AbortSignal | null;
  /** Tracked subscription; removed automatically when the editor is destroyed. */
  on(event: string, handler: (payload: any) => void): () => void;
  /** Tracked one-shot subscription; removed automatically on destroy. */
  once(event: string, handler: (payload: any) => void): () => void;
  /** Registers a callback to run at destroy time (after subscriptions are removed). */
  onDispose(fn: () => void): void;

  /** Adds a sidebar tab; queued until the UI is built and unmounted when the sidebar is disabled. */
  registerPanel(panel: PanelDefinition): PanelDefinition;
  /** Registers a brand-new element type on this editor; duplicate type ids are rejected. */
  registerElementType(type: string, def?: PluginElementTypeDefinition): string;
  /** Overrides or adds the canvas renderer for an element type on this editor. */
  registerElementRenderer(type: string, renderer: ElementRenderer): void;
  /** Registers a brand-new chart type on this editor; duplicate type ids are rejected. */
  registerChartType(preset: ChartPreset, renderFn?: ChartRenderer): ChartPreset;
  /** Overrides or adds the painter for a chart type on this editor. */
  registerChartRenderer(type: string, renderer: ChartRenderer): void;
  /** Registers a background type painter on this editor. */
  registerBackgroundPainter(type: string, painter: (ctx: CanvasRenderingContext2D, bg: PageBackground, pw: number, ph: number) => void): void;

  // Asset and content registrations (instance-scoped).
  registerTemplates(templates: EditorTemplate | EditorTemplate[]): void;
  registerFont(name: string, opts?: { google?: string | boolean }): string;
  registerIcons(icons: Record<string, string | { solid: string; outline?: string }>): void;
  registerShapes(shapes: ShapeDefinition | ShapeDefinition[]): void;
  registerImage(image: string | { src: string; name?: string }): { id: string; src: string; name: string };
  registerTheme(name: string, vars: Record<string, string>): string;
  /** Adds an image source provider; duplicate provider ids are rejected. */
  registerImageSource(source: ImageSource): ImageSource;
}

/**
 * A trusted, developer-installed plugin. `setup` runs synchronously during
 * editor initialization and may return a cleanup function that runs when the
 * editor is destroyed.
 */
export interface PluginDefinition {
  /** Unique, stable plugin identifier. */
  id: string;
  /** Plugin version string, e.g. "1.0.0". */
  version: string;
  /** Plugin API version the plugin targets (currently 1). */
  apiVersion: number;
  setup(context: PluginContext, options: any): void | undefined | null | (() => void);
}

/** A configured plugin entry with its own options. */
export interface PluginEntry {
  plugin: PluginDefinition;
  options?: any;
}

/** Payloads for the events emitted by an editor. */
export interface EditorEventMap {
  /** Fired once, in a microtask after construction. */
  ready: Editor;
  /** Fired after every committed document change (including undo/redo and loads). */
  change: { doc: DesignDocument; selection: DesignElement[] };
  selection: DesignElement[];
  zoom: number;
  /** Index of the now-active page. */
  page: number;
  upload: { id: string; src: string; name: string }[];
  export: { format: 'png' | 'jpeg'; scale: number; pages?: number; blobs?: Blob[] };
  /** File name of the downloaded JSON document. */
  save: string;
  rename: string;
  /** The raw theme selection ('light', 'dark', 'system' or a custom name). */
  theme: string;
  /** Fired at the start of destroy(), before any teardown. */
  destroy: Editor;
}

export type EditorEventName = keyof EditorEventMap;

export class Editor {
  constructor(options: EditorOptions);
  /** The container element the editor is mounted in. */
  readonly container: HTMLElement;
  /** True once destroy() has run. */
  readonly destroyed: boolean;
  /** The active history strategy (built-in or injected via `history`). */
  history: HistoryLike;
  fileName: string;
  zoom: number;
  /** The raw theme selection, including 'system' and custom names. */
  themeChoice: 'light' | 'dark' | 'system' | (string & {});
  /** The resolved theme currently applied ('light'/'dark'/custom name). */
  theme: 'light' | 'dark' | (string & {});
  /** IDs of the selected elements. */
  selection: Set<string>;
  pageIndex: number;
  uploads: { id: string; src: string; name: string }[];
  doc: DesignDocument;

  /** Subscribes to an event; returns an unsubscribe function. */
  on<K extends EditorEventName>(event: K, handler: (payload: EditorEventMap[K]) => void): () => void;
  /** Wildcard listener receiving every event. */
  on(event: '*', handler: (event: string, payload: unknown) => void): () => void;
  on(event: string, handler: (payload: any) => void): () => void;
  /** Subscribes for a single emission; returns an unsubscribe function. */
  once<K extends EditorEventName>(event: K, handler: (payload: EditorEventMap[K]) => void): () => void;
  once(event: string, handler: (payload: any) => void): () => void;
  off<K extends EditorEventName>(event: K, handler: (payload: EditorEventMap[K]) => void): void;
  off(event: string, handler: (...args: any[]) => void): void;

  getJSON(): DesignDocument;
  loadJSON(doc: DesignDocument): void;
  applyTemplate(tpl: EditorTemplate): void;

  /** The active page. */
  getPage(): DesignPage;
  getElements(): DesignElement[];
  getSelected(): DesignElement[];
  /** Replaces the selection; `silent` skips the selection event and redraw. */
  select(ids: string[], opts?: { silent?: boolean }): void;
  toggleSelect(id: string): void;
  selectAll(): void;
  clearSelection(): void;

  addElement(props: Partial<DesignElement>): DesignElement;
  addText(props?: Partial<DesignElement>): DesignElement;
  updateSelected(props: Partial<DesignElement>, commit?: boolean): void;
  deleteSelected(): void;
  duplicateSelected(): void;
  copy(): void;
  cut(): void;
  paste(): void;
  bringToFront(): void;
  bringForward(): void;
  sendBackward(): void;
  sendToBack(): void;
  /** Move a layer by element-array index (0 is the backmost layer). */
  moveLayer(from: number, to: number): void;
  toggleLock(): void;
  /** Resize the current page; dimensions are whole pixels from 1 to 10000. */
  resizeCanvas(width: number, height: number): void;
  setBackground(bg: PageBackground, commit?: boolean): void;

  setZoom(zoom: number, anchor?: { x: number; y: number }): void;
  zoomFit(): void;

  addPage(): void;
  duplicatePage(): void;
  deletePage(index?: number): void;
  goToPage(index: number): void;
  movePage(from: number, to: number): void;

  undo(): void;
  redo(): void;
  canUndo(): boolean;
  canRedo(): boolean;
  /** Pushes a history snapshot and emits `change`; call after mutating elements directly. */
  commit(): void;
  /** Schedules a redraw on the next animation frame. */
  markDirty(): void;

  exportImage(format?: 'png' | 'jpeg', opts?: { scale?: number; transparent?: boolean; pageIndex?: number }): Promise<string>;
  /** Opens a file dialog and resolves with the chosen image file (or null). */
  pickImageFile(): Promise<File | null>;
  /** Renders and downloads every page. Resolves after all downloads finish; throws if a page cannot be exported. */
  exportAllPages(format?: 'png' | 'jpeg', opts?: { scale?: number }): Promise<Blob[]>;
  downloadJSON(): void;

  setFileName(name: string): void;
  setTheme(theme: 'light' | 'dark' | 'system' | (string & {})): void;
  toggleTheme(): void;
  addUpload(file: File): Promise<string>;
  openFilePicker(): void;
  destroy(): void;

  // Customization: register assets on this editor's registries.
  registerTemplates(templates: EditorTemplate | EditorTemplate[]): void;
  /** Registers a font family; pass `{ google: "Familia:wght@400;700" }` (or a css2 spec string, or `true`) to load it from Google Fonts. */
  registerFont(name: string, opts?: { google?: string | boolean }): string;
  /** Registers icons as 24×24 viewBox stroke path data: `{ name: 'M…' }` or `{ name: { solid: 'M…', outline: 'M…' } }` (the outline path wins when both are given). */
  registerIcons(icons: Record<string, string | { solid: string; outline?: string }>): void;
  /** Registers Elements-panel entries; `path` is 0–100 viewBox geometry rendered as a vector shape. */
  registerShapes(shapes: ShapeDefinition | ShapeDefinition[]): void;

  // Customization: extend rendering, panels and image sources.
  /** Overrides or adds the canvas renderer for an element type: fn(ctx, el, registry). */
  registerElementRenderer(type: string, renderer: (ctx: CanvasRenderingContext2D, el: DesignElement, registry: unknown) => void): void;
  /** Registers a brand-new element type: `{ defaults, manifest, render }`. */
  registerElementType(type: string, def?: { defaults?: Record<string, unknown>; manifest?: Record<string, unknown>; render?: (ctx: CanvasRenderingContext2D, el: DesignElement, registry: unknown) => void }): void;
  /** Extends or overrides an element type's capability manifest (name, layerIcon, edit, toolbar, hitTest…). */
  registerElementManifest(type: string, manifest: Record<string, unknown>): void;
  /** Overrides or adds the painter for a chart type: fn(ctx, chart, series, plotBox, font, bounds). */
  registerChartRenderer(type: string, renderer: (ctx: CanvasRenderingContext2D, chart: ChartConfig, series: ChartSeries[], plotBox: { x: number; y: number; w: number; h: number }, font: number, bounds: { w: number; h: number; top: number; bottom: number }) => void): void;
  /** Registers a brand-new chart type from a preset ({ type, label, group, kind, circular, multiSeries, validate }) plus an optional painter. */
  registerChartType(preset: { type: string; label: string; group?: string; kind?: string; circular?: boolean; multiSeries?: boolean; horizontal?: boolean; validate?: (chart: ChartConfig) => void }, renderFn?: Parameters<Editor['registerChartRenderer']>[1]): ChartPreset;
  /** Replaces this editor's color swatches; entries are hex strings or { label, colors } groups. */
  registerPalette(palette: PaletteEntry[]): void;
  /** Registers a named theme from CSS custom properties, usable via setTheme(). */
  registerTheme(name: string, vars: Record<string, string>): string;
  /** Registers a background type painter: fn(ctx, bg, pageWidth, pageHeight). */
  registerBackgroundPainter(type: string, painter: (ctx: CanvasRenderingContext2D, bg: PageBackground, pw: number, ph: number) => void): void;
  /** Adds a sidebar tab: `{ id, label, icon, render(contentEl, editor) }`. */
  registerPanel(panel: PanelDefinition): void;
  /** Registers an existing image (URL or data URL) into the uploads library. */
  registerImage(image: string | { src: string; name?: string }): { id: string; src: string; name: string };
  /** Adds an image source provider to the Uploads panel. */
  registerImageSource(source: ImageSource): ImageSource;
}

export declare const version: string;
/**
 * Mounts an editor on every `[data-ezr-editor]` element inside `root`
 * (default: document), skipping already-mounted containers. Runs
 * automatically on load; call it again after inserting new containers.
 * Returns the editors created by this call.
 */
export declare function autoInit(root?: ParentNode | Element): Editor[];
/** Returns the live editor mounted on a container (element or selector), or null. */
export declare function getEditor(target: string | Element): Editor | null;
declare const Ezyreka: { Editor: typeof Editor; version: typeof version; autoInit: typeof autoInit; getEditor: typeof getEditor };
export default Ezyreka;
