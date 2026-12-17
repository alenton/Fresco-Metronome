export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;
export const ASPECT_RATIO = LOGICAL_WIDTH / LOGICAL_HEIGHT;

const MAX_DPR = 3;

/**
 * Sums horizontal and vertical padding + border widths for an element.
 * @param {HTMLElement | null} element
 * @returns {{ horizontal: number, vertical: number }}
 */
function measureElementChrome(element) {
  if (!element) {
    return { horizontal: 0, vertical: 0 };
  }
  const style = getComputedStyle(element);
  const horizontal =
    (parseFloat(style.paddingLeft) || 0) +
    (parseFloat(style.paddingRight) || 0) +
    (parseFloat(style.borderLeftWidth) || 0) +
    (parseFloat(style.borderRightWidth) || 0);
  const vertical =
    (parseFloat(style.paddingTop) || 0) +
    (parseFloat(style.paddingBottom) || 0) +
    (parseFloat(style.borderTopWidth) || 0) +
    (parseFloat(style.borderBottomWidth) || 0);
  return { horizontal, vertical };
}

/**
 * Manages a responsive 16:9 HTML5 Canvas with a fixed 1280x720 logical coordinate
 * system and crisp devicePixelRatio backing-store scaling.
 */
export class CanvasViewport {
  /**
   * @param {Object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {HTMLElement} options.viewportEl
   * @param {HTMLElement[]} [options.frameEls]
   * @param {(viewport: CanvasViewport) => void} [options.onResize]
   */
  constructor({ canvas, viewportEl, frameEls = [], onResize = null }) {
    if (!canvas) {
      throw new Error('CanvasViewport requires a valid canvas element.');
    }
    if (!viewportEl) {
      throw new Error('CanvasViewport requires a valid viewport container.');
    }

    this.canvas = canvas;
    this.viewportEl = viewportEl;
    this.frameEls = frameEls.filter(Boolean);
    this.onResize = onResize;

    this.logicalWidth = LOGICAL_WIDTH;
    this.logicalHeight = LOGICAL_HEIGHT;
    this.dpr = 1;
    this.cssWidth = LOGICAL_WIDTH;
    this.cssHeight = LOGICAL_HEIGHT;
    this.backingWidth = LOGICAL_WIDTH;
    this.backingHeight = LOGICAL_HEIGHT;
    this.scaleX = 1;
    this.scaleY = 1;

    this._dprMediaQuery = null;
    this._resizeObserver = null;
    this._boundResize = () => this.resize();
    this._boundDprChange = () => {
      this._watchDevicePixelRatio();
      this.resize();
    };

    this._attachListeners();
    this.resize();
  }

  /**
   * Measures available viewport space, fits the largest exact 16:9 rectangle,
   * and updates both CSS display dimensions and DPI-scaled backing store pixels.
   */
  resize() {
    const vpWidth =
      this.viewportEl.clientWidth ||
      (typeof window !== 'undefined' ? window.innerWidth : 0) ||
      LOGICAL_WIDTH;
    const vpHeight =
      this.viewportEl.clientHeight ||
      (typeof window !== 'undefined' ? window.innerHeight : 0) ||
      LOGICAL_HEIGHT;
    if (vpWidth <= 0 || vpHeight <= 0) {
      return;
    }

    const vpChrome = measureElementChrome(this.viewportEl);
    let chromeW = vpChrome.horizontal;
    let chromeH = vpChrome.vertical;

    for (const el of this.frameEls) {
      const chrome = measureElementChrome(el);
      chromeW += chrome.horizontal;
      chromeH += chrome.vertical;
    }

    const availW = Math.max(1, Math.floor(vpWidth - chromeW));
    const availH = Math.max(1, Math.floor(vpHeight - chromeH));

    let cssWidth = availW;
    let cssHeight = cssWidth / ASPECT_RATIO;
    if (cssHeight > availH) {
      cssHeight = availH;
      cssWidth = cssHeight * ASPECT_RATIO;
    }

    cssWidth = Math.max(1, Math.floor(cssWidth));
    cssHeight = Math.max(1, Math.floor(cssHeight));

    const rawDpr = window.devicePixelRatio || 1;
    const dpr = Math.min(Math.max(rawDpr, 1), MAX_DPR);

    const backingWidth = Math.max(1, Math.round(cssWidth * dpr));
    const backingHeight = Math.max(1, Math.round(cssHeight * dpr));

    const sizeChanged =
      this.cssWidth !== cssWidth ||
      this.cssHeight !== cssHeight ||
      this.backingWidth !== backingWidth ||
      this.backingHeight !== backingHeight ||
      this.dpr !== dpr;

    this.dpr = dpr;
    this.cssWidth = cssWidth;
    this.cssHeight = cssHeight;
    this.backingWidth = backingWidth;
    this.backingHeight = backingHeight;
    this.scaleX = backingWidth / LOGICAL_WIDTH;
    this.scaleY = backingHeight / LOGICAL_HEIGHT;

    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    if (this.canvas.width !== backingWidth) {
      this.canvas.width = backingWidth;
    }
    if (this.canvas.height !== backingHeight) {
      this.canvas.height = backingHeight;
    }

    this.canvas.dataset.logicalWidth = String(LOGICAL_WIDTH);
    this.canvas.dataset.logicalHeight = String(LOGICAL_HEIGHT);
    this.canvas.dataset.dpr = dpr.toFixed(2);
    this.canvas.dataset.cssWidth = String(cssWidth);
    this.canvas.dataset.cssHeight = String(cssHeight);

    if (sizeChanged && typeof this.onResize === 'function') {
      this.onResize(this);
    }
  }

  /**
   * Resets the Canvas2D transform to map the 1280x720 logical space cleanly
   * onto the DPI-scaled backing buffer.
   * @param {CanvasRenderingContext2D} ctx
   */
  applyTransform(ctx) {
    ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
  }

  /**
   * Converts browser client coordinates into 1280x720 logical canvas coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number, inside: boolean }}
   */
  screenToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return { x: 0, y: 0, inside: false };
    }
    const x = ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    const inside = x >= 0 && x <= LOGICAL_WIDTH && y >= 0 && y <= LOGICAL_HEIGHT;
    return { x, y, inside };
  }

  _attachListeners() {
    window.addEventListener('resize', this._boundResize, { passive: true });
    if (typeof ResizeObserver === 'function') {
      this._resizeObserver = new ResizeObserver(this._boundResize);
      this._resizeObserver.observe(this.viewportEl);
    }
    this._watchDevicePixelRatio();
  }

  _watchDevicePixelRatio() {
    if (this._dprMediaQuery) {
      if (typeof this._dprMediaQuery.removeEventListener === 'function') {
        this._dprMediaQuery.removeEventListener('change', this._boundDprChange);
      }
      this._dprMediaQuery = null;
    }
    if (typeof window.matchMedia === 'function') {
      const dpr = window.devicePixelRatio || 1;
      this._dprMediaQuery = window.matchMedia(`(resolution: ${dpr}dppx)`);
      if (this._dprMediaQuery && typeof this._dprMediaQuery.addEventListener === 'function') {
        this._dprMediaQuery.addEventListener('change', this._boundDprChange, { once: true });
      }
    }
  }

  /**
   * Releases resize and DPR observers cleanly.
   */
  destroy() {
    window.removeEventListener('resize', this._boundResize);
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._dprMediaQuery) {
      if (typeof this._dprMediaQuery.removeEventListener === 'function') {
        this._dprMediaQuery.removeEventListener('change', this._boundDprChange);
      }
      this._dprMediaQuery = null;
    }
  }
}
