/* Auto-generated classic script bundle for file:// / no-ESM offline fallback. Do not edit directly. */
(function () {
  "use strict";
  var __mods = Object.create(null);

  __mods['src/core/viewport.js'] = (function () {
const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const ASPECT_RATIO = LOGICAL_WIDTH / LOGICAL_HEIGHT;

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
class CanvasViewport {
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

    return { LOGICAL_WIDTH, LOGICAL_HEIGHT, ASPECT_RATIO, CanvasViewport };
  })();

  __mods['src/core/gameLoop.js'] = (function () {
const DEFAULT_FIXED_DT = 1 / 60;
const DEFAULT_MAX_FRAME_DT = 0.05;
const DEFAULT_MAX_STEPS_PER_FRAME = 5;

/**
 * Fixed-timestep requestAnimationFrame loop with delta-time clamping
 * and spiral-of-death step limiting.
 */
class GameLoop {
  /**
   * @param {Object} options
   * @param {(dt: number, simTime: number) => void} options.onFixedUpdate
   * @param {(alpha: number, frameDt: number, now: number) => void} options.onRender
   * @param {number} [options.fixedDt]
   * @param {number} [options.maxFrameDt]
   * @param {number} [options.maxStepsPerFrame]
   */
  constructor({
    onFixedUpdate,
    onRender,
    fixedDt = DEFAULT_FIXED_DT,
    maxFrameDt = DEFAULT_MAX_FRAME_DT,
    maxStepsPerFrame = DEFAULT_MAX_STEPS_PER_FRAME,
  }) {
    if (typeof onFixedUpdate !== 'function') {
      throw new Error('GameLoop requires an onFixedUpdate callback.');
    }
    if (typeof onRender !== 'function') {
      throw new Error('GameLoop requires an onRender callback.');
    }

    this.onFixedUpdate = onFixedUpdate;
    this.onRender = onRender;
    this.fixedDt = fixedDt;
    this.maxFrameDt = maxFrameDt;
    this.maxStepsPerFrame = maxStepsPerFrame;

    this.running = false;
    this.simTime = 0;
    this.tickCount = 0;
    this.lastRawDt = 0;
    this.lastClampedDt = 0;
    this.fps = 60;

    this._rafId = null;
    this._lastTimestamp = 0;
    this._accumulator = 0;
    this._boundFrame = (now) => this._frame(now);
    this._boundVisibilityChange = () => this._handleVisibilityChange();

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', this._boundVisibilityChange);
    }
  }

  /**
   * Starts the requestAnimationFrame loop and draws frame 0 immediately.
   */
  start() {
    if (this.running) {
      return;
    }
    this.running = true;
    this._lastTimestamp = performance.now();
    this._accumulator = 0;
    this.onRender(0, 0, this._lastTimestamp);
    this._rafId = requestAnimationFrame(this._boundFrame);
  }

  /**
   * Stops the animation loop without clearing simulation stats.
   */
  stop() {
    this.running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /**
   * Clears accumulated frame debt and updates the last frame timestamp.
   */
  resetTiming(now = performance.now()) {
    this._lastTimestamp = now;
    this._accumulator = 0;
  }

  /**
   * Advances simulation by a single frame timestamp (useful for deterministic tests).
   * @param {number} now
   */
  stepFrame(now) {
    const rawDt = Math.max(0, (now - this._lastTimestamp) / 1000);
    const clampedDt = Math.min(rawDt, this.maxFrameDt);

    this._lastTimestamp = now;
    this.lastRawDt = rawDt;
    this.lastClampedDt = clampedDt;

    if (rawDt > 0 && rawDt < 1) {
      const instantFps = 1 / rawDt;
      this.fps = this.fps * 0.9 + instantFps * 0.1;
    }

    this._accumulator += clampedDt;

    let steps = 0;
    while (this._accumulator >= this.fixedDt && steps < this.maxStepsPerFrame) {
      this.onFixedUpdate(this.fixedDt, this.simTime);
      this._accumulator -= this.fixedDt;
      this.simTime += this.fixedDt;
      this.tickCount += 1;
      steps += 1;
    }

    if (steps >= this.maxStepsPerFrame && this._accumulator >= this.fixedDt) {
      this._accumulator = 0;
    }

    const alpha = this._accumulator / this.fixedDt;
    this.onRender(alpha, clampedDt, now);
  }

  /**
   * Tears down listeners and halts the loop.
   */
  destroy() {
    this.stop();
    if (typeof document !== 'undefined' && document.removeEventListener) {
      document.removeEventListener('visibilitychange', this._boundVisibilityChange);
    }
  }

  _frame(now) {
    if (!this.running) {
      return;
    }
    this.stepFrame(now);
    if (this.running) {
      this._rafId = requestAnimationFrame(this._boundFrame);
    }
  }

  _handleVisibilityChange() {
    if (typeof document !== 'undefined' && !document.hidden && this.running) {
      this.resetTiming(performance.now());
    }
  }
}

    return { DEFAULT_FIXED_DT, DEFAULT_MAX_FRAME_DT, DEFAULT_MAX_STEPS_PER_FRAME, GameLoop };
  })();

  __mods['src/core/stateMachine.js'] = (function () {
const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  LEVEL_SELECT: 'LEVEL_SELECT',
  LEVEL_INTRO: 'LEVEL_INTRO',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_CLEAR: 'LEVEL_CLEAR',
  GAME_OVER: 'GAME_OVER',
});

const ALLOWED_TRANSITIONS = Object.freeze({
  [GAME_STATES.TITLE]: Object.freeze([
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.LEVEL_INTRO,
    GAME_STATES.PLAYING,
  ]),
  [GAME_STATES.LEVEL_SELECT]: Object.freeze([
    GAME_STATES.TITLE,
    GAME_STATES.LEVEL_INTRO,
    GAME_STATES.PLAYING,
  ]),
  [GAME_STATES.LEVEL_INTRO]: Object.freeze([
    GAME_STATES.PLAYING,
    GAME_STATES.PAUSED,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.TITLE,
  ]),
  [GAME_STATES.PLAYING]: Object.freeze([
    GAME_STATES.PAUSED,
    GAME_STATES.LEVEL_CLEAR,
    GAME_STATES.GAME_OVER,
    GAME_STATES.LEVEL_INTRO,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.TITLE,
  ]),
  [GAME_STATES.PAUSED]: Object.freeze([
    GAME_STATES.PLAYING,
    GAME_STATES.LEVEL_INTRO,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.TITLE,
  ]),
  [GAME_STATES.LEVEL_CLEAR]: Object.freeze([
    GAME_STATES.LEVEL_INTRO,
    GAME_STATES.PLAYING,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.TITLE,
  ]),
  [GAME_STATES.GAME_OVER]: Object.freeze([
    GAME_STATES.LEVEL_INTRO,
    GAME_STATES.PLAYING,
    GAME_STATES.LEVEL_SELECT,
    GAME_STATES.TITLE,
  ]),
});

const VALID_STATE_SET = new Set(Object.values(GAME_STATES));

/**
 * Finite state machine governing high-level game phases and lifecycle hooks.
 */
class GameStateMachine {
  /**
   * @param {Object} [options]
   * @param {string} [options.initialState]
   * @param {Record<string, Object>} [options.handlers]
   * @param {Object} [options.context]
   * @param {Record<string, readonly string[]>} [options.transitions]
   */
  constructor({
    initialState = GAME_STATES.TITLE,
    handlers = {},
    context = null,
    transitions = ALLOWED_TRANSITIONS,
  } = {}) {
    if (!VALID_STATE_SET.has(initialState)) {
      throw new Error(`Invalid initial game state: "${initialState}"`);
    }

    this.state = initialState;
    this.previousState = null;
    this.stateElapsed = 0;
    this.payload = {};
    this.context = context;
    this.transitions = transitions;

    this._handlers = new Map();
    this._listeners = new Set();

    this.registerStates(handlers);

    const initialHandler = this._handlers.get(this.state);
    if (initialHandler && typeof initialHandler.onEnter === 'function') {
      initialHandler.onEnter({
        from: null,
        to: this.state,
        payload: this.payload,
        context: this.context,
      });
    }
  }

  /**
   * Registers lifecycle hooks for a specific state.
   * @param {string} state
   * @param {{ onEnter?: Function, onExit?: Function, onUpdate?: Function, onRender?: Function }} handler
   */
  registerState(state, handler) {
    if (!VALID_STATE_SET.has(state)) {
      throw new Error(`Cannot register unknown game state: "${state}"`);
    }
    this._handlers.set(state, handler || {});
  }

  /**
   * Registers multiple state handlers at once.
   * @param {Record<string, Object>} handlers
   */
  registerStates(handlers) {
    if (!handlers) {
      return;
    }
    for (const [state, handler] of Object.entries(handlers)) {
      this.registerState(state, handler);
    }
  }

  /**
   * Checks whether transitioning from the current state to nextState is permitted.
   * @param {string} nextState
   * @returns {boolean}
   */
  canTransition(nextState) {
    if (!VALID_STATE_SET.has(nextState)) {
      return false;
    }
    const allowed = this.transitions[this.state];
    return Array.isArray(allowed) && allowed.includes(nextState);
  }

  /**
   * Transitions to nextState, invoking onExit on the old state and onEnter on the new state.
   * @param {string} nextState
   * @param {Object} [payload]
   * @param {{ force?: boolean, allowSame?: boolean }} [options]
   * @returns {boolean}
   */
  transition(nextState, payload = {}, options = {}) {
    if (!VALID_STATE_SET.has(nextState)) {
      throw new Error(`Cannot transition to unknown state: "${nextState}"`);
    }

    const { force = false, allowSame = false } = options;
    if (nextState === this.state && !allowSame && !force) {
      return false;
    }

    if (!force && !this.canTransition(nextState)) {
      throw new Error(`Disallowed state transition: ${this.state} -> ${nextState}`);
    }

    const prevState = this.state;
    const prevHandler = this._handlers.get(prevState);
    if (prevHandler && typeof prevHandler.onExit === 'function') {
      prevHandler.onExit({
        from: prevState,
        to: nextState,
        payload,
        context: this.context,
      });
    }

    this.previousState = prevState;
    this.state = nextState;
    this.stateElapsed = 0;
    this.payload = payload ? { ...payload } : {};

    const nextHandler = this._handlers.get(nextState);
    if (nextHandler && typeof nextHandler.onEnter === 'function') {
      nextHandler.onEnter({
        from: prevState,
        to: nextState,
        payload: this.payload,
        context: this.context,
      });
    }

    const snapshot = this.getSnapshot();
    for (const listener of this._listeners) {
      listener(snapshot);
    }

    return true;
  }

  /**
   * Advances stateElapsed and invokes the current state's fixed-timestep update hook.
   * @param {number} dt
   * @param {number} simTime
   */
  update(dt, simTime = 0) {
    this.stateElapsed += dt;
    const handler = this._handlers.get(this.state);
    if (handler && typeof handler.onUpdate === 'function') {
      handler.onUpdate(dt, {
        state: this.state,
        previousState: this.previousState,
        stateElapsed: this.stateElapsed,
        simTime,
        payload: this.payload,
        context: this.context,
      });
    }
  }

  /**
   * Delegates rendering to the active state handler.
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} renderInfo
   */
  render(ctx, renderInfo = {}) {
    const handler = this._handlers.get(this.state);
    if (handler && typeof handler.onRender === 'function') {
      handler.onRender(ctx, {
        ...renderInfo,
        state: this.state,
        previousState: this.previousState,
        stateElapsed: this.stateElapsed,
        payload: this.payload,
        context: this.context,
      });
    }
  }

  /**
   * Subscribes to state transition notifications.
   * @param {(snapshot: Object) => void} listener
   * @returns {() => void}
   */
  subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new Error('State listener must be a function.');
    }
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  /**
   * Returns an immutable-style snapshot of the current machine state.
   */
  getSnapshot() {
    return {
      state: this.state,
      previousState: this.previousState,
      stateElapsed: this.stateElapsed,
      payload: { ...this.payload },
    };
  }
}

    return { GAME_STATES, ALLOWED_TRANSITIONS, GameStateMachine };
  })();

  __mods['src/audio/Soundscape.js'] = (function () {
const LOCK_CHIME_NOTES_HZ = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6

function createNoiseBuffer(audioCtx, durationSec = 1.5) {
  const sampleRate = audioCtx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = audioCtx.createBuffer(1, length, sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    channel[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Procedural Web Audio API synthesizer for G1679: Fresco Metronome.
 * Generates hardwood metronome clicks, stone-on-brass slide friction, harmonic lock chimes,
 * electrostatic proximity crackles, and shattering failure effects with zero external audio files.
 */
class Soundscape {
  /**
   * @param {Object} [options]
   * @param {boolean} [options.muted]
   * @param {number} [options.masterVolume]
   * @param {typeof AudioContext | null} [options.AudioContextClass]
   */
  constructor({ muted = false, masterVolume = 0.72, AudioContextClass = null } = {}) {
    this.muted = Boolean(muted);
    this.masterVolume = Math.min(1, Math.max(0, masterVolume));
    this._AudioContextClass = AudioContextClass;

    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this._noiseBuffer = null;

    this._slideVoice = null;
    this._slideActivity = 0;
    this._slidePlaster = 0;
    this._crackleCooldown = 0;

    this.stats = {
      ticks: 0,
      lockChimes: 0,
      freqHints: 0,
      crackles: 0,
      shatters: 0,
      clears: 0,
    };
  }

  /**
   * Unlocks / lazily initializes the Web Audio context from a user gesture.
   * @returns {boolean} True if an AudioContext is ready.
   */
  unlock() {
    if (!this._ensureContext()) {
      return false;
    }
    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      try {
        const res = this.ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore resume errors in restricted contexts.
      }
    }
    return true;
  }

  /**
   * Mutes or unmutes all procedural audio.
   * @param {boolean} nextMuted
   * @returns {boolean}
   */
  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (this.muted) {
      this.silenceContinuous();
    }
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  /**
   * Toggles mute state and returns the new muted boolean.
   * @returns {boolean}
   */
  toggleMute() {
    return this.setMuted(!this.muted);
  }

  /**
   * Immediately fades out continuous friction and crackle timers (e.g. on pause).
   */
  silenceContinuous() {
    this._slideActivity = 0;
    this._crackleCooldown = 0;
    if (this._slideVoice && this.ctx) {
      this._slideVoice.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
  }

  /**
   * Updates continuous slide friction decay and proximity crackle intervals.
   * @param {number} dt
   * @param {number} [warningSeverity] Max warning severity in [0, 1] across adjacent same-charge nodes.
   */
  update(dt, warningSeverity = 0) {
    if (dt <= 0) {
      return;
    }

    // Smoothly decay slide friction after movement stops.
    this._slideActivity = Math.max(0, this._slideActivity - dt * 11);
    if (this._slideVoice && this.ctx && !this.muted) {
      const now = this.ctx.currentTime;
      const dryBoost = 0.045 + this._slidePlaster * 0.085;
      const targetGain = this._slideActivity * dryBoost;
      const stoneFreq = 680 + this._slidePlaster * 1100;

      this._slideVoice.gain.gain.setTargetAtTime(targetGain, now, 0.025);
      this._slideVoice.stoneFilter.frequency.setTargetAtTime(stoneFreq, now, 0.03);
    }

    // Electrostatic crackle warnings when same-charge nodes are adjacent.
    if (warningSeverity > 0.05) {
      this._crackleCooldown -= dt;
      if (this._crackleCooldown <= 0) {
        this.playProximityCrackle(warningSeverity);
        this._crackleCooldown = Math.max(0.065, 0.28 - warningSeverity * 0.2);
      }
    } else {
      this._crackleCooldown = 0;
    }
  }

  /**
   * Records slide movement so the stone-on-brass friction layer responds smoothly.
   * @param {number} distancePx
   * @param {number} [plasterSaturation]
   */
  notifySlideMotion(distancePx, plasterSaturation = 0) {
    if (distancePx <= 0.15) {
      return;
    }
    this._slidePlaster = Math.min(1, Math.max(0, plasterSaturation));
    this._slideActivity = Math.min(1, Math.max(this._slideActivity, Math.min(1, distancePx / 12)));

    if (!this.muted && this._ensureContext()) {
      this._ensureSlideVoice();
    }
  }

  /**
   * Synthesizes a hardwood Renaissance metronome tick with bar-accent emphasis.
   * @param {boolean} [isAccent]
   * @param {number} [bpm]
   */
  playMetronomeTick(isAccent = false, bpm = 80) {
    this.stats.ticks += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    const baseFreq = isAccent ? 1140 : 860;
    const endFreq = isAccent ? 410 : 310;
    const peak = isAccent ? 0.42 : 0.3;

    // 1. Resonant wooden body knock.
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.032);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 1.1, now);
    filter.Q.setValueAtTime(3.6, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);

    // 2. Crisp mechanical woodblock click transient.
    this._triggerNoiseBurst({
      startTime: now,
      duration: 0.016,
      filterType: 'bandpass',
      frequency: isAccent ? 2800 : 2200 + Math.min(400, Math.max(0, bpm - 80) * 4),
      q: 2.5,
      gainPeak: isAccent ? 0.24 : 0.16,
    });
  }

  /**
   * Synthesizes a subtle warm brass resonance ping when a platform hits BPM match.
   */
  playFreqMatchChime() {
    this.stats.freqHints += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    this._playBellPartial(now, 440, 0.09, 0.24, 'sine');
    this._playBellPartial(now + 0.02, 659.25, 0.05, 0.22, 'sine');
  }

  /**
   * Synthesizes a luminous harmonic chime chord when a platform locks cadence sync.
   * @param {number} [lockedCount]
   * @param {number} [totalCount]
   */
  playPlatformLockChime(lockedCount = 1, totalCount = 1) {
    this.stats.lockChimes += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    const idx = Math.max(0, Math.min(LOCK_CHIME_NOTES_HZ.length - 1, lockedCount - 1));
    const rootHz = LOCK_CHIME_NOTES_HZ[idx];

    this._playBellPartial(now, rootHz, 0.2, 0.62, 'sine');
    this._playBellPartial(now, rootHz * 1.5, 0.11, 0.54, 'triangle');
    this._playBellPartial(now + 0.02, rootHz * 2, 0.07, 0.48, 'sine');

    if (lockedCount >= totalCount && totalCount > 0) {
      this._playBellPartial(now + 0.08, rootHz * 2.5, 0.08, 0.72, 'sine');
    }
  }

  /**
   * Synthesizes an electrostatic proximity spark crackle for adjacent identical charges.
   * @param {number} [severity]
   */
  playProximityCrackle(severity = 0.5) {
    this.stats.crackles += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    const s = Math.min(1, Math.max(0.15, severity));
    const freq = 2600 + Math.random() * 2400;

    this._triggerNoiseBurst({
      startTime: now,
      duration: 0.024,
      filterType: 'bandpass',
      frequency: freq,
      q: 4.5,
      gainPeak: 0.09 + s * 0.14,
    });

    const zap = this.ctx.createOscillator();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(220 + s * 140, now);
    zap.frequency.exponentialRampToValueAtTime(95, now + 0.025);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.03 + s * 0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    zap.connect(g);
    g.connect(this.masterGain);
    zap.start(now);
    zap.stop(now + 0.03);
  }

  /**
   * Synthesizes a shattering fail effect for short-circuits or hardened plaster overwhelm.
   * @param {'shortCircuit' | 'plasterOverwhelm'} [kind]
   */
  playShatterFail(kind = 'shortCircuit') {
    this.stats.shatters += 1;
    this.silenceContinuous();
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;

    if (kind === 'shortCircuit') {
      // High-energy arc snap.
      const arc = this.ctx.createOscillator();
      arc.type = 'sawtooth';
      arc.frequency.setValueAtTime(1650, now);
      arc.frequency.exponentialRampToValueAtTime(125, now + 0.22);

      const arcGain = this.ctx.createGain();
      arcGain.gain.setValueAtTime(0.28, now);
      arcGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      arc.connect(arcGain);
      arcGain.connect(this.masterGain);
      arc.start(now);
      arc.stop(now + 0.25);

      // Ceramic/fresco glass shards.
      const shardFreqs = [2180, 1740, 2640, 1420];
      shardFreqs.forEach((freq, idx) => {
        this._playBellPartial(now + idx * 0.035, freq, 0.09, 0.28, 'triangle');
      });
    }

    // Low masonry collapse thud & crumbling stone noise tail.
    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(125, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.34);

    const thudGain = this.ctx.createGain();
    thudGain.gain.setValueAtTime(0.42, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.38);

    this._triggerNoiseBurst({
      startTime: now,
      duration: 0.44,
      filterType: 'bandpass',
      frequency: kind === 'shortCircuit' ? 1400 : 720,
      q: 1.1,
      gainPeak: 0.34,
    });
  }

  /**
   * Synthesizes a triumphant harmonic arpeggio when clearing a fresco level.
   */
  playLevelClear() {
    this.stats.clears += 1;
    this.silenceContinuous();
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    LOCK_CHIME_NOTES_HZ.forEach((freq, idx) => {
      this._playBellPartial(now + idx * 0.08, freq, 0.18, 0.72, 'sine');
      this._playBellPartial(now + idx * 0.08, freq * 1.5, 0.07, 0.52, 'triangle');
    });
  }

  /**
   * Tears down continuous audio nodes and closes AudioContext cleanly.
   */
  destroy() {
    this.silenceContinuous();
    if (this._slideVoice) {
      try {
        this._slideVoice.source.stop();
      } catch {
        // Ignore already-stopped source.
      }
      this._slideVoice = null;
    }
    if (this.ctx && typeof this.ctx.close === 'function') {
      try {
        const res = this.ctx.close();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore close errors.
      }
      this.ctx = null;
    }
  }

  _ensureContext() {
    if (this.ctx) {
      return true;
    }

    const AudioCtx =
      this._AudioContextClass ||
      (typeof window !== 'undefined' &&
        (window.AudioContext || window.webkitAudioContext));
    if (!AudioCtx) {
      return false;
    }

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = this.muted ? 0 : this.masterVolume;

      if (typeof ctx.createDynamicsCompressor === 'function') {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.ratio.value = 6;
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
        this.compressor = compressor;
      } else {
        masterGain.connect(ctx.destination);
      }

      this.ctx = ctx;
      this.masterGain = masterGain;
      this._noiseBuffer = createNoiseBuffer(ctx, 1.5);
      return true;
    } catch {
      return false;
    }
  }

  _ensureSlideVoice() {
    if (this._slideVoice || !this.ctx || !this._noiseBuffer) {
      return;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = this._noiseBuffer;
    source.loop = true;

    const stoneFilter = this.ctx.createBiquadFilter();
    stoneFilter.type = 'bandpass';
    stoneFilter.frequency.value = 720;
    stoneFilter.Q.value = 1.6;

    const brassFilter = this.ctx.createBiquadFilter();
    brassFilter.type = 'bandpass';
    brassFilter.frequency.value = 2150;
    brassFilter.Q.value = 4.2;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    source.connect(stoneFilter);
    source.connect(brassFilter);
    stoneFilter.connect(gain);
    brassFilter.connect(gain);
    gain.connect(this.masterGain);

    source.start();
    this._slideVoice = { source, stoneFilter, brassFilter, gain };
  }

  _playBellPartial(startTime, freq, peakGain, duration, type = 'sine') {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _triggerNoiseBurst({ startTime, duration, filterType, frequency, q, gainPeak }) {
    if (!this._noiseBuffer) {
      return;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(startTime, Math.random() * 0.4, duration + 0.02);
  }
}

    return { Soundscape };
  })();

  __mods['src/entities/Rail.js'] = (function () {
const { LOGICAL_HEIGHT, LOGICAL_WIDTH } = __mods['src/core/viewport.js'];

const RAIL_ORIENTATION = Object.freeze({
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
  JUNCTION: 'junction',
});

const SWITCH_AXIS = Object.freeze({
  ALL: 'all',
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
});

const DIRECTION_MODIFIERS = new Set([
  'upper',
  'lower',
  'top',
  'bot',
  'bottom',
  'mid',
  'middle',
  'center',
  'west',
  'east',
  'north',
  'south',
  'left',
  'right',
  'outer',
  'inner',
  'slow',
  'fast',
  'freq',
  'phase',
]);

const RAIL_WORD_MAP = Object.freeze({
  top: 'Top',
  bot: 'Bottom',
  bottom: 'Bottom',
  freq: 'Frequency',
  mid: 'Center',
  col: 'Column',
  spur: 'Spur',
  pier: 'Pier',
  crown: 'Cupola Crown',
  base: 'Base Chord',
  meridian: 'Central Meridian',
  plat: 'Platform',
  scaffold: 'Scaffold',
  bridge: 'Bridge',
  rib: 'Rib',
  bay: 'Buffer Bay',
  span: 'Span',
  rail: 'Rail',
  bar: 'Transfer Bar',
});

/**
 * Formats a rail id or segment into a human-readable Renaissance workshop rail label.
 * @param {string | { id?: string, label?: string }} railOrId
 * @returns {string}
 */
function formatRailLabel(railOrId) {
  if (!railOrId) {
    return 'Scaffold Rail';
  }
  if (typeof railOrId === 'object') {
    if (railOrId.label) {
      return String(railOrId.label);
    }
    railOrId = railOrId.id || '';
  }

  const cleaned = String(railOrId).replace(/^l\d+-/i, '').trim();
  if (!cleaned) {
    return 'Scaffold Rail';
  }

  const tokens = cleaned.split(/[-_\s]+/).filter(Boolean);
  if (tokens.length === 0) {
    return 'Scaffold Rail';
  }

  // Reorder "rail-upper" / "bridge-mid" / "spur-center" so positional modifiers lead naturally.
  if (
    tokens.length === 2 &&
    (tokens[0].toLowerCase() === 'rail' ||
      tokens[0].toLowerCase() === 'bridge' ||
      tokens[0].toLowerCase() === 'spur' ||
      tokens[0].toLowerCase() === 'bay' ||
      tokens[0].toLowerCase() === 'col' ||
      tokens[0].toLowerCase() === 'pier' ||
      tokens[0].toLowerCase() === 'rib') &&
    DIRECTION_MODIFIERS.has(tokens[1].toLowerCase())
  ) {
    tokens.reverse();
  }

  const formatted = tokens.map((raw) => {
    const lower = raw.toLowerCase();
    if (RAIL_WORD_MAP[lower]) {
      return RAIL_WORD_MAP[lower];
    }
    if (lower === 'r') {
      return 'Rail';
    }
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });

  return formatted.join(' ');
}

const DEFAULT_RAIL_WIDTH = 26;
const DEFAULT_GROOVE_WIDTH = 12;
const DEFAULT_JUNCTION_RADIUS = 20;
const EPSILON = 1.5;

const RAIL_COLORS = Object.freeze({
  shadow: 'rgba(20, 14, 9, 0.36)',
  ironBacking: '#261d16',
  brassLight: '#ecd088',
  brassMid: '#c4933b',
  brassDark: '#7b551c',
  brassRim: '#2e2116',
  grooveWall: '#433324',
  groovePlasterTop: '#efe1c5',
  groovePlasterBottom: '#d8c298',
  grooveGuide: 'rgba(130, 96, 48, 0.34)',
  rivetGold: '#f0d38b',
  switchOpen: '#c9983f',
  switchClosed: '#8f3f2d',
});

function inferOrientation(spec) {
  if (spec.type) {
    return spec.type;
  }
  if (spec.orientation) {
    return spec.orientation;
  }
  if (typeof spec.x === 'number' && typeof spec.y === 'number' && spec.x1 === undefined) {
    return RAIL_ORIENTATION.JUNCTION;
  }
  const dx = Math.abs((spec.x2 ?? 0) - (spec.x1 ?? 0));
  const dy = Math.abs((spec.y2 ?? 0) - (spec.y1 ?? 0));
  if (dx <= EPSILON && dy <= EPSILON) {
    return RAIL_ORIENTATION.JUNCTION;
  }
  return dx >= dy ? RAIL_ORIENTATION.HORIZONTAL : RAIL_ORIENTATION.VERTICAL;
}

function drawRivet(ctx, x, y, radius = 2.6) {
  ctx.save();
  ctx.fillStyle = RAIL_COLORS.brassDark;
  ctx.beginPath();
  ctx.arc(x, y, radius + 0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = RAIL_COLORS.rivetGold;
  ctx.beginPath();
  ctx.arc(x - 0.35, y - 0.35, radius * 0.72, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = RAIL_COLORS.brassRim;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Represents a single horizontal, vertical, or junction rail segment with
 * geometry projection, topology metadata, and layered brass/plaster rendering.
 */
class RailSegment {
  /**
   * @param {Object} spec
   * @param {string} spec.id
   * @param {'horizontal' | 'vertical' | 'junction'} [spec.type]
   * @param {number} [spec.x1]
   * @param {number} [spec.y1]
   * @param {number} [spec.x2]
   * @param {number} [spec.y2]
   * @param {number} [spec.x]
   * @param {number} [spec.y]
   * @param {number} [spec.railWidth]
   * @param {number} [spec.grooveWidth]
   * @param {number} [spec.junctionRadius]
   * @param {boolean} [spec.isSwitchGate]
   * @param {'all' | 'horizontal' | 'vertical'} [spec.openAxis]
   * @param {number} [spec.plasterRateMultiplier]
   * @param {string} [spec.zone]
   */
  constructor(spec) {
    if (!spec || !spec.id) {
      throw new Error('RailSegment requires a non-empty id.');
    }

    this.id = String(spec.id);
    this.label = spec.label ? String(spec.label) : formatRailLabel(this.id);
    this.type = inferOrientation(spec);
    this.railWidth = spec.railWidth ?? DEFAULT_RAIL_WIDTH;
    this.grooveWidth = spec.grooveWidth ?? DEFAULT_GROOVE_WIDTH;
    this.junctionRadius = spec.junctionRadius ?? DEFAULT_JUNCTION_RADIUS;
    this.plasterRateMultiplier = spec.plasterRateMultiplier ?? 1;
    this.plasterProgress = spec.plasterProgress ?? 0;
    this.zone = spec.zone || 'center';
    this.obstacles = Array.isArray(spec.obstacles) ? [...spec.obstacles] : [];

    this.isSwitchGate = Boolean(spec.isSwitchGate);
    this.openAxis = spec.openAxis || SWITCH_AXIS.ALL;

    this.connectedIds = new Set(Array.isArray(spec.connectedIds) ? spec.connectedIds : []);
    this.junctionRefs = [];
    this.endCaps = { start: 'cap', end: 'cap' };

    if (this.type === RAIL_ORIENTATION.JUNCTION) {
      const jx = typeof spec.x === 'number' ? spec.x : spec.x1 ?? 0;
      const jy = typeof spec.y === 'number' ? spec.y : spec.y1 ?? 0;
      this.x = jx;
      this.y = jy;
      this.x1 = jx;
      this.y1 = jy;
      this.x2 = jx;
      this.y2 = jy;
      this.length = 0;
    } else if (this.type === RAIL_ORIENTATION.HORIZONTAL) {
      const y = ((spec.y1 ?? 0) + (spec.y2 ?? spec.y1 ?? 0)) * 0.5;
      const rawX1 = spec.x1 ?? 0;
      const rawX2 = spec.x2 ?? rawX1;
      this.x1 = Math.min(rawX1, rawX2);
      this.x2 = Math.max(rawX1, rawX2);
      this.y1 = y;
      this.y2 = y;
      this.x = (this.x1 + this.x2) * 0.5;
      this.y = y;
      this.length = this.x2 - this.x1;
    } else if (this.type === RAIL_ORIENTATION.VERTICAL) {
      const x = ((spec.x1 ?? 0) + (spec.x2 ?? spec.x1 ?? 0)) * 0.5;
      const rawY1 = spec.y1 ?? 0;
      const rawY2 = spec.y2 ?? rawY1;
      this.x1 = x;
      this.x2 = x;
      this.y1 = Math.min(rawY1, rawY2);
      this.y2 = Math.max(rawY1, rawY2);
      this.x = x;
      this.y = (this.y1 + this.y2) * 0.5;
      this.length = this.y2 - this.y1;
    } else {
      throw new Error(`Unsupported rail orientation: "${this.type}"`);
    }
  }

  /**
   * Returns world coordinates along the segment at normalized parameter t in [0, 1].
   * @param {number} t
   * @returns {{ x: number, y: number, t: number }}
   */
  getPointAt(t) {
    const clamped = Math.min(1, Math.max(0, t));
    if (this.type === RAIL_ORIENTATION.JUNCTION || this.length === 0) {
      return { x: this.x, y: this.y, t: 0 };
    }
    return {
      x: this.x1 + (this.x2 - this.x1) * clamped,
      y: this.y1 + (this.y2 - this.y1) * clamped,
      t: clamped,
    };
  }

  /**
   * Projects a world coordinate onto this rail segment and returns normalized t and distance.
   * @param {number} px
   * @param {number} py
   * @returns {{ x: number, y: number, t: number, distance: number }}
   */
  projectPoint(px, py) {
    if (this.type === RAIL_ORIENTATION.JUNCTION || this.length === 0) {
      return {
        x: this.x,
        y: this.y,
        t: 0,
        distance: Math.hypot(px - this.x, py - this.y),
      };
    }

    const dx = this.x2 - this.x1;
    const dy = this.y2 - this.y1;
    const lenSq = dx * dx + dy * dy;
    const rawT = ((px - this.x1) * dx + (py - this.y1) * dy) / lenSq;
    const t = Math.min(1, Math.max(0, rawT));
    const x = this.x1 + dx * t;
    const y = this.y1 + dy * t;
    return {
      x,
      y,
      t,
      distance: Math.hypot(px - x, py - y),
    };
  }

  /**
   * Checks whether a point lies within the interactive rail channel envelope.
   * @param {number} px
   * @param {number} py
   * @param {number} [tolerance]
   * @returns {boolean}
   */
  containsPoint(px, py, tolerance = this.railWidth * 0.75) {
    return this.projectPoint(px, py).distance <= tolerance;
  }

  /**
   * Checks if a junction switch-gate permits passage for the given rail axis.
   * @param {'horizontal' | 'vertical'} axis
   * @returns {boolean}
   */
  allowsAxis(axis) {
    if (!this.isSwitchGate || this.openAxis === SWITCH_AXIS.ALL) {
      return true;
    }
    return this.openAxis === axis;
  }

  /**
   * Toggles switch-gate orientation between horizontal and vertical (when applicable).
   */
  toggleSwitchAxis() {
    if (!this.isSwitchGate) {
      return this.openAxis;
    }
    this.openAxis =
      this.openAxis === SWITCH_AXIS.HORIZONTAL
        ? SWITCH_AXIS.VERTICAL
        : SWITCH_AXIS.HORIZONTAL;
    return this.openAxis;
  }

  /**
   * Renders a single segment across all five brass/plaster passes.
   * Prefer RailNetwork.render(ctx) when drawing interconnected segments.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this.renderPass(ctx, 'shadow');
    this.renderPass(ctx, 'brassOuter');
    this.renderPass(ctx, 'grooveWall');
    this.renderPass(ctx, 'groove');
    this.renderPass(ctx, 'hardware');
  }

  /**
   * Renders a specific architectural layer pass for seamless multi-rail composition.
   * @param {CanvasRenderingContext2D} ctx
   * @param {'shadow' | 'brassOuter' | 'grooveWall' | 'groove' | 'hardware'} pass
   */
  renderPass(ctx, pass) {
    if (this.type === RAIL_ORIENTATION.JUNCTION) {
      this._renderJunctionPass(ctx, pass);
      return;
    }
    this._renderLinearPass(ctx, pass);
  }

  _renderLinearPass(ctx, pass) {
    const isH = this.type === RAIL_ORIENTATION.HORIZONTAL;
    const halfW = this.railWidth * 0.5;
    const halfGroove = this.grooveWidth * 0.5;
    const startPad = this.endCaps.start === 'cap' ? halfW * 0.45 : 0;
    const endPad = this.endCaps.end === 'cap' ? halfW * 0.45 : 0;
    const x0 = isH ? this.x1 - startPad : this.x - halfW;
    const y0 = isH ? this.y - halfW : this.y1 - startPad;
    const w = isH ? this.length + startPad + endPad : this.railWidth;
    const h = isH ? this.railWidth : this.length + startPad + endPad;

    ctx.save();

    if (pass === 'shadow') {
      ctx.fillStyle = RAIL_COLORS.shadow;
      ctx.fillRect(x0 + 2, y0 + 5, w, h + 1);

      ctx.fillStyle = RAIL_COLORS.ironBacking;
      ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
      ctx.restore();
      return;
    }

    if (pass === 'brassOuter') {
      const grad = isH
        ? ctx.createLinearGradient(0, y0, 0, y0 + h)
        : ctx.createLinearGradient(x0, 0, x0 + w, 0);
      grad.addColorStop(0, RAIL_COLORS.brassLight);
      grad.addColorStop(0.28, RAIL_COLORS.brassMid);
      grad.addColorStop(0.76, RAIL_COLORS.brassDark);
      grad.addColorStop(1, RAIL_COLORS.brassLight);

      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, w, h);

      // Subtle bevel edge lines along outer brass rails.
      ctx.strokeStyle = 'rgba(255, 245, 210, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (isH) {
        ctx.moveTo(x0, y0 + 1.5);
        ctx.lineTo(x0 + w, y0 + 1.5);
      } else {
        ctx.moveTo(x0 + 1.5, y0);
        ctx.lineTo(x0 + 1.5, y0 + h);
      }
      ctx.stroke();

      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x0, y0, w, h);
      ctx.restore();
      return;
    }

    if (pass === 'grooveWall') {
      const gx = isH ? this.x1 : this.x - halfGroove;
      const gy = isH ? this.y - halfGroove : this.y1;
      const gw = isH ? this.length : this.grooveWidth;
      const gh = isH ? this.grooveWidth : this.length;

      ctx.fillStyle = RAIL_COLORS.grooveWall;
      ctx.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
      ctx.restore();
      return;
    }

    if (pass === 'groove') {
      const gx = isH ? this.x1 : this.x - halfGroove;
      const gy = isH ? this.y - halfGroove : this.y1;
      const gw = isH ? this.length : this.grooveWidth;
      const gh = isH ? this.grooveWidth : this.length;

      const plasterGrad = isH
        ? ctx.createLinearGradient(0, gy, 0, gy + gh)
        : ctx.createLinearGradient(gx, 0, gx + gw, 0);
      plasterGrad.addColorStop(0, RAIL_COLORS.groovePlasterBottom);
      plasterGrad.addColorStop(0.45, RAIL_COLORS.groovePlasterTop);
      plasterGrad.addColorStop(1, RAIL_COLORS.groovePlasterBottom);

      ctx.fillStyle = plasterGrad;
      ctx.fillRect(gx, gy, gw, gh);

      // Subtle brass guide wire and rhythmic spacing tick marks along channel floor.
      ctx.strokeStyle = RAIL_COLORS.grooveGuide;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.x1, this.y1);
      ctx.lineTo(this.x2, this.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(56, 40, 26, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let d = 36; d < this.length - 20; d += 48) {
        if (isH) {
          ctx.moveTo(this.x1 + d, this.y - halfGroove + 1);
          ctx.lineTo(this.x1 + d, this.y - halfGroove + 3.5);
          ctx.moveTo(this.x1 + d, this.y + halfGroove - 1);
          ctx.lineTo(this.x1 + d, this.y + halfGroove - 3.5);
        } else {
          ctx.moveTo(this.x - halfGroove + 1, this.y1 + d);
          ctx.lineTo(this.x - halfGroove + 3.5, this.y1 + d);
          ctx.moveTo(this.x + halfGroove - 1, this.y1 + d);
          ctx.lineTo(this.x + halfGroove - 3.5, this.y1 + d);
        }
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (pass === 'hardware') {
      // Brass end-stop caps at unconnected rail terminations.
      if (this.endCaps.start === 'cap') {
        this._drawEndCap(ctx, this.x1, this.y1, isH ? -1 : 0, isH ? 0 : -1);
      }
      if (this.endCaps.end === 'cap') {
        this._drawEndCap(ctx, this.x2, this.y2, isH ? 1 : 0, isH ? 0 : 1);
      }

      // Rivets along outer brass rail flanges.
      const flangeOffset = halfW - 3.5;
      for (let d = 48; d < this.length - 36; d += 96) {
        if (isH) {
          drawRivet(ctx, this.x1 + d, this.y - flangeOffset, 2.1);
          drawRivet(ctx, this.x1 + d, this.y + flangeOffset, 2.1);
        } else {
          drawRivet(ctx, this.x - flangeOffset, this.y1 + d, 2.1);
          drawRivet(ctx, this.x + flangeOffset, this.y1 + d, 2.1);
        }
      }

      // Pre-hardened stone obstacle blocks sealing segments of the rail.
      if (Array.isArray(this.obstacles) && this.obstacles.length > 0) {
        for (const obs of this.obstacles) {
          this._drawObstacleBlock(ctx, obs, isH);
        }
      }
      ctx.restore();
    }
  }

  _drawObstacleBlock(ctx, obs, isH) {
    const minT = Math.min(1, Math.max(0, obs.minT ?? 0));
    const maxT = Math.min(1, Math.max(0, obs.maxT ?? 0));
    if (maxT <= minT || this.length <= 0) {
      return;
    }

    const blockThickness = this.railWidth - 4;
    const halfT = blockThickness * 0.5;
    const startPx = minT * this.length;
    const spanPx = (maxT - minT) * this.length;
    const bx = isH ? this.x1 + startPx : this.x - halfT;
    const by = isH ? this.y - halfT : this.y1 + startPx;
    const bw = isH ? spanPx : blockThickness;
    const bh = isH ? blockThickness : spanPx;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 15, 10, 0.35)';
    ctx.fillRect(bx + 2, by + 3, bw, bh);

    const stoneGrad = isH
      ? ctx.createLinearGradient(0, by, 0, by + bh)
      : ctx.createLinearGradient(bx, 0, bx + bw, 0);
    stoneGrad.addColorStop(0, '#8d8476');
    stoneGrad.addColorStop(0.5, '#6d665b');
    stoneGrad.addColorStop(1, '#4c463d');

    ctx.fillStyle = stoneGrad;
    ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = '#2a2219';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, by, bw, bh);

    // Chiseled fracture marks indicating solid stone lockout.
    ctx.strokeStyle = 'rgba(34, 26, 19, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (isH) {
      ctx.moveTo(bx + bw * 0.25, by + 3);
      ctx.lineTo(bx + bw * 0.45, by + bh * 0.55);
      ctx.lineTo(bx + bw * 0.38, by + bh - 3);
      ctx.moveTo(bx + bw * 0.72, by + 4);
      ctx.lineTo(bx + bw * 0.6, by + bh - 4);
    } else {
      ctx.moveTo(bx + 3, by + bh * 0.28);
      ctx.lineTo(bx + bw * 0.55, by + bh * 0.48);
      ctx.lineTo(bx + bw - 3, by + bh * 0.38);
      ctx.moveTo(bx + 4, by + bh * 0.72);
      ctx.lineTo(bx + bw - 4, by + bh * 0.62);
    }
    ctx.stroke();

    // Inner brass clamp rim on the exposed face.
    ctx.fillStyle = RAIL_COLORS.brassMid;
    if (isH) {
      if (minT > 0.01) ctx.fillRect(bx - 2, by - 1, 4, bh + 2);
      if (maxT < 0.99) ctx.fillRect(bx + bw - 2, by - 1, 4, bh + 2);
    } else {
      if (minT > 0.01) ctx.fillRect(bx - 1, by - 2, bw + 2, 4);
      if (maxT < 0.99) ctx.fillRect(bx - 1, by + bh - 2, bw + 2, 4);
    }
    ctx.restore();
  }

  _drawEndCap(ctx, ex, ey, dirX, dirY) {
    const isH = dirX !== 0;
    const capThickness = 9;
    const capSpan = this.railWidth + 6;
    const cx = ex + dirX * (capThickness * 0.5 + 1);
    const cy = ey + dirY * (capThickness * 0.5 + 1);
    const w = isH ? capThickness : capSpan;
    const h = isH ? capSpan : capThickness;

    ctx.save();
    ctx.fillStyle = RAIL_COLORS.brassMid;
    ctx.fillRect(cx - w * 0.5, cy - h * 0.5, w, h);
    ctx.strokeStyle = RAIL_COLORS.brassRim;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - w * 0.5, cy - h * 0.5, w, h);

    if (isH) {
      drawRivet(ctx, cx, cy - 8, 2);
      drawRivet(ctx, cx, cy + 8, 2);
    } else {
      drawRivet(ctx, cx - 8, cy, 2);
      drawRivet(ctx, cx + 8, cy, 2);
    }
    ctx.restore();
  }

  _renderJunctionPass(ctx, pass) {
    const r = this.junctionRadius;
    const halfGroove = this.grooveWidth * 0.5;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (pass === 'shadow') {
      ctx.fillStyle = RAIL_COLORS.shadow;
      ctx.beginPath();
      ctx.arc(2, 5, r + 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = RAIL_COLORS.ironBacking;
      ctx.beginPath();
      ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (pass === 'brassOuter') {
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 3, 0, 0, r);
      grad.addColorStop(0, RAIL_COLORS.brassLight);
      grad.addColorStop(0.55, RAIL_COLORS.brassMid);
      grad.addColorStop(1, RAIL_COLORS.brassDark);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (pass === 'grooveWall') {
      const chamberR = halfGroove + 3;
      ctx.fillStyle = RAIL_COLORS.grooveWall;
      ctx.beginPath();
      ctx.arc(0, 0, chamberR + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (pass === 'groove') {
      // Open recessed plaster junction chamber seamlessly connecting intersecting rails.
      const chamberR = halfGroove + 3;
      ctx.fillStyle = RAIL_COLORS.groovePlasterTop;
      ctx.beginPath();
      ctx.arc(0, 0, chamberR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (pass === 'hardware') {
      // Ornate junction collar ring and four diagonal corner rivets.
      ctx.strokeStyle = 'rgba(240, 211, 139, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3.5, 0, Math.PI * 2);
      ctx.stroke();

      const rivetDist = r - 4.5;
      for (let i = 0; i < 4; i += 1) {
        const angle = Math.PI * 0.25 + (i * Math.PI) / 2;
        drawRivet(ctx, Math.cos(angle) * rivetDist, Math.sin(angle) * rivetDist, 2.0);
      }

      // Optional switch-gate indicator paddles for Level 5+ gated intersections.
      if (this.isSwitchGate) {
        this._drawSwitchGateOverlay(ctx, halfGroove);
      }

      ctx.restore();
    }
  }

  _drawSwitchGateOverlay(ctx, halfGroove) {
    const gateW = 4;
    const gateL = this.grooveWidth + 2;

    ctx.save();
    if (this.openAxis === SWITCH_AXIS.HORIZONTAL) {
      // Block vertical entry gates visually with warm bronze/terracotta bars.
      ctx.fillStyle = RAIL_COLORS.switchClosed;
      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1;
      for (const sy of [-halfGroove - 5, halfGroove + 1]) {
        ctx.fillRect(-gateL * 0.5, sy, gateL, gateW);
        ctx.strokeRect(-gateL * 0.5, sy, gateL, gateW);
      }
    } else if (this.openAxis === SWITCH_AXIS.VERTICAL) {
      // Block horizontal entry gates visually.
      ctx.fillStyle = RAIL_COLORS.switchClosed;
      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1;
      for (const sx of [-halfGroove - 5, halfGroove + 1]) {
        ctx.fillRect(sx, -gateL * 0.5, gateW, gateL);
        ctx.strokeRect(sx, -gateL * 0.5, gateW, gateL);
      }
    }
    ctx.restore();
  }
}

/**
 * Graph and multi-pass renderer for an interconnected network of horizontal,
 * vertical, and junction rail segments.
 */
class RailNetwork {
  /**
   * @param {Object} [options]
   * @param {Array<Object | RailSegment>} [options.segments]
   * @param {boolean} [options.autoJunctions]
   */
  constructor({ segments = [], autoJunctions = true } = {}) {
    this.segments = [];
    this.segmentMap = new Map();
    this.adjacency = new Map();
    this._orderedSegments = [];
    this._hasSwitchGates = false;
    this._renderCache = null;
    this._renderCacheScale = 0;

    for (const segSpec of segments) {
      this.addSegment(segSpec);
    }

    if (autoJunctions) {
      this.buildAutoJunctions();
    }
    this.rebuildTopology();
  }

  /**
   * Invalidates any cached offscreen rendering of the static rail geometry.
   */
  invalidateCache() {
    this._renderCache = null;
    this._renderCacheScale = 0;
  }

  /**
   * Adds a RailSegment (or raw spec object) to the network.
   * @param {Object | RailSegment} segSpec
   * @returns {RailSegment}
   */
  addSegment(segSpec) {
    const segment = segSpec instanceof RailSegment ? segSpec : new RailSegment(segSpec);
    if (this.segmentMap.has(segment.id)) {
      throw new Error(`Duplicate rail segment id: "${segment.id}"`);
    }
    this.segments.push(segment);
    this.segmentMap.set(segment.id, segment);
    this.adjacency.set(segment.id, new Set(segment.connectedIds));
    this.invalidateCache();
    return segment;
  }

  /**
   * Retrieves a rail segment by id.
   * @param {string} id
   * @returns {RailSegment | null}
   */
  getSegment(id) {
    return this.segmentMap.get(id) || null;
  }

  /**
   * Returns all segments matching a given orientation ('horizontal' | 'vertical' | 'junction').
   * @param {string} type
   * @returns {RailSegment[]}
   */
  getSegmentsByType(type) {
    return this.segments.filter((segment) => segment.type === type);
  }

  /**
   * Automatically inserts junction hubs where horizontal and vertical rails cross or meet
   * if no junction already exists at that intersection coordinate.
   */
  buildAutoJunctions() {
    const horizontals = this.getSegmentsByType(RAIL_ORIENTATION.HORIZONTAL);
    const verticals = this.getSegmentsByType(RAIL_ORIENTATION.VERTICAL);
    const existingJunctions = this.getSegmentsByType(RAIL_ORIENTATION.JUNCTION);

    const hasJunctionAt = (x, y) =>
      existingJunctions.some((j) => Math.hypot(j.x - x, j.y - y) <= EPSILON * 2);

    let autoCounter = 1;
    for (const hRail of horizontals) {
      for (const vRail of verticals) {
        const withinX =
          vRail.x >= hRail.x1 - EPSILON && vRail.x <= hRail.x2 + EPSILON;
        const withinY =
          hRail.y >= vRail.y1 - EPSILON && hRail.y <= vRail.y2 + EPSILON;
        if (withinX && withinY && !hasJunctionAt(vRail.x, hRail.y)) {
          let id = `junction-auto-${autoCounter}`;
          while (this.segmentMap.has(id)) {
            autoCounter += 1;
            id = `junction-auto-${autoCounter}`;
          }
          autoCounter += 1;
          const junction = this.addSegment({
            id,
            type: RAIL_ORIENTATION.JUNCTION,
            x: vRail.x,
            y: hRail.y,
          });
          existingJunctions.push(junction);
        }
      }
    }
  }

  /**
   * Recomputes segment adjacency, junction anchor parameters, and open/capped rail ends.
   */
  rebuildTopology() {
    for (const segment of this.segments) {
      segment.junctionRefs = [];
      segment.endCaps = { start: 'cap', end: 'cap' };
      this.adjacency.set(segment.id, new Set(segment.connectedIds));
    }

    const linearRails = this.segments.filter(
      (s) => s.type === RAIL_ORIENTATION.HORIZONTAL || s.type === RAIL_ORIENTATION.VERTICAL
    );
    const junctions = this.getSegmentsByType(RAIL_ORIENTATION.JUNCTION);

    const link = (aId, bId) => {
      if (aId === bId) return;
      this.adjacency.get(aId)?.add(bId);
      this.adjacency.get(bId)?.add(aId);
      this.segmentMap.get(aId)?.connectedIds.add(bId);
      this.segmentMap.get(bId)?.connectedIds.add(aId);
    };

    // Connect linear rails with junctions lying on them.
    for (const rail of linearRails) {
      for (const junction of junctions) {
        const proj = rail.projectPoint(junction.x, junction.y);
        if (proj.distance <= EPSILON * 2) {
          link(rail.id, junction.id);
          rail.junctionRefs.push({ junctionId: junction.id, t: proj.t, x: junction.x, y: junction.y });

          if (Math.hypot(junction.x - rail.x1, junction.y - rail.y1) <= EPSILON * 2) {
            rail.endCaps.start = 'junction';
          }
          if (Math.hypot(junction.x - rail.x2, junction.y - rail.y2) <= EPSILON * 2) {
            rail.endCaps.end = 'junction';
          }
        }
      }
      rail.junctionRefs.sort((a, b) => a.t - b.t);
    }

    // Link linear rails that share a junction directly as traversal neighbors.
    for (const junction of junctions) {
      const attached = [...(this.adjacency.get(junction.id) || [])];
      for (let i = 0; i < attached.length; i += 1) {
        for (let j = i + 1; j < attached.length; j += 1) {
          link(attached[i], attached[j]);
        }
      }
    }

    // Connect collinear or touching endpoints directly even if no explicit junction sits there.
    for (let i = 0; i < linearRails.length; i += 1) {
      for (let j = i + 1; j < linearRails.length; j += 1) {
        const a = linearRails[i];
        const b = linearRails[j];
        const ptsA = [
          { x: a.x1, y: a.y1, end: 'start' },
          { x: a.x2, y: a.y2, end: 'end' },
        ];
        const ptsB = [
          { x: b.x1, y: b.y1, end: 'start' },
          { x: b.x2, y: b.y2, end: 'end' },
        ];
        for (const pa of ptsA) {
          for (const pb of ptsB) {
            if (Math.hypot(pa.x - pb.x, pa.y - pb.y) <= EPSILON * 2) {
              link(a.id, b.id);
              a.endCaps[pa.end] = 'junction';
              b.endCaps[pb.end] = 'junction';
            }
          }
        }
      }
    }

    this._orderedSegments = [...linearRails, ...junctions];
    this._hasSwitchGates = junctions.some((j) => j.isSwitchGate);
    this.invalidateCache();
  }

  /**
   * Returns connected segment ids for a given segment id.
   * @param {string} segmentId
   * @returns {string[]}
   */
  getConnectedIds(segmentId) {
    return [...(this.adjacency.get(segmentId) || [])];
  }

  /**
   * Returns whether two segments are connected (respecting switch-gate junctions if any).
   * @param {string} fromId
   * @param {string} toId
   * @returns {boolean}
   */
  canTraverse(fromId, toId) {
    const neighbors = this.adjacency.get(fromId);
    if (!neighbors || !neighbors.has(toId)) {
      return false;
    }

    const fromSeg = this.getSegment(fromId);
    const toSeg = this.getSegment(toId);
    if (!fromSeg || !toSeg) {
      return false;
    }

    if (fromSeg.type === RAIL_ORIENTATION.JUNCTION && toSeg.type !== RAIL_ORIENTATION.JUNCTION) {
      return fromSeg.allowsAxis(toSeg.type);
    }
    if (toSeg.type === RAIL_ORIENTATION.JUNCTION && fromSeg.type !== RAIL_ORIENTATION.JUNCTION) {
      return toSeg.allowsAxis(fromSeg.type);
    }

    // Direct linear-to-linear traversal across an intermediate switch-gate junction.
    if (
      fromSeg.type !== RAIL_ORIENTATION.JUNCTION &&
      toSeg.type !== RAIL_ORIENTATION.JUNCTION &&
      fromSeg.type !== toSeg.type
    ) {
      for (const ref of fromSeg.junctionRefs) {
        const j = this.getSegment(ref.junctionId);
        if (j && this.adjacency.get(j.id)?.has(toId)) {
          if (!j.allowsAxis(fromSeg.type) || !j.allowsAxis(toSeg.type)) {
            return false;
          }
        }
      }
    }

    return true;
  }

  /**
   * Finds the closest point across the rail network to world coordinate (px, py).
   * @param {number} px
   * @param {number} py
   * @param {number} [maxDistance]
   * @returns {{ segment: RailSegment, t: number, x: number, y: number, distance: number } | null}
   */
  findNearestPoint(px, py, maxDistance = Infinity) {
    let best = null;
    for (const segment of this.segments) {
      const proj = segment.projectPoint(px, py);
      if (proj.distance <= maxDistance && (!best || proj.distance < best.distance)) {
        best = {
          segment,
          t: proj.t,
          x: proj.x,
          y: proj.y,
          distance: proj.distance,
        };
      }
    }
    return best;
  }

  /**
   * Renders the entire interconnected rail network using five layered passes,
   * caching static geometry offscreen for lightweight 60 FPS frame budgets.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [dpr]
   */
  render(ctx, dpr = 1) {
    if (this.segments.length === 0) {
      return;
    }

    const ordered = this._orderedSegments.length > 0 ? this._orderedSegments : this.segments;
    if (!this._hasSwitchGates && typeof ctx.drawImage === 'function') {
      const targetScale = Math.min(2, Math.max(1, Math.ceil(dpr || 1)));
      if (this._ensureRenderCache(targetScale, ordered)) {
        ctx.drawImage(this._renderCache, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        return;
      }
    }

    this._renderOrderedPasses(ctx, ordered);
  }

  _ensureRenderCache(scale, ordered) {
    if (this._renderCache && this._renderCacheScale === scale) {
      return true;
    }
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return false;
    }
    const cacheCanvas = document.createElement('canvas');
    cacheCanvas.width = LOGICAL_WIDTH * scale;
    cacheCanvas.height = LOGICAL_HEIGHT * scale;
    const offCtx = cacheCanvas.getContext('2d');
    if (!offCtx) {
      return false;
    }

    offCtx.save();
    offCtx.scale(scale, scale);
    this._renderOrderedPasses(offCtx, ordered);
    offCtx.restore();

    this._renderCache = cacheCanvas;
    this._renderCacheScale = scale;
    return true;
  }

  _renderOrderedPasses(ctx, ordered) {
    for (const pass of ['shadow', 'brassOuter', 'grooveWall', 'groove', 'hardware']) {
      for (const segment of ordered) {
        segment.renderPass(ctx, pass);
      }
    }
  }
}

    return { RAIL_ORIENTATION, SWITCH_AXIS, formatRailLabel, RailSegment, RailNetwork };
  })();

  __mods['src/entities/Node.js'] = (function () {
const { RAIL_ORIENTATION } = __mods['src/entities/Rail.js'];

const NODE_CHARGE = Object.freeze({
  POSITIVE: '+',
  NEGATIVE: '-',
});

const DEFAULT_NODE_RADIUS = 21;

const POSITIVE_THEME = Object.freeze({
  haloInner: 'rgba(255, 214, 98, 0.56)',
  haloMid: 'rgba(232, 165, 44, 0.22)',
  haloOuter: 'rgba(232, 165, 44, 0)',
  rimLight: '#f6d884',
  rimMid: '#cb9332',
  rimDark: '#754c12',
  outline: '#2e1d0a',
  tesserae: ['#f6d467', '#e5b03e', '#d38a26', '#fae28a'],
  grout: '#6e4915',
  coreBg: '#fff3ce',
  glyph: '#5a3609',
  focusRing: '#ffe596',
});

const NEGATIVE_THEME = Object.freeze({
  haloInner: 'rgba(104, 178, 250, 0.52)',
  haloMid: 'rgba(46, 108, 186, 0.22)',
  haloOuter: 'rgba(46, 108, 186, 0)',
  rimLight: '#b3cde8',
  rimMid: '#5a7ea6',
  rimDark: '#23364f',
  outline: '#101b29',
  tesserae: ['#2a5d99', '#3b79bf', '#1f4575', '#4b8cd4'],
  grout: '#15273f',
  coreBg: '#d8e8fa',
  glyph: '#112a4a',
  pyriteFleck: '#e4be66',
  focusRing: '#9cd0ff',
});

/**
 * Normalizes polarity inputs ('+', 'positive', 1, '-', 'negative', -1) to '+' or '-'.
 * @param {string | number} rawCharge
 * @returns {'+' | '-'}
 */
function normalizeCharge(rawCharge) {
  if (rawCharge === '+' || rawCharge === 'positive' || rawCharge === 1) {
    return NODE_CHARGE.POSITIVE;
  }
  if (rawCharge === '-' || rawCharge === 'negative' || rawCharge === -1) {
    return NODE_CHARGE.NEGATIVE;
  }
  throw new Error(`Invalid node charge: "${rawCharge}"`);
}

function hashIdToPhase(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 360;
  }
  return (hash * Math.PI) / 180;
}

function traceMedallionShape(ctx, radius, isPositive, yOffset = 0) {
  ctx.beginPath();
  if (isPositive) {
    ctx.arc(0, yOffset, radius, 0, Math.PI * 2);
    return;
  }
  // Distinct chamfered octagonal shield profile for negative polarity (shape-differentiated accessibility).
  const cut = radius * 0.42;
  const r = radius * 0.98;
  ctx.moveTo(-r + cut, yOffset - r);
  ctx.lineTo(r - cut, yOffset - r);
  ctx.lineTo(r, yOffset - r + cut);
  ctx.lineTo(r, yOffset + r - cut);
  ctx.lineTo(r - cut, yOffset + r);
  ctx.lineTo(-r + cut, yOffset + r);
  ctx.lineTo(-r, yOffset + r - cut);
  ctx.lineTo(-r, yOffset - r + cut);
  ctx.closePath();
}

/**
 * Represents a movable charged mosaic tile ('+' Sun-Gold or '-' Lapis-Lazuli)
 * snapped to a RailNetwork segment with glow halos and tactile Renaissance tesserae.
 */
class ChargedNode {
  /**
   * @param {Object} spec
   * @param {string} spec.id
   * @param {'+' | '-' | 'positive' | 'negative' | 1 | -1} spec.charge
   * @param {string | null} [spec.railId]
   * @param {number} [spec.t]
   * @param {number} [spec.x]
   * @param {number} [spec.y]
   * @param {number} [spec.radius]
   * @param {import('./Rail.js').RailNetwork | null} [spec.railNetwork]
   */
  constructor({
    id,
    charge,
    railId = null,
    t = 0.5,
    x = 0,
    y = 0,
    radius = DEFAULT_NODE_RADIUS,
    slotNumber = null,
    railNetwork = null,
  }) {
    if (!id) {
      throw new Error('ChargedNode requires a non-empty id.');
    }

    this.id = String(id);
    this.charge = normalizeCharge(charge);
    this.railId = railId ? String(railId) : null;
    this.t = Math.min(1, Math.max(0, t));
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.slotNumber = slotNumber;

    this.isDragging = false;
    this.isHovered = false;
    this.isSelected = false;
    this.isLocked = false;
    this.isShortCircuited = false;
    this.resonanceGlow = 0;
    this.pulsePhase = hashIdToPhase(this.id);

    if (railNetwork && this.railId) {
      this.snapToRail(railNetwork, this.railId, this.t);
    }

    this.homeRailId = this.railId;
    this.homeT = this.t;
  }

  /**
   * Returns true if both nodes carry identical charge ('+'/'+' or '-'/'-').
   * @param {ChargedNode} other
   * @returns {boolean}
   */
  sharesPolarityWith(other) {
    return Boolean(other && other.charge === this.charge);
  }

  /**
   * Snaps this node to a specific rail segment and normalized position t in [0, 1].
   * @param {import('./Rail.js').RailNetwork} railNetwork
   * @param {string} railId
   * @param {number} [t]
   * @returns {{ x: number, y: number, railId: string, t: number }}
   */
  snapToRail(railNetwork, railId, t = 0.5) {
    if (!railNetwork) {
      throw new Error('snapToRail requires a RailNetwork.');
    }
    const segment = railNetwork.getSegment(railId);
    if (!segment) {
      throw new Error(`Cannot snap node "${this.id}" to unknown rail "${railId}".`);
    }

    const clampedT = segment.type === RAIL_ORIENTATION.JUNCTION ? 0 : Math.min(1, Math.max(0, t));
    const pt = segment.getPointAt(clampedT);
    this.railId = segment.id;
    this.t = pt.t;
    this.x = pt.x;
    this.y = pt.y;
    return { x: this.x, y: this.y, railId: this.railId, t: this.t };
  }

  /**
   * Re-synchronizes world coordinates (x, y) from current (railId, t).
   * @param {import('./Rail.js').RailNetwork} railNetwork
   */
  syncPosition(railNetwork) {
    if (!railNetwork || !this.railId) {
      return;
    }
    const segment = railNetwork.getSegment(this.railId);
    if (!segment) {
      return;
    }
    const pt = segment.getPointAt(this.t);
    this.x = pt.x;
    this.y = pt.y;
  }

  /**
   * Snaps this node to the nearest point on the RailNetwork within maxDistance.
   * Prefers linear horizontal/vertical segments over point junctions when both coincide.
   * @param {import('./Rail.js').RailNetwork} railNetwork
   * @param {number} px
   * @param {number} py
   * @param {number} [maxDistance]
   * @param {{ preferLinear?: boolean }} [options]
   * @returns {{ railId: string, t: number, x: number, y: number, distance: number } | null}
   */
  snapToPoint(railNetwork, px, py, maxDistance = Infinity, options = {}) {
    if (!railNetwork) {
      return null;
    }
    const { preferLinear = true } = options;

    let best = null;
    for (const segment of railNetwork.segments) {
      if (preferLinear && segment.type === RAIL_ORIENTATION.JUNCTION) {
        continue;
      }
      const proj = segment.projectPoint(px, py);
      if (proj.distance <= maxDistance && (!best || proj.distance < best.distance)) {
        best = {
          segment,
          t: proj.t,
          x: proj.x,
          y: proj.y,
          distance: proj.distance,
        };
      }
    }

    if (!best && preferLinear) {
      best = railNetwork.findNearestPoint(px, py, maxDistance);
    }
    if (!best) {
      return null;
    }

    this.railId = best.segment.id;
    this.t = best.t;
    this.x = best.x;
    this.y = best.y;
    return {
      railId: this.railId,
      t: this.t,
      x: this.x,
      y: this.y,
      distance: best.distance,
    };
  }

  /**
   * Restores the node to its initial spawn rail and position.
   * @param {import('./Rail.js').RailNetwork} railNetwork
   */
  resetToHome(railNetwork) {
    this.isDragging = false;
    this.isHovered = false;
    this.isSelected = false;
    this.isLocked = false;
    this.isShortCircuited = false;
    this.resonanceGlow = 0;
    if (railNetwork && this.homeRailId) {
      this.snapToRail(railNetwork, this.homeRailId, this.homeT);
    }
  }

  /**
   * Hit-tests whether a logical coordinate falls inside the node's interactive disc.
   * @param {number} px
   * @param {number} py
   * @param {number} [extraPadding]
   * @returns {boolean}
   */
  containsPoint(px, py, extraPadding = 6) {
    return Math.hypot(px - this.x, py - this.y) <= this.radius + extraPadding;
  }

  /**
   * Renders the mosaic tile, glow halo, bezel, tessera inlay, and polarity symbol.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [elapsed]
   */
  render(ctx, elapsed = 0) {
    const isPositive = this.charge === NODE_CHARGE.POSITIVE;
    const theme = isPositive ? POSITIVE_THEME : NEGATIVE_THEME;

    const liftScale = this.isDragging ? 1.07 : this.isHovered ? 1.035 : 1;
    const r = this.radius;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8 + this.pulsePhase);
    const activeBoost = this.isDragging ? 0.35 : this.isHovered ? 0.2 : 0;
    const resonanceBoost = Math.min(0.4, Math.max(0, this.resonanceGlow) * 0.4);

    ctx.save();
    ctx.translate(this.x, this.y);

    // 1. Ambient charge glow halo.
    const haloRadius = r * (1.95 + pulse * 0.2 + activeBoost * 0.45 + resonanceBoost * 0.4);
    const haloGrad = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, haloRadius);
    if (this.isShortCircuited) {
      haloGrad.addColorStop(0, 'rgba(225, 72, 46, 0.78)');
      haloGrad.addColorStop(0.55, 'rgba(214, 96, 44, 0.32)');
      haloGrad.addColorStop(1, 'rgba(214, 96, 44, 0)');
    } else {
      haloGrad.addColorStop(0, theme.haloInner);
      haloGrad.addColorStop(0.52, theme.haloMid);
      haloGrad.addColorStop(1, theme.haloOuter);
    }
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Scale lift for active hover/drag.
    ctx.scale(liftScale, liftScale);

    // 2. Soft drop shadow onto the underlying rail track.
    ctx.fillStyle = this.isDragging ? 'rgba(18, 13, 8, 0.48)' : 'rgba(18, 13, 8, 0.36)';
    traceMedallionShape(ctx, r + 1.5, isPositive, this.isDragging ? 5.5 : 3.5);
    ctx.fill();

    // 3. Keyboard selection reticle & hover/drag focus ring.
    if (this.isSelected && !this.isDragging) {
      ctx.save();
      ctx.strokeStyle = theme.focusRing;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      traceMedallionShape(ctx, r + 6.5, isPositive, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (this.isDragging || this.isHovered) {
      ctx.strokeStyle = theme.focusRing;
      ctx.lineWidth = this.isDragging ? 2.2 : 1.5;
      traceMedallionShape(ctx, r + 4, isPositive, 0);
      ctx.stroke();
    }

    // 4. Outer metallic medallion rim (circular brass sun for '+', octagonal steel shield for '-').
    const rimGrad = ctx.createLinearGradient(-r, -r, r, r);
    rimGrad.addColorStop(0, theme.rimLight);
    rimGrad.addColorStop(0.5, theme.rimMid);
    rimGrad.addColorStop(1, theme.rimDark);

    ctx.fillStyle = rimGrad;
    traceMedallionShape(ctx, r, isPositive, 0);
    ctx.fill();

    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 1.6;
    traceMedallionShape(ctx, r, isPositive, 0);
    ctx.stroke();

    // 5. Interior mosaic tesserae inlay (distinct geometry per polarity).
    const mosaicR = r - 3.6;
    if (isPositive) {
      this._drawSunGoldMosaic(ctx, mosaicR, theme);
    } else {
      this._drawLapisMosaic(ctx, mosaicR, theme);
    }

    // 6. Specular ceramic mosaic glaze highlight along top-left rim.
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (isPositive) {
      ctx.arc(0, 0, mosaicR - 1, Math.PI * 1.05, Math.PI * 1.68);
    } else {
      const hr = mosaicR * 0.92;
      ctx.moveTo(-hr, -hr * 0.25);
      ctx.lineTo(-hr * 0.55, -hr);
      ctx.lineTo(hr * 0.45, -hr);
    }
    ctx.stroke();

    // 7. Central polarity boss and crisp '+' or '-' symbol.
    this._drawPolarityEmblem(ctx, r, isPositive, theme);

    // 8. Optional hardened plaster lock ring indicator.
    if (this.isLocked) {
      ctx.strokeStyle = 'rgba(182, 174, 158, 0.92)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      traceMedallionShape(ctx, r + 1.5, isPositive, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 9. Compact numeric key slot badge (1-6) for keyboard selection visibility.
    if (typeof this.slotNumber === 'number' && this.slotNumber >= 1) {
      const bx = r * 0.78;
      const by = r * 0.78;
      ctx.fillStyle = this.isSelected ? theme.focusRing : '#1d242e';
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.isSelected ? '#1a140d' : '#f2e6cf';
      ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(this.slotNumber), bx, by + 0.5);
    }

    ctx.restore();
  }

  _drawSunGoldMosaic(ctx, mosaicR, theme) {
    // 12 radial sunburst tessera wedges separated by warm bronze grout lines.
    const wedges = 12;
    const step = (Math.PI * 2) / wedges;
    const innerR = mosaicR * 0.44;

    ctx.save();
    ctx.fillStyle = theme.grout;
    ctx.beginPath();
    ctx.arc(0, 0, mosaicR, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < wedges; i += 1) {
      const a0 = i * step + 0.03;
      const a1 = (i + 1) * step - 0.03;
      ctx.fillStyle = theme.tesserae[i % theme.tesserae.length];
      ctx.beginPath();
      ctx.arc(0, 0, mosaicR - 0.8, a0, a1);
      ctx.arc(0, 0, innerR, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }

    // Gold leaf outer ring teeth at cardinal points.
    ctx.fillStyle = theme.rimLight;
    for (let k = 0; k < 4; k += 1) {
      const ang = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(
        Math.cos(ang) * (mosaicR + 1.7),
        Math.sin(ang) * (mosaicR + 1.7),
        1.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLapisMosaic(ctx, mosaicR, theme) {
    // Deep lapis-lazuli inlaid square/diamond tessera pattern clipped inside octagonal shield.
    ctx.save();
    traceMedallionShape(ctx, mosaicR, false, 0);
    ctx.clip();

    ctx.fillStyle = theme.grout;
    ctx.fillRect(-mosaicR, -mosaicR, mosaicR * 2, mosaicR * 2);

    ctx.rotate(Math.PI * 0.25);
    const cell = 7.2;
    const half = Math.ceil(mosaicR / cell) + 1;
    let idx = 0;
    for (let gx = -half; gx <= half; gx += 1) {
      for (let gy = -half; gy <= half; gy += 1) {
        const x = gx * cell - cell * 0.5 + 0.7;
        const y = gy * cell - cell * 0.5 + 0.7;
        ctx.fillStyle = theme.tesserae[(Math.abs(gx * 3 + gy * 5) + idx) % theme.tesserae.length];
        ctx.fillRect(x, y, cell - 1.4, cell - 1.4);

        // Authentic gold pyrite fleck in select lapis tesserae.
        if ((gx + gy * 2) % 3 === 0) {
          ctx.fillStyle = theme.pyriteFleck;
          ctx.fillRect(x + 1.4, y + 1.4, 1.4, 1.4);
        }
        idx += 1;
      }
    }
    ctx.restore();
  }

  _drawPolarityEmblem(ctx, r, isPositive, theme) {
    const bossR = r * 0.48;

    ctx.save();
    ctx.fillStyle = theme.coreBg;
    ctx.beginPath();
    if (isPositive) {
      ctx.arc(0, 0, bossR, 0, Math.PI * 2);
    } else {
      // Subtle diamond plaque for '-' to reinforce shape differentiation alongside color.
      ctx.moveTo(0, -bossR * 1.08);
      ctx.lineTo(bossR * 1.08, 0);
      ctx.lineTo(0, bossR * 1.08);
      ctx.lineTo(-bossR * 1.08, 0);
      ctx.closePath();
    }
    ctx.fill();

    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Crisp '+' or '-' glyph bar.
    const arm = bossR * 0.56;
    ctx.strokeStyle = theme.glyph;
    ctx.lineWidth = 2.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    if (isPositive) {
      ctx.moveTo(0, -arm);
      ctx.lineTo(0, arm);
    }
    ctx.stroke();
    ctx.restore();
  }
}

    return { NODE_CHARGE, normalizeCharge, ChargedNode };
  })();

  __mods['src/entities/Platform.js'] = (function () {
const { NODE_CHARGE } = __mods['src/entities/Node.js'];

const DEFAULT_MIN_BPM = 50;
const DEFAULT_MAX_BPM = 140;
const DEFAULT_IDLE_BPM = 36;
const DEFAULT_BPM_TOLERANCE = 4.5;
const DEFAULT_PHASE_TOLERANCE = 0.14;
const DEFAULT_LOCK_HOLD_SEC = 0.45;
const SLEW_RATE = 14;

/**
 * Computes shortest signed circular phase difference in [-0.5, 0.5].
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function wrapPhaseDiff(a, b) {
  let diff = (((a - b) % 1) + 1) % 1;
  if (diff > 0.5) {
    diff -= 1;
  }
  return diff;
}

/**
 * Returns true when every platform in the list has achieved full cadence synchronization lock.
 * @param {ScaffoldPlatform[]} platforms
 * @returns {boolean}
 */
function areAllPlatformsSynced(platforms) {
  return Array.isArray(platforms) && platforms.length > 0 && platforms.every((p) => p.isLockedInSync);
}

/**
 * Hanging Renaissance scaffold platform whose oscillation frequency and phase
 * are modulated by ChargedNode positions on coupled rails, locking into sync
 * when aligned with the active Metronome cadence.
 */
class ScaffoldPlatform {
  /**
   * @param {Object} spec
   * @param {string} spec.id
   * @param {string} [spec.label]
   * @param {number} spec.anchorX
   * @param {number} spec.anchorY
   * @param {number} [spec.width]
   * @param {number} [spec.height]
   * @param {number} [spec.amplitude]
   * @param {'vertical' | 'horizontal'} [spec.axis]
   * @param {string[]} [spec.coupledRailIds]
   * @param {string[]} [spec.freqRailIds]
   * @param {string[]} [spec.phaseRailIds]
   * @param {number} [spec.minBpm]
   * @param {number} [spec.maxBpm]
   * @param {number} [spec.idleBpm]
   * @param {number} [spec.bpmTolerance]
   * @param {number} [spec.phaseTolerance]
   * @param {number} [spec.lockHoldDuration]
   * @param {number} [spec.initialPhase]
   */
  constructor({
    id,
    label = 'Scaffold',
    anchorX,
    anchorY,
    width = 80,
    height = 16,
    amplitude = 34,
    axis = 'vertical',
    coupledRailIds = [],
    freqRailIds = null,
    phaseRailIds = null,
    minBpm = DEFAULT_MIN_BPM,
    maxBpm = DEFAULT_MAX_BPM,
    idleBpm = DEFAULT_IDLE_BPM,
    bpmTolerance = DEFAULT_BPM_TOLERANCE,
    phaseTolerance = DEFAULT_PHASE_TOLERANCE,
    lockHoldDuration = DEFAULT_LOCK_HOLD_SEC,
    initialPhase = 0,
  }) {
    if (!id) {
      throw new Error('ScaffoldPlatform requires a non-empty id.');
    }

    this.id = String(id);
    this.label = label;
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.width = width;
    this.height = height;
    this.amplitude = amplitude;
    this.axis = axis;

    const baseRails = Array.isArray(coupledRailIds) ? [...coupledRailIds] : [];
    this.freqRailIds = Array.isArray(freqRailIds) ? [...freqRailIds] : baseRails;
    this.phaseRailIds = Array.isArray(phaseRailIds) ? [...phaseRailIds] : baseRails;

    this.minBpm = minBpm;
    this.maxBpm = maxBpm;
    this.idleBpm = idleBpm;
    this.bpmTolerance = bpmTolerance;
    this.phaseTolerance = phaseTolerance;
    this.lockHoldDuration = Math.max(0.05, lockHoldDuration);
    this.initialPhase = initialPhase;

    this.reset();
  }

  /**
   * Resets dynamic cadence, phase, and synchronization lock state.
   */
  reset() {
    this.effectiveBpm = this.idleBpm;
    this.targetBpm = this.idleBpm;
    this.phaseAccumulator = this.initialPhase;
    this.phaseBias = 0;
    this.targetPhaseBias = 0;
    this.hasFreqDriver = false;
    this.hasPhaseDriver = false;

    this.freqError = Infinity;
    this.phaseError = 0.5;
    this.isFreqMatched = false;
    this.isAligned = false;
    this.isLockedInSync = false;
    this.syncProgress = 0;
    this.beatFlash = 0;

    this.x = this.anchorX;
    this.y = this.anchorY;
  }

  /**
   * Returns normalized total phase [0, 1) including node-driven phase bias.
   */
  getEffectivePhase() {
    return (((this.phaseAccumulator + this.phaseBias) % 1) + 1) % 1;
  }

  /**
   * Updates node-to-platform coupling, oscillation kinematics, and metronome sync status.
   * @param {number} dt
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   * @param {import('../systems/Metronome.js').Metronome} metronome
   */
  update(dt, nodes, metronome) {
    if (dt <= 0) {
      return;
    }

    this._sampleNodeCoupling(nodes);

    const blend = 1 - Math.exp(-SLEW_RATE * dt);
    this.effectiveBpm += (this.targetBpm - this.effectiveBpm) * blend;
    this.phaseBias += (this.targetPhaseBias - this.phaseBias) * blend;

    const prevTotalPhase = this.phaseAccumulator + this.phaseBias;
    this.phaseAccumulator += (this.effectiveBpm / 60) * dt;
    const nextTotalPhase = this.phaseAccumulator + this.phaseBias;

    if (Math.floor(nextTotalPhase) > Math.floor(prevTotalPhase)) {
      this.beatFlash = 1;
    }
    this.beatFlash = Math.max(0, this.beatFlash - dt * 3.8);

    this._evaluateSynchronization(dt, metronome);

    const wave = Math.sin(this.getEffectivePhase() * Math.PI * 2);
    if (this.axis === 'horizontal') {
      this.x = this.anchorX + wave * this.amplitude;
      this.y = this.anchorY;
    } else {
      this.x = this.anchorX;
      this.y = this.anchorY + wave * this.amplitude;
    }
  }

  _sampleNodeCoupling(nodes) {
    const freqSet = new Set(this.freqRailIds);
    const phaseSet = new Set(this.phaseRailIds);

    let posCount = 0;
    let posTSum = 0;
    let negCount = 0;
    let negTSum = 0;

    if (Array.isArray(nodes)) {
      for (const node of nodes) {
        if (!node || !node.railId) continue;
        if (node.charge === NODE_CHARGE.POSITIVE && freqSet.has(node.railId)) {
          posCount += 1;
          posTSum += node.t;
        } else if (node.charge === NODE_CHARGE.NEGATIVE && phaseSet.has(node.railId)) {
          negCount += 1;
          negTSum += node.t;
        }
      }
    }

    if (posCount > 0) {
      const avgT = Math.min(1, Math.max(0, posTSum / posCount));
      this.targetBpm = this.minBpm + avgT * (this.maxBpm - this.minBpm);
      this.hasFreqDriver = true;
    } else {
      this.targetBpm = this.idleBpm;
      this.hasFreqDriver = false;
    }

    if (negCount > 0) {
      const avgNegT = Math.min(1, Math.max(0, negTSum / negCount));
      this.targetPhaseBias = avgNegT - 0.5;
      this.hasPhaseDriver = true;
    } else {
      this.hasPhaseDriver = false;
    }
  }

  _evaluateSynchronization(dt, metronome) {
    if (!metronome || !this.hasFreqDriver) {
      this.freqError = Infinity;
      this.phaseError = 0.5;
      this.isFreqMatched = false;
      this.isAligned = false;
      this.isLockedInSync = false;
      this.syncProgress = Math.max(0, this.syncProgress - dt * 1.5);
      return;
    }

    const metBpm = metronome.currentBpm;
    const metPhase = metronome.getBeatPhase();
    const platPhase = this.getEffectivePhase();

    this.freqError = Math.abs(this.effectiveBpm - metBpm);
    const signedPhaseDiff = wrapPhaseDiff(platPhase, metPhase);
    this.phaseError = Math.abs(signedPhaseDiff);
    this.isFreqMatched = this.freqError <= this.bpmTolerance;

    // If already locked in and frequency remains matched while '-' isn't actively driving
    // this platform elsewhere, preserve brass escapement beat lock.
    const holdExistingLock = this.isLockedInSync && this.isFreqMatched && !this.hasPhaseDriver;
    const phaseInWindow = this.phaseError <= this.phaseTolerance || !this.hasPhaseDriver;

    this.isAligned = this.isFreqMatched && (phaseInWindow || holdExistingLock);

    if (this.isAligned) {
      this.syncProgress = Math.min(1, this.syncProgress + dt / this.lockHoldDuration);
      if (this.syncProgress >= 1) {
        this.isLockedInSync = true;
      }
      // Subtle escapement magnetic damping draws residual phase error smoothly to zero.
      this.phaseAccumulator -= signedPhaseDiff * Math.min(1, dt * 6);
    } else {
      this.syncProgress = Math.max(0, this.syncProgress - dt * 1.4);
      if (this.syncProgress < 0.75 || !this.isFreqMatched) {
        this.isLockedInSync = false;
      }
    }
  }

  /**
   * Renders the fixed rigging datum frame, suspension ropes, wooden/brass platform gondola,
   * and live cadence/phase lock telemetry gauge.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../systems/Metronome.js').Metronome | null} [metronome]
   */
  render(ctx, metronome = null) {
    const ax = this.anchorX;
    const ay = this.anchorY;
    const halfW = this.width * 0.5;
    const halfH = this.height * 0.5;

    ctx.save();

    // 1. Vertical travel guide rail & golden datum bracket behind the platform.
    const travelSpan = this.amplitude + 12;
    ctx.strokeStyle = 'rgba(42, 31, 21, 0.28)';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (this.axis === 'horizontal') {
      ctx.moveTo(ax - travelSpan, ay);
      ctx.lineTo(ax + travelSpan, ay);
    } else {
      ctx.moveTo(ax, ay - travelSpan);
      ctx.lineTo(ax, ay + travelSpan);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Stationary center datum pointer chevrons.
    const bracketColor = this.isLockedInSync
      ? '#6fd18f'
      : this.isFreqMatched
        ? '#f0cb72'
        : 'rgba(201, 152, 63, 0.6)';
    ctx.fillStyle = bracketColor;
    ctx.strokeStyle = '#251a10';
    ctx.lineWidth = 1.1;
    for (const side of [-1, 1]) {
      const bx = ax + side * (halfW + 9);
      ctx.beginPath();
      ctx.moveTo(bx, ay);
      ctx.lineTo(bx + side * 8, ay - 5);
      ctx.lineTo(bx + side * 8, ay + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Hemp suspension ropes running from upper scaffold crossbeam down to platform shackles.
    const ropeTopY = 117;
    for (const side of [-1, 1]) {
      const rx = this.x + side * (halfW - 10);
      const ry = this.y - halfH;
      ctx.strokeStyle = 'rgba(24, 17, 10, 0.32)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rx + 1.5, ropeTopY);
      ctx.lineTo(rx + 1.5, ry);
      ctx.stroke();

      ctx.strokeStyle = '#c5a066';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, ropeTopY);
      ctx.lineTo(rx, ry);
      ctx.stroke();
    }

    // 3. Oscillating timber & brass platform deck.
    const px = this.x - halfW;
    const py = this.y - halfH;

    // Cast shadow.
    ctx.fillStyle = 'rgba(18, 13, 9, 0.34)';
    ctx.fillRect(px + 2, py + 4, this.width, this.height);

    // Oak plank body.
    const woodGrad = ctx.createLinearGradient(0, py, 0, py + this.height);
    woodGrad.addColorStop(0, '#96653b');
    woodGrad.addColorStop(0.5, '#734826');
    woodGrad.addColorStop(1, '#4a2b13');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(px, py, this.width, this.height);

    ctx.strokeStyle = '#26170c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(px, py, this.width, this.height);

    // Brass corner shackles & center cadence jewel.
    ctx.fillStyle = this.isLockedInSync ? '#79db98' : '#d4a348';
    ctx.strokeStyle = '#281b10';
    ctx.lineWidth = 1.2;
    for (const side of [-1, 1]) {
      const sx = this.x + side * (halfW - 10);
      ctx.fillRect(sx - 4, py - 3, 8, this.height + 6);
      ctx.strokeRect(sx - 4, py - 3, 8, this.height + 6);
    }

    // Center beat-pulse gem on platform face.
    const gemAlpha = this.isLockedInSync ? 0.95 : 0.4 + this.beatFlash * 0.6;
    ctx.fillStyle = this.isLockedInSync
      ? `rgba(128, 240, 166, ${gemAlpha.toFixed(2)})`
      : `rgba(255, 224, 130, ${gemAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4.5 + this.beatFlash * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Compact Cadence & Sync Telemetry Plaque mounted cleanly beneath travel zone.
    const badgeY =
      this.axis === 'horizontal' ? ay + this.height * 0.5 + 32 : ay + this.amplitude + 36;
    this._renderCadenceBadge(ctx, ax, badgeY, metronome);

    ctx.restore();
  }

  _renderCadenceBadge(ctx, cx, cy, metronome) {
    const badgeW = 98;
    const badgeH = 44;
    const x0 = cx - badgeW * 0.5;
    const y0 = cy - badgeH * 0.5;

    ctx.save();
    ctx.fillStyle = 'rgba(24, 30, 39, 0.92)';
    ctx.fillRect(x0, y0, badgeW, badgeH);

    ctx.strokeStyle = this.isLockedInSync
      ? '#6fd18f'
      : this.isFreqMatched
        ? '#f0cb72'
        : '#a57c36';
    ctx.lineWidth = this.isLockedInSync ? 1.8 : 1.25;
    ctx.strokeRect(x0, y0, badgeW, badgeH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Colorblind status icon badge at top-right corner of the plaque (checkmark on lock, diamond on BPM match).
    if (this.isLockedInSync) {
      ctx.strokeStyle = '#8ee9aa';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x0 + badgeW - 13, y0 + 8.5);
      ctx.lineTo(x0 + badgeW - 10, y0 + 11.5);
      ctx.lineTo(x0 + badgeW - 5, y0 + 5.5);
      ctx.stroke();
    } else if (this.isFreqMatched) {
      ctx.fillStyle = '#ffe18c';
      ctx.beginPath();
      ctx.moveTo(x0 + badgeW - 9, y0 + 4.5);
      ctx.lineTo(x0 + badgeW - 5, y0 + 8.5);
      ctx.lineTo(x0 + badgeW - 9, y0 + 12.5);
      ctx.lineTo(x0 + badgeW - 13, y0 + 8.5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(232, 196, 116, 0.85)';
    ctx.font = '600 9px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(this.label.toUpperCase(), cx - (this.isLockedInSync || this.isFreqMatched ? 4 : 0), y0 + 8.5);

    const bpmText = this.hasFreqDriver ? `${Math.round(this.effectiveBpm)} BPM` : 'NO + NODE';
    ctx.fillStyle = this.isLockedInSync
      ? '#8ee9aa'
      : this.isFreqMatched
        ? '#ffe18c'
        : '#f2e6cf';
    ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(bpmText, cx, y0 + 21);

    // Tuning needle bar (left = too slow, center = BPM match, right = too fast).
    const barW = badgeW - 14;
    const barX = x0 + 7;
    const needleY = y0 + 31;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(barX, needleY - 1, barW, 2);

    ctx.fillStyle = 'rgba(232, 196, 116, 0.7)';
    ctx.fillRect(cx - 0.75, needleY - 3, 1.5, 6);

    if (metronome && this.hasFreqDriver) {
      const rawDiff = this.effectiveBpm - metronome.currentBpm;
      const diff = Math.max(-35, Math.min(35, rawDiff));
      const pipX = cx + (diff / 35) * (barW * 0.45);
      ctx.fillStyle = this.isFreqMatched ? '#ffe18c' : '#e08458';
      ctx.beginPath();
      if (this.isFreqMatched) {
        ctx.arc(pipX, needleY, 2.7, 0, Math.PI * 2);
      } else {
        // Directional chevron pointing toward target center for non-color tuning clarity.
        const dir = rawDiff < 0 ? 1 : -1;
        ctx.moveTo(pipX + dir * 3.5, needleY);
        ctx.lineTo(pipX - dir * 2.5, needleY - 3);
        ctx.lineTo(pipX - dir * 2.5, needleY + 3);
        ctx.closePath();
      }
      ctx.fill();
    }

    // Bottom synchronization lock fill bar.
    const syncY = y0 + badgeH - 6.5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(barX, syncY, barW, 3);

    if (this.syncProgress > 0.01) {
      ctx.fillStyle = this.isLockedInSync ? '#6fd18f' : '#e6bd64';
      ctx.fillRect(barX, syncY, barW * this.syncProgress, 3);
    }

    ctx.restore();
  }
}

    return { wrapPhaseDiff, areAllPlatformsSynced, ScaffoldPlatform };
  })();

  __mods['src/systems/Metronome.js'] = (function () {
const DEFAULT_BPM = 80;
const MIN_BPM = 30;
const MAX_BPM = 220;
const MAX_SWING_RAD = (32 * Math.PI) / 180;
const DEFAULT_RAMP_SEC = 1.25;
const SHIFT_WARNING_LEAD_SEC = 3.0;

function clampBpm(bpm) {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Number(bpm) || DEFAULT_BPM));
}

function smoothstep(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/**
 * Normalizes declarative tempoSchedule entries (one-shot { atTime, bpm } or
 * recurring { everySeconds, sequence }) into sorted timeline checkpoints or cyclic rules.
 */
function normalizeSchedule(tempoSchedule) {
  const oneShots = [];
  let cyclicRule = null;

  if (!Array.isArray(tempoSchedule)) {
    return { oneShots, cyclicRule };
  }

  for (const entry of tempoSchedule) {
    if (!entry) continue;
    if (typeof entry.everySeconds === 'number' && Array.isArray(entry.sequence) && entry.sequence.length > 0) {
      cyclicRule = {
        everySeconds: Math.max(1, entry.everySeconds),
        startAt: typeof entry.startAt === 'number' ? entry.startAt : entry.everySeconds,
        sequence: entry.sequence.map((b) => clampBpm(b)),
        rampDuration: typeof entry.rampDuration === 'number' ? entry.rampDuration : DEFAULT_RAMP_SEC,
        label: entry.label || 'Tempo Shift',
      };
    } else if (typeof entry.atTime === 'number' && typeof entry.bpm === 'number') {
      oneShots.push({
        atTime: Math.max(0, entry.atTime),
        bpm: clampBpm(entry.bpm),
        rampDuration: typeof entry.rampDuration === 'number' ? entry.rampDuration : DEFAULT_RAMP_SEC,
        label: entry.label || 'Tempo Shift',
      });
    }
  }

  oneShots.sort((a, b) => a.atTime - b.atTime);
  return { oneShots, cyclicRule };
}

/**
 * Swinging Renaissance pendulum metronome and dynamic BPM tempo controller.
 * Accumulates continuous beat phase so dynamic tempo changes never snap the pendulum angle.
 */
class Metronome {
  /**
   * @param {Object} [options]
   * @param {number} [options.bpm]
   * @param {Array<Object>} [options.tempoSchedule]
   * @param {number} [options.anchorX]
   * @param {number} [options.anchorY]
   * @param {(event: Object) => void} [options.onBeat]
   * @param {(event: Object) => void} [options.onTempoShift]
   */
  constructor({
    bpm = DEFAULT_BPM,
    tempoSchedule = [],
    anchorX = 640,
    anchorY = 152,
    onBeat = null,
    onTempoShift = null,
  } = {}) {
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.onBeat = onBeat;
    this.onTempoShift = onTempoShift;

    this.initialBpm = clampBpm(bpm);
    this.currentBpm = this.initialBpm;
    this.targetBpm = this.initialBpm;
    this.previousBpm = this.initialBpm;

    this.elapsed = 0;
    this.beatAccumulator = 0;
    this.beatIndex = 0;
    this.beatPulse = 0;
    this.shiftFlash = 0;
    this.activeShiftLabel = '';

    this._rampElapsed = 0;
    this._rampDuration = 0;
    this._oneShots = [];
    this._nextOneShotIdx = 0;
    this._cyclicRule = null;
    this._lastCycleIndex = -1;

    this.configure({ bpm, tempoSchedule, onBeat, onTempoShift });
  }

  /**
   * Configures base BPM, scheduled tempo shifts, and callbacks, then resets state.
   */
  configure({ bpm = DEFAULT_BPM, tempoSchedule = [], onBeat, onTempoShift } = {}) {
    this.initialBpm = clampBpm(bpm);
    if (onBeat !== undefined) this.onBeat = onBeat;
    if (onTempoShift !== undefined) this.onTempoShift = onTempoShift;

    const parsed = normalizeSchedule(tempoSchedule);
    this._oneShots = parsed.oneShots;
    this._cyclicRule = parsed.cyclicRule;

    this.reset();
  }

  /**
   * Resets elapsed time, pendulum phase, beat counters, and active BPM to initialBpm.
   */
  reset() {
    this.currentBpm = this.initialBpm;
    this.targetBpm = this.initialBpm;
    this.previousBpm = this.initialBpm;
    this.elapsed = 0;
    this.beatAccumulator = 0;
    this.beatIndex = 0;
    this.beatPulse = 0;
    this.shiftFlash = 0;
    this.activeShiftLabel = '';
    this._rampElapsed = 0;
    this._rampDuration = 0;
    this._nextOneShotIdx = 0;
    this._lastCycleIndex = -1;
  }

  /**
   * Schedules an immediate or ramped shift to a new target BPM.
   * @param {number} bpm
   * @param {{ rampDuration?: number, label?: string }} [options]
   */
  setTargetBpm(bpm, { rampDuration = DEFAULT_RAMP_SEC, label = '' } = {}) {
    const nextBpm = clampBpm(bpm);
    if (Math.abs(nextBpm - this.targetBpm) < 0.01 && this._rampDuration <= 0) {
      return;
    }

    const fromBpm = this.currentBpm;
    this.previousBpm = fromBpm;
    this.targetBpm = nextBpm;
    this.activeShiftLabel = label;
    this.shiftFlash = 1;

    if (rampDuration <= 0.001) {
      this.currentBpm = nextBpm;
      this._rampElapsed = 0;
      this._rampDuration = 0;
    } else {
      this._rampElapsed = 0;
      this._rampDuration = rampDuration;
    }

    if (typeof this.onTempoShift === 'function') {
      this.onTempoShift({
        fromBpm,
        targetBpm: nextBpm,
        rampDuration: this._rampDuration,
        label,
        time: this.elapsed,
      });
    }
  }

  /**
   * Advances tempo schedules, smooth BPM interpolation, and continuous beat phase.
   * @param {number} dt
   */
  update(dt) {
    if (dt <= 0) {
      return;
    }

    this.elapsed += dt;
    this._evaluateTempoSchedules();

    // Smooth BPM ramp interpolation.
    if (this._rampDuration > 0) {
      this._rampElapsed += dt;
      const ratio = Math.min(1, this._rampElapsed / this._rampDuration);
      this.currentBpm =
        this.previousBpm + (this.targetBpm - this.previousBpm) * smoothstep(ratio);
      if (ratio >= 1) {
        this.currentBpm = this.targetBpm;
        this._rampDuration = 0;
      }
    }

    // Accumulate continuous beat phase and detect integer beat crossings.
    const prevBeat = this.beatAccumulator;
    this.beatAccumulator += (this.currentBpm / 60) * dt;

    const prevInt = Math.floor(prevBeat);
    const nextInt = Math.floor(this.beatAccumulator);
    if (nextInt > prevInt) {
      this.beatIndex = nextInt;
      this.beatPulse = 1;
      if (typeof this.onBeat === 'function') {
        this.onBeat({
          beatIndex: this.beatIndex,
          bpm: this.currentBpm,
          targetBpm: this.targetBpm,
          isAccent: this.beatIndex % 4 === 0,
          time: this.elapsed,
        });
      }
    }

    this.beatPulse = Math.max(0, this.beatPulse - dt * 3.6);
    this.shiftFlash = Math.max(0, this.shiftFlash - dt * 0.95);
  }

  _evaluateTempoSchedules() {
    while (
      this._nextOneShotIdx < this._oneShots.length &&
      this.elapsed >= this._oneShots[this._nextOneShotIdx].atTime
    ) {
      const event = this._oneShots[this._nextOneShotIdx];
      this._nextOneShotIdx += 1;
      this.setTargetBpm(event.bpm, {
        rampDuration: event.rampDuration,
        label: event.label,
      });
    }

    if (this._cyclicRule && this.elapsed >= this._cyclicRule.startAt) {
      const cyclePos = Math.floor(
        (this.elapsed - this._cyclicRule.startAt) / this._cyclicRule.everySeconds
      );
      if (cyclePos > this._lastCycleIndex) {
        this._lastCycleIndex = cyclePos;
        const seq = this._cyclicRule.sequence;
        const nextBpm = seq[cyclePos % seq.length];
        this.setTargetBpm(nextBpm, {
          rampDuration: this._cyclicRule.rampDuration,
          label: this._cyclicRule.label,
        });
      }
    }
  }

  /**
   * Returns current rounded BPM for HUD display.
   */
  getBpm() {
    return Math.round(this.currentBpm);
  }

  /**
   * Returns fractional progress [0, 1) within the current beat.
   */
  getBeatPhase() {
    return this.beatAccumulator - Math.floor(this.beatAccumulator);
  }

  /**
   * Returns seconds per beat at the current instantaneous BPM.
   */
  getBeatInterval() {
    return 60 / this.currentBpm;
  }

  /**
   * Returns normalized pendulum displacement in [-1, 1]; crosses 0 cleanly on every beat.
   */
  getNormalizedSwing() {
    return Math.sin(this.beatAccumulator * Math.PI);
  }

  /**
   * Returns current pendulum arm angle in radians.
   */
  getPendulumAngle() {
    return MAX_SWING_RAD * this.getNormalizedSwing();
  }

  /**
   * Returns [0, 1] proximity to the nearest beat tick (1.0 = exact beat crossing).
   */
  getBeatProximity() {
    const phase = this.getBeatPhase();
    return 1 - 2 * Math.min(phase, 1 - phase);
  }

  /**
   * Returns info about the next scheduled tempo shift if one exists.
   * @returns {{ targetBpm: number, secondsRemaining: number, label: string } | null}
   */
  getNextShiftInfo() {
    let best = null;

    if (this._nextOneShotIdx < this._oneShots.length) {
      const next = this._oneShots[this._nextOneShotIdx];
      best = {
        targetBpm: next.bpm,
        secondsRemaining: Math.max(0, next.atTime - this.elapsed),
        label: next.label,
      };
    }

    if (this._cyclicRule) {
      let nextTime;
      let nextCycleIdx;
      if (this.elapsed < this._cyclicRule.startAt) {
        nextTime = this._cyclicRule.startAt;
        nextCycleIdx = 0;
      } else {
        nextCycleIdx = this._lastCycleIndex + 1;
        nextTime = this._cyclicRule.startAt + nextCycleIdx * this._cyclicRule.everySeconds;
      }
      const rem = Math.max(0, nextTime - this.elapsed);
      if (!best || rem < best.secondsRemaining) {
        best = {
          targetBpm: this._cyclicRule.sequence[nextCycleIdx % this._cyclicRule.sequence.length],
          secondsRemaining: rem,
          label: this._cyclicRule.label,
        };
      }
    }

    return best;
  }

  /**
   * Renders the Renaissance brass pendulum, graduated arc scale, sliding bob weight,
   * beat pulse jewel, and live BPM tracker plaque.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const cx = this.anchorX;
    const py = this.anchorY;
    const arcRadius = 74;
    const rodLength = 80;
    const angle = this.getPendulumAngle();
    const isShifting = this._rampDuration > 0 || this.shiftFlash > 0.05;

    ctx.save();

    // 1. Graduated brass tempo arc scale hanging beneath the arch keystone.
    const arcStart = Math.PI * 0.5 - MAX_SWING_RAD - 0.12;
    const arcEnd = Math.PI * 0.5 + MAX_SWING_RAD + 0.12;

    ctx.strokeStyle = 'rgba(26, 19, 12, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, py + 3, arcRadius, arcStart, arcEnd);
    ctx.stroke();

    ctx.strokeStyle = '#31251b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, py, arcRadius, arcStart, arcEnd);
    ctx.stroke();

    ctx.strokeStyle = '#c9983f';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(cx, py, arcRadius, arcStart, arcEnd);
    ctx.stroke();

    // Degree tick marks along the brass scale arc.
    ctx.strokeStyle = '#2a1e14';
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i += 1) {
      const tickAngle = Math.PI * 0.5 + (i / 2) * MAX_SWING_RAD;
      const rIn = i === 0 ? arcRadius - 7 : arcRadius - 5;
      const rOut = i === 0 ? arcRadius + 7 : arcRadius + 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(tickAngle) * rIn, py + Math.sin(tickAngle) * rIn);
      ctx.lineTo(cx + Math.cos(tickAngle) * rOut, py + Math.sin(tickAngle) * rOut);
      ctx.stroke();
    }

    // 2. Center beat pulse jewel & expanding beat ring at bottom-center (angle = 0).
    const jewelX = cx;
    const jewelY = py + arcRadius;
    if (this.beatPulse > 0.01) {
      const ringR = 7 + (1 - this.beatPulse) * 18;
      ctx.strokeStyle = `rgba(255, 226, 134, ${(this.beatPulse * 0.88).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(jewelX, jewelY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = this.beatPulse > 0.35 ? '#fff3be' : '#d6a447';
    ctx.strokeStyle = '#2a1d11';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(jewelX, jewelY - 6.5);
    ctx.lineTo(jewelX + 6.5, jewelY);
    ctx.lineTo(jewelX, jewelY + 6.5);
    ctx.lineTo(jewelX - 6.5, jewelY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Swinging brass pendulum arm and BPM-calibrated sliding bob weight.
    const tipX = cx - Math.sin(angle) * rodLength;
    const tipY = py + Math.cos(angle) * rodLength;

    // Arm shadow.
    ctx.strokeStyle = 'rgba(20, 14, 9, 0.32)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 2, py + 3);
    ctx.lineTo(tipX + 2, tipY + 3);
    ctx.stroke();

    // Brass rod.
    ctx.strokeStyle = '#2c2015';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(cx, py);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#e6c271';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, py);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Mechanical bob weight position slides higher (closer to pivot) at faster BPMs.
    const bpmNorm = Math.min(1, Math.max(0, (this.currentBpm - 60) / 80));
    const bobDist = 60 - bpmNorm * 24;
    const bobX = cx - Math.sin(angle) * bobDist;
    const bobY = py + Math.cos(angle) * bobDist;

    if (this.beatPulse > 0.05) {
      const glow = ctx.createRadialGradient(bobX, bobY, 2, bobX, bobY, 20);
      glow.addColorStop(0, `rgba(255, 224, 130, ${(this.beatPulse * 0.55).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bobX, bobY, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(bobX, bobY);
    ctx.rotate(angle);
    ctx.fillStyle = '#c8953b';
    ctx.strokeStyle = '#291c10';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, -7);
    ctx.lineTo(9, -7);
    ctx.lineTo(6.5, 8);
    ctx.lineTo(-6.5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3d485';
    ctx.fillRect(-5, -4, 10, 2.5);
    ctx.restore();

    // Pivot crown cap.
    ctx.fillStyle = '#b98934';
    ctx.strokeStyle = '#291c10';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5d98c';
    ctx.beginPath();
    ctx.arc(cx, py, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 4. Compact BPM tracker escutcheon plaque below the arc (y = 236..266).
    const plaqueW = 166;
    const plaqueH = 28;
    const plaqueX = cx - plaqueW * 0.5;
    const plaqueY = py + arcRadius + 13;

    ctx.fillStyle = 'rgba(24, 30, 39, 0.94)';
    ctx.beginPath();
    ctx.moveTo(plaqueX + 7, plaqueY);
    ctx.lineTo(plaqueX + plaqueW - 7, plaqueY);
    ctx.lineTo(plaqueX + plaqueW, plaqueY + 7);
    ctx.lineTo(plaqueX + plaqueW, plaqueY + plaqueH - 7);
    ctx.lineTo(plaqueX + plaqueW - 7, plaqueY + plaqueH);
    ctx.lineTo(plaqueX + 7, plaqueY + plaqueH);
    ctx.lineTo(plaqueX, plaqueY + plaqueH - 7);
    ctx.lineTo(plaqueX, plaqueY + 7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isShifting
      ? '#f5b855'
      : this.beatPulse > 0.45
        ? '#f3d589'
        : '#c9983f';
    ctx.lineWidth = isShifting || this.beatPulse > 0.45 ? 1.8 : 1.25;
    ctx.stroke();

    // Left beat indicator dot inside plaque.
    const dotX = plaqueX + 20;
    const dotY = plaqueY + plaqueH * 0.5;
    ctx.fillStyle =
      this.beatPulse > 0.25
        ? `rgba(255, 224, 128, ${(0.55 + this.beatPulse * 0.45).toFixed(2)})`
        : 'rgba(201, 152, 63, 0.35)';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 4 + this.beatPulse * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isShifting ? '#ffd880' : '#f4e8ce';
    ctx.font = '700 14px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(`${this.getBpm()} BPM`, cx + 6, plaqueY + plaqueH * 0.5 + 0.5);

    // 5. Upcoming tempo shift telegraph pill + dial countdown indicator 3s before shift.
    const nextShift = this.getNextShiftInfo();
    if (
      nextShift &&
      nextShift.secondsRemaining <= SHIFT_WARNING_LEAD_SEC &&
      Math.abs(nextShift.targetBpm - this.currentBpm) >= 0.5
    ) {
      const warnPulse = 0.68 + 0.32 * Math.sin(this.elapsed * 12);
      const secsLeft = Math.max(1, Math.min(3, Math.ceil(nextShift.secondsRemaining)));
      const warnText = `NEXT ${Math.round(nextShift.targetBpm)} BPM · ${secsLeft}s`;
      const warnW = 152;
      const warnH = plaqueH - 2;
      const warnX = plaqueX + plaqueW + 12;
      const warnY = plaqueY + 1;
      const countdownRatio = Math.min(
        1,
        Math.max(0, 1 - nextShift.secondsRemaining / SHIFT_WARNING_LEAD_SEC)
      );

      // Subtle amber telegraph halo around the pendulum pivot & arc dial.
      ctx.strokeStyle = `rgba(232, 134, 64, ${(0.48 * warnPulse).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, py, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(155, 68, 44, ${(0.9 * warnPulse).toFixed(3)})`;
      ctx.fillRect(warnX, warnY, warnW, warnH);
      ctx.strokeStyle = '#f2c878';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(warnX, warnY, warnW, warnH);

      // Countdown progress bar along bottom edge of telegraph pill.
      ctx.fillStyle = '#ffd982';
      ctx.fillRect(warnX + 2, warnY + warnH - 3.5, (warnW - 4) * countdownRatio, 2);

      ctx.fillStyle = '#fff3dc';
      ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText(warnText, warnX + warnW * 0.5, warnY + (warnH - 3) * 0.5 + 0.5);
    }

    ctx.restore();
  }
}

    return { Metronome };
  })();

  __mods['src/systems/PlasterSystem.js'] = (function () {
const { RAIL_ORIENTATION, formatRailLabel } = __mods['src/entities/Rail.js'];

const DEFAULT_BASE_DRY_RATE = 0.022; // ~45s to reach 100% if unworked
const WIPE_SWEEP_FACTOR = 2.6; // Sliding across ~38% of a rail resets 100% -> 0%
const TACKY_THRESHOLD = 0.35;
const HARDENING_THRESHOLD = 0.7;
const LOCK_THRESHOLD = 0.92;
const OVERWHELM_DURATION_SEC = 0.45;

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildRailCrackMap(segment) {
  const rng = createRng(hashString(segment.id) ^ 0x9e3779b9);
  const cracks = [];
  const count = Math.max(4, Math.floor(segment.length / 42));
  for (let i = 0; i < count; i += 1) {
    const tCenter = (i + 0.25 + rng() * 0.5) / count;
    const span = (10 + rng() * 14) / Math.max(1, segment.length);
    const zigzag = [
      { tOffset: -span, perpOffset: (rng() - 0.5) * 6 },
      { tOffset: -span * 0.25, perpOffset: (rng() - 0.5) * 8 },
      { tOffset: span * 0.35, perpOffset: (rng() - 0.5) * 8 },
      { tOffset: span, perpOffset: (rng() - 0.5) * 6 },
    ];
    cracks.push({
      tCenter,
      threshold: 0.52 + (i % 3) * 0.12 + rng() * 0.1,
      zigzag,
    });
  }
  return cracks;
}

/**
 * Tracks drying lime plaster saturation (0..1) across each linear rail segment:
 * - Unworked plaster dries over time from glossy wet lime to cracked dry stone.
 * - Sliding nodes smooth and reset plaster saturation along the traversed rail.
 * - Hardening plaster slows node sliding, locks nodes near 92%+, and overwhelms the stage at 100%.
 */
class PlasterSystem {
  /**
   * @param {Object} [options]
   * @param {number} [options.baseDryRate] Saturation units per second (e.g. 0.022 = 2.2%/sec).
   * @param {number} [options.wipeFactor] Fraction reset per normalized rail distance slid.
   * @param {(event: Object) => void} [options.onOverwhelm]
   */
  constructor({
    baseDryRate = DEFAULT_BASE_DRY_RATE,
    wipeFactor = WIPE_SWEEP_FACTOR,
    onOverwhelm = null,
  } = {}) {
    this.baseDryRate = Math.max(0, baseDryRate);
    this.wipeFactor = Math.max(0.1, wipeFactor);
    this.onOverwhelm = onOverwhelm;

    this.rails = new Map(); // railId -> { saturation, crackMap, lastWipeTime }
    this.splashes = [];
    this.overwhelmState = null;
    this._notifiedOverwhelm = false;
    this._elapsed = 0;
  }

  /**
   * Configures drying speed and resets plaster state for the provided RailNetwork.
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {{ baseDryRate?: number, initialSaturation?: number }} [options]
   */
  configure(railNetwork, { baseDryRate, initialSaturation = 0 } = {}) {
    if (typeof baseDryRate === 'number') {
      this.baseDryRate = Math.max(0, baseDryRate);
    }
    this.reset(railNetwork, initialSaturation);
  }

  /**
   * Resets all linear rails to initialSaturation (default 0) and clears overwhelm state.
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {number} [initialSaturation]
   */
  reset(railNetwork, initialSaturation = 0) {
    this.rails.clear();
    this.splashes = [];
    this.overwhelmState = null;
    this._notifiedOverwhelm = false;
    this._elapsed = 0;

    if (!railNetwork || !Array.isArray(railNetwork.segments)) {
      return;
    }

    const clampedInit = Math.min(0.99, Math.max(0, initialSaturation));
    for (const seg of railNetwork.segments) {
      if (seg.type === RAIL_ORIENTATION.JUNCTION) {
        seg.plasterProgress = 0;
        continue;
      }
      seg.plasterProgress = clampedInit;
      this.rails.set(seg.id, {
        saturation: clampedInit,
        crackMap: buildRailCrackMap(seg),
        lastWipeTime: -10,
      });
    }
  }

  /**
   * Returns current plaster saturation [0, 1] for a given rail segment.
   * @param {string} railId
   * @returns {number}
   */
  getSaturation(railId) {
    return this.rails.get(railId)?.saturation ?? 0;
  }

  /**
   * Sets saturation explicitly for a rail segment (primarily for tests/setup).
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {string} railId
   * @param {number} value
   */
  setSaturation(railNetwork, railId, value) {
    const clamped = Math.min(1, Math.max(0, value));
    const entry = this.rails.get(railId);
    if (entry) {
      entry.saturation = clamped;
    }
    const seg = railNetwork?.getSegment(railId);
    if (seg) {
      seg.plasterProgress = clamped;
    }
  }

  /**
   * Returns peak saturation across all tracked rail segments in [0, 1].
   */
  getPeakSaturation() {
    let peak = 0;
    for (const entry of this.rails.values()) {
      if (entry.saturation > peak) {
        peak = entry.saturation;
      }
    }
    return peak;
  }

  /**
   * Returns average saturation across all tracked rail segments in [0, 1].
   */
  getAverageSaturation() {
    if (this.rails.size === 0) {
      return 0;
    }
    let sum = 0;
    for (const entry of this.rails.values()) {
      sum += entry.saturation;
    }
    return sum / this.rails.size;
  }

  /**
   * Returns sliding speed multiplier in [0, 1] for a rail segment based on plaster dryness.
   * Allows non-locked rescue nodes coming from adjacent rails to crawl onto hardened segments.
   * @param {string} railId
   * @param {import('../entities/Node.js').ChargedNode | null} [node]
   * @returns {number}
   */
  getSpeedMultiplier(railId, node = null) {
    const sat = this.getSaturation(railId);
    if (sat >= LOCK_THRESHOLD) {
      return node && !node.isLocked ? 0.35 : 0;
    }
    if (sat <= TACKY_THRESHOLD) {
      return 1;
    }
    const ratio = (sat - TACKY_THRESHOLD) / (LOCK_THRESHOLD - TACKY_THRESHOLD);
    return 1 - ratio * 0.65; // Smoothly slows from 1.0 down to 0.35 before stone lock
  }

  /**
   * Returns true if plaster has reached 100% saturation and is playing overwhelm animation.
   */
  isOverwhelmed() {
    return Boolean(this.overwhelmState);
  }

  /**
   * Returns true while the overwhelm sequence is actively animating before Game Over.
   */
  isOverwhelming() {
    return Boolean(
      this.overwhelmState && this.overwhelmState.elapsed < this.overwhelmState.duration
    );
  }

  /**
   * Trowels and resets wet/hardening plaster when a node slides along a rail segment.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {{ fromRailId: string, toRailId: string, distance: number }} moveInfo
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   */
  onNodeMoved(node, moveInfo, railNetwork) {
    if (this.overwhelmState || !node || !moveInfo || !railNetwork) {
      return;
    }

    const legs =
      Array.isArray(moveInfo.legs) && moveInfo.legs.length > 0
        ? moveInfo.legs
        : [{ railId: moveInfo.toRailId, distance: moveInfo.distance }];

    let maxWipedSat = 0;
    for (const leg of legs) {
      const seg = railNetwork.getSegment(leg.railId);
      const entry = this.rails.get(leg.railId);
      if (!seg || !entry || seg.length <= 0 || leg.distance <= 0.1) {
        continue;
      }

      const wipeAmount = (leg.distance / seg.length) * this.wipeFactor;
      const prevSat = entry.saturation;
      entry.saturation = Math.max(0, prevSat - wipeAmount);
      entry.lastWipeTime = this._elapsed;
      seg.plasterProgress = entry.saturation;
      maxWipedSat = Math.max(maxWipedSat, prevSat);
    }

    if (maxWipedSat > 0.04 && this.splashes.length < 48) {
      this.splashes.push({
        x: node.x,
        y: node.y,
        age: 0,
        duration: 0.42,
        radius: 12 + Math.min(10, maxWipedSat * 14),
      });
    }
  }

  /**
   * Advances plaster drying across all linear rails, updates node lock states, and triggers
   * overwhelm if any rail hits 100% saturation.
   * @param {number} dt
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   */
  update(dt, railNetwork, nodes = []) {
    if (dt <= 0) {
      return;
    }

    this._elapsed += dt;
    this._updateSplashes(dt);

    if (this.overwhelmState) {
      this.overwhelmState.elapsed += dt;
      if (
        this.overwhelmState.elapsed >= this.overwhelmState.duration &&
        !this._notifiedOverwhelm
      ) {
        this._notifiedOverwhelm = true;
        if (typeof this.onOverwhelm === 'function') {
          this.onOverwhelm(this.overwhelmState);
        }
      }
      return;
    }

    if (!railNetwork) {
      return;
    }

    for (const seg of railNetwork.segments) {
      if (seg.type === RAIL_ORIENTATION.JUNCTION) {
        continue;
      }
      let entry = this.rails.get(seg.id);
      if (!entry) {
        entry = {
          saturation: seg.plasterProgress || 0,
          crackMap: buildRailCrackMap(seg),
          lastWipeTime: -10,
        };
        this.rails.set(seg.id, entry);
      }

      const rate = this.baseDryRate * (seg.plasterRateMultiplier ?? 1);
      entry.saturation = Math.min(1, entry.saturation + rate * dt);
      seg.plasterProgress = entry.saturation;

      if (entry.saturation >= 1) {
        this._triggerOverwhelm(seg, nodes);
        break;
      }
    }

    this._syncNodeLocks(nodes);
  }

  _syncNodeLocks(nodes) {
    if (!Array.isArray(nodes)) {
      return;
    }
    for (const node of nodes) {
      if (node.isShortCircuited) {
        continue;
      }
      const sat = this.getSaturation(node.railId);
      node.isLocked = sat >= LOCK_THRESHOLD;
      if (node.isLocked && node.isDragging) {
        node.isDragging = false;
      }
    }
  }

  _triggerOverwhelm(segment, nodes) {
    this._syncNodeLocks(nodes);
    const railLabel = segment.label || formatRailLabel(segment.id);
    const lockedCount = Array.isArray(nodes)
      ? nodes.filter((n) => n && n.railId === segment.id && n.isLocked).length
      : 0;
    const cause = `Lime Plaster Hardened on ${railLabel}`;
    const detail =
      lockedCount > 0
        ? `${railLabel} reached 100% stone crust saturation, locking ${lockedCount} tile(s).`
        : `${railLabel} dried to 100% stone saturation before a slider could smooth it.`;
    const advice =
      'Tip: Keep an eye on amber PLASTER alerts in the top gauge and sweep sliders across neglected rails.';

    this.overwhelmState = {
      type: 'plasterOverwhelm',
      railId: segment.id,
      railLabel,
      x: segment.x,
      y: segment.y,
      elapsed: 0,
      duration: OVERWHELM_DURATION_SEC,
      headline: 'LIME PLASTER OVERWHELM',
      cause,
      detail,
      advice,
      reason: `Lime plaster reached 100% stone crust! ${cause}.`,
    };
  }

  _updateSplashes(dt) {
    for (let i = this.splashes.length - 1; i >= 0; i -= 1) {
      this.splashes[i].age += dt;
      if (this.splashes[i].age >= this.splashes[i].duration) {
        this.splashes.splice(i, 1);
      }
    }
  }

  /**
   * Renders in-groove plaster sheen, stone crust progression, fracture cracks,
   * danger glows, and trowel splash ripples.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {number} [elapsed]
   */
  render(ctx, railNetwork, elapsed = 0) {
    if (!railNetwork) {
      return;
    }

    for (const seg of railNetwork.segments) {
      if (seg.type === RAIL_ORIENTATION.JUNCTION) {
        continue;
      }
      const entry = this.rails.get(seg.id);
      if (!entry) {
        continue;
      }
      this._renderRailPlaster(ctx, seg, entry, elapsed);
    }

    this._renderSplashes(ctx);
  }

  _renderRailPlaster(ctx, seg, entry, elapsed) {
    const sat = entry.saturation;
    const isH = seg.type === RAIL_ORIENTATION.HORIZONTAL;
    const halfGroove = seg.grooveWidth * 0.5;
    const gx = isH ? seg.x1 : seg.x - halfGroove;
    const gy = isH ? seg.y - halfGroove : seg.y1;
    const gw = isH ? seg.length : seg.grooveWidth;
    const gh = isH ? seg.grooveWidth : seg.length;

    ctx.save();

    // 1. Fresh glossy wet lime sheen when saturation is low (< 40%).
    if (sat < 0.4) {
      const wetAlpha = (1 - sat / 0.4) * 0.42;
      ctx.fillStyle = `rgba(255, 250, 232, ${wetAlpha.toFixed(3)})`;
      if (isH) {
        ctx.fillRect(gx + 6, seg.y - 2.2, Math.max(0, gw - 12), 2.4);
      } else {
        ctx.fillRect(seg.x - 2.2, gy + 6, 2.4, Math.max(0, gh - 12));
      }
    }

    // 2. Drying lime crust creeping inward from both ends & across channel as saturation rises.
    if (sat > 0.08) {
      const crustAlpha = Math.min(0.92, sat * 0.95);
      const rCol = Math.round(210 - sat * 96);
      const gCol = Math.round(196 - sat * 88);
      const bCol = Math.round(168 - sat * 74);
      ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${crustAlpha.toFixed(3)})`;

      const encroach = Math.min(0.5, sat * 0.55);
      if (isH) {
        const edgeW = gw * encroach;
        ctx.fillRect(gx, gy, edgeW, gh);
        ctx.fillRect(gx + gw - edgeW, gy, edgeW, gh);
        if (sat > 0.35) {
          ctx.fillStyle = `rgba(${rCol - 14}, ${gCol - 14}, ${bCol - 14}, ${(
            (sat - 0.35) *
            0.85
          ).toFixed(3)})`;
          ctx.fillRect(gx, gy, gw, gh);
        }
      } else {
        const edgeH = gh * encroach;
        ctx.fillRect(gx, gy, gw, edgeH);
        ctx.fillRect(gx, gy + gh - edgeH, gw, edgeH);
        if (sat > 0.35) {
          ctx.fillStyle = `rgba(${rCol - 14}, ${gCol - 14}, ${bCol - 14}, ${(
            (sat - 0.35) *
            0.85
          ).toFixed(3)})`;
          ctx.fillRect(gx, gy, gw, gh);
        }
      }
    }

    // 3. Dry stone fracture cracks forming inside the channel once saturation > 52% (batched per rail).
    if (sat > 0.52) {
      ctx.strokeStyle = `rgba(38, 30, 22, ${Math.min(0.92, (sat - 0.4) * 1.4).toFixed(3)})`;
      ctx.lineWidth = sat >= LOCK_THRESHOLD ? 1.7 : 1.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      let hasCracks = false;
      ctx.beginPath();
      for (const crack of entry.crackMap) {
        if (sat < crack.threshold) {
          continue;
        }
        hasCracks = true;
        for (let k = 0; k < crack.zigzag.length; k += 1) {
          const pt = crack.zigzag[k];
          const t = Math.min(0.98, Math.max(0.02, crack.tCenter + pt.tOffset));
          const cx = isH ? seg.x1 + seg.length * t : seg.x + pt.perpOffset;
          const cy = isH ? seg.y + pt.perpOffset : seg.y1 + seg.length * t;
          if (k === 0) {
            ctx.moveTo(cx, cy);
          } else {
            ctx.lineTo(cx, cy);
          }
        }
      }
      if (hasCracks) {
        ctx.stroke();
      }
    }

    // 4. Danger pulse rim & subtle rail saturation indicator when >= 68%.
    if (sat >= HARDENING_THRESHOLD) {
      const danger = (sat - HARDENING_THRESHOLD) / (1 - HARDENING_THRESHOLD);
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 9);
      ctx.strokeStyle = `rgba(196, 68, 42, ${(0.35 + danger * 0.5 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(
        (isH ? seg.x1 : seg.x - seg.railWidth * 0.5) - 1,
        (isH ? seg.y - seg.railWidth * 0.5 : seg.y1) - 1,
        (isH ? seg.length : seg.railWidth) + 2,
        (isH ? seg.railWidth : seg.length) + 2
      );

      // Compact unobtrusive % pill near rail start/top.
      const badgeX = isH ? seg.x1 + 36 : seg.x;
      const badgeY = isH ? seg.y - 21 : seg.y1 + 26;
      ctx.fillStyle = sat >= LOCK_THRESHOLD ? '#7f2f21' : 'rgba(28, 32, 40, 0.9)';
      ctx.fillRect(badgeX - 20, badgeY - 8, 40, 16);
      ctx.strokeStyle = sat >= LOCK_THRESHOLD ? '#ffb396' : '#e09a56';
      ctx.lineWidth = 1;
      ctx.strokeRect(badgeX - 20, badgeY - 8, 40, 16);

      ctx.fillStyle = '#fff1db';
      ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(sat * 100)}%`, badgeX, badgeY + 0.5);
    }

    ctx.restore();
  }

  _renderSplashes(ctx) {
    if (this.splashes.length === 0) {
      return;
    }
    ctx.save();
    for (const splash of this.splashes) {
      const progress = splash.age / splash.duration;
      const alpha = (1 - progress) * 0.55;
      const r = splash.radius * (0.65 + progress * 0.75);
      ctx.strokeStyle = `rgba(255, 250, 232, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(splash.x, splash.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

    return { PlasterSystem };
  })();

  __mods['src/systems/chargeHazard.js'] = (function () {
const { NODE_CHARGE } = __mods['src/entities/Node.js'];
const { RAIL_ORIENTATION, formatRailLabel } = __mods['src/entities/Rail.js'];

const RAIL_TOUCH_EPSILON_PX = 2.5;
const WARNING_DIRECT_DISTANCE_PX = 165;
const WARNING_PATH_DISTANCE_PX = 215;
const WARNING_JUNCTION_PROXIMITY_PX = 95;
const DISCHARGE_DURATION_SEC = 0.48;

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getChargeLabel(charge) {
  return charge === NODE_CHARGE.POSITIVE ? '+ Sun-Gold' : '- Lapis-Cobalt';
}

function buildCrackPaths(cx, cy, seed) {
  const rng = createRng(seed);
  const paths = [];
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const baseAngle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const segments = [];
    let px = cx;
    let py = cy;
    const steps = 4;
    for (let s = 0; s < steps; s += 1) {
      const len = 18 + rng() * 24;
      const ang = baseAngle + (rng() - 0.5) * 0.55;
      px += Math.cos(ang) * len;
      py += Math.sin(ang) * len;
      segments.push({ x: px, y: py });
    }
    paths.push(segments);
  }
  return paths;
}

function drawJaggedBolt(ctx, x1, y1, x2, y2, jitterAmp, seed, colors) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    return;
  }

  const nx = -dy / dist;
  const ny = dx / dist;
  const steps = Math.max(4, Math.min(14, Math.floor(dist / 18)));
  const rng = createRng(seed);

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const taper = Math.sin(t * Math.PI);
      const offset = (rng() - 0.5) * 2 * jitterAmp * taper;
      ctx.lineTo(x1 + dx * t + nx * offset, y1 + dy * t + ny * offset);
    }
    ctx.lineTo(x2, y2);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = colors.outer;
  ctx.lineWidth = colors.outerWidth;
  trace();
  ctx.stroke();

  ctx.strokeStyle = colors.core;
  ctx.lineWidth = colors.coreWidth;
  trace();
  ctx.stroke();
  ctx.restore();
}

/**
 * Enforces the Same-Charge Rail Rule:
 * - Emits warning arcs when identically charged nodes are adjacent across connected rails or close proximity.
 * - Triggers a shattering discharge sequence and Game Over fail state when identical nodes enter
 *   or touch the same rail segment simultaneously.
 */
class ChargeHazardSystem {
  /**
   * @param {Object} [options]
   * @param {(violation: Object) => void} [options.onShortCircuit]
   */
  constructor({ onShortCircuit = null } = {}) {
    this.onShortCircuit = onShortCircuit;
    this.warningArcs = [];
    this.activeDischarge = null;
    this.lastViolation = null;
    this._sweptTouches = [];
    this._notifiedShortCircuit = false;
  }

  /**
   * Clears warning arcs, discharge state, and swept junction buffers.
   */
  reset() {
    this.warningArcs = [];
    this.activeDischarge = null;
    this.lastViolation = null;
    this._sweptTouches = [];
    this._notifiedShortCircuit = false;
  }

  /**
   * Returns true while a shattering short-circuit discharge animation is playing out.
   */
  isDischarging() {
    return Boolean(this.activeDischarge && this.activeDischarge.elapsed < this.activeDischarge.duration);
  }

  /**
   * Returns current screen-shake offset in logical pixels while discharging.
   * @returns {{ x: number, y: number }}
   */
  getShakeOffset() {
    if (!this.isDischarging()) {
      return { x: 0, y: 0 };
    }
    const { elapsed, duration } = this.activeDischarge;
    const progress = elapsed / duration;
    const mag = (1 - progress) * 6.5;
    const t = elapsed * 68;
    return {
      x: Math.sin(t * 1.7) * mag,
      y: Math.cos(t * 2.3) * mag,
    };
  }

  /**
   * Records a node movement step so fast drag movements cannot tunnel past a shared junction
   * touching another identical-charge node's rail.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {{ fromRailId: string, fromT: number, toRailId: string, toT: number }} moveInfo
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   */
  recordNodeMove(node, moveInfo, railNetwork) {
    if (!node || !moveInfo || !railNetwork) {
      return;
    }

    const legs =
      Array.isArray(moveInfo.legs) && moveInfo.legs.length > 0
        ? moveInfo.legs
        : moveInfo.fromRailId === moveInfo.toRailId
          ? [{ railId: moveInfo.fromRailId, fromT: moveInfo.fromT, toT: moveInfo.toT }]
          : [];

    for (const leg of legs) {
      const seg = railNetwork.getSegment(leg.railId);
      if (!seg) {
        continue;
      }

      if (leg.railId !== node.railId) {
        const pt = seg.getPointAt((leg.fromT + leg.toT) * 0.5);
        this._sweptTouches.push({
          nodeId: node.id,
          touchedRailId: seg.id,
          x: pt.x,
          y: pt.y,
        });
      }

      if (!Array.isArray(seg.junctionRefs)) {
        continue;
      }
      const minT = Math.min(leg.fromT, leg.toT);
      const maxT = Math.max(leg.fromT, leg.toT);
      for (const jRef of seg.junctionRefs) {
        if (jRef.t >= minT - 1e-4 && jRef.t <= maxT + 1e-4) {
          const connectedIds = railNetwork.getConnectedIds(jRef.junctionId);
          for (const cid of connectedIds) {
            if (cid !== seg.id) {
              this._sweptTouches.push({
                nodeId: node.id,
                touchedRailId: cid,
                x: jRef.x,
                y: jRef.y,
              });
            }
          }
        }
      }
    }
  }

  /**
   * Advances discharge timer or scans the board for adjacent warnings & same-rail violations.
   * @param {number} dt
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   * @returns {Object | null} Violation object if a short-circuit started or finished.
   */
  update(dt, railNetwork, nodes) {
    if (this.activeDischarge) {
      this.activeDischarge.elapsed += dt;
      if (
        this.activeDischarge.elapsed >= this.activeDischarge.duration &&
        !this._notifiedShortCircuit
      ) {
        this._notifiedShortCircuit = true;
        if (typeof this.onShortCircuit === 'function') {
          this.onShortCircuit(this.lastViolation);
        }
      }
      return this.lastViolation;
    }

    return this.evaluate(railNetwork, nodes);
  }

  /**
   * Immediately evaluates same-charge adjacency warnings and rail collisions.
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   * @returns {Object | null} Violation details if a short-circuit triggered.
   */
  evaluate(railNetwork, nodes) {
    if (this.activeDischarge || !railNetwork || !Array.isArray(nodes)) {
      this._sweptTouches = [];
      return this.lastViolation;
    }

    this.warningArcs = [];
    const swept = this._sweptTouches;
    this._sweptTouches = [];

    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        if (!a.sharesPolarityWith(b)) {
          continue;
        }

        const violation = this._detectPairViolation(a, b, railNetwork, swept);
        if (violation) {
          this._beginDischarge(violation);
          return violation;
        }

        const warning = this._detectPairWarning(a, b, railNetwork);
        if (warning) {
          this.warningArcs.push(warning);
        }
      }
    }

    return null;
  }

  _detectPairViolation(a, b, railNetwork, swept) {
    if (!a.railId || !b.railId) {
      return null;
    }

    if (a.railId === b.railId) {
      return this._makeViolation(
        a,
        b,
        a.railId,
        'occupy',
        (a.x + b.x) * 0.5,
        (a.y + b.y) * 0.5,
        railNetwork
      );
    }

    const segA = railNetwork.getSegment(a.railId);
    const segB = railNetwork.getSegment(b.railId);

    if (segB && segB.type !== RAIL_ORIENTATION.JUNCTION) {
      const projA = segB.projectPoint(a.x, a.y);
      if (projA.distance <= RAIL_TOUCH_EPSILON_PX) {
        return this._makeViolation(a, b, segB.id, 'touch', a.x, a.y, railNetwork);
      }
    }

    if (segA && segA.type !== RAIL_ORIENTATION.JUNCTION) {
      const projB = segA.projectPoint(b.x, b.y);
      if (projB.distance <= RAIL_TOUCH_EPSILON_PX) {
        return this._makeViolation(a, b, segA.id, 'touch', b.x, b.y, railNetwork);
      }
    }

    for (const s of swept) {
      if (s.nodeId === a.id && s.touchedRailId === b.railId) {
        return this._makeViolation(a, b, b.railId, 'touch', s.x, s.y, railNetwork);
      }
      if (s.nodeId === b.id && s.touchedRailId === a.railId) {
        return this._makeViolation(a, b, a.railId, 'touch', s.x, s.y, railNetwork);
      }
    }

    const directDist = Math.hypot(a.x - b.x, a.y - b.y);
    if (directDist <= a.radius + b.radius - 2) {
      return this._makeViolation(
        a,
        b,
        a.railId,
        'contact',
        (a.x + b.x) * 0.5,
        (a.y + b.y) * 0.5,
        railNetwork
      );
    }

    return null;
  }

  _makeViolation(nodeA, nodeB, railId, kind, contactX, contactY, railNetwork = null) {
    const label = getChargeLabel(nodeA.charge);
    const chargeSymbol = nodeA.charge === NODE_CHARGE.POSITIVE ? '+' : '-';
    const seg = railNetwork ? railNetwork.getSegment(railId) : null;
    const railLabel = seg ? seg.label : formatRailLabel(railId);
    const slotA = nodeA.slotNumber ? `#${nodeA.slotNumber}` : nodeA.id;
    const slotB = nodeB.slotNumber ? `#${nodeB.slotNumber}` : nodeB.id;

    let cause;
    if (kind === 'contact') {
      cause = `Identical ${chargeSymbol} Charges Collided on ${railLabel}`;
    } else if (kind === 'touch') {
      cause = `Identical ${chargeSymbol} Charges Touched ${railLabel}`;
    } else {
      cause = `Identical ${chargeSymbol} Charges Shared ${railLabel}`;
    }

    const detail = `Tiles ${slotA} & ${slotB} (${label}) entered the same brass rail track.`;
    const advice =
      'Tip: Park one same-polarity tile on an empty bridge or spur before routing the second across.';
    const reason = `Short-circuit! ${cause} (${slotA} & ${slotB}).`;

    return {
      type: 'shortCircuit',
      nodeA,
      nodeB,
      charge: nodeA.charge,
      chargeSymbol,
      railId,
      railLabel,
      kind,
      contactX,
      contactY,
      headline: 'SHORT-CIRCUIT DISCHARGE',
      cause,
      detail,
      advice,
      reason,
    };
  }

  _beginDischarge(violation) {
    this.warningArcs = [];
    this.lastViolation = violation;
    violation.nodeA.isShortCircuited = true;
    violation.nodeB.isShortCircuited = true;
    violation.nodeA.isDragging = false;
    violation.nodeB.isDragging = false;

    this.activeDischarge = {
      ...violation,
      elapsed: 0,
      duration: DISCHARGE_DURATION_SEC,
      cracks: buildCrackPaths(
        violation.contactX,
        violation.contactY,
        Math.round(violation.contactX * 13 + violation.contactY * 7)
      ),
    };
  }

  _detectPairWarning(a, b, railNetwork) {
    const directDist = Math.hypot(a.x - b.x, a.y - b.y);
    const segA = railNetwork.getSegment(a.railId);
    const segB = railNetwork.getSegment(b.railId);
    if (!segA || !segB) {
      return null;
    }

    // Find shared junction if the two occupied segments are directly adjacent.
    let sharedJunction = null;
    if (segA.junctionRefs && segB.junctionRefs) {
      for (const jA of segA.junctionRefs) {
        const matchB = segB.junctionRefs.find((jB) => jB.junctionId === jA.junctionId);
        if (matchB && railNetwork.canTraverse(segA.id, segB.id)) {
          const distA = Math.hypot(a.x - jA.x, a.y - jA.y);
          const distB = Math.hypot(b.x - jA.x, b.y - jA.y);
          const minEndpointDist = Math.min(distA, distB);
          const pathDist = distA + distB;
          if (!sharedJunction || pathDist < sharedJunction.pathDist) {
            sharedJunction = {
              x: jA.x,
              y: jA.y,
              pathDist,
              minEndpointDist,
            };
          }
        }
      }
    }

    if (
      sharedJunction &&
      (sharedJunction.pathDist <= WARNING_PATH_DISTANCE_PX ||
        sharedJunction.minEndpointDist <= WARNING_JUNCTION_PROXIMITY_PX)
    ) {
      const pathSeverity = 1 - sharedJunction.pathDist / WARNING_PATH_DISTANCE_PX;
      const proxSeverity = 1 - sharedJunction.minEndpointDist / WARNING_JUNCTION_PROXIMITY_PX;
      const severity = Math.min(1, Math.max(0.2, pathSeverity, proxSeverity));
      return {
        nodeA: a,
        nodeB: b,
        charge: a.charge,
        junctionPoint: { x: sharedJunction.x, y: sharedJunction.y },
        severity,
      };
    }

    if (directDist <= WARNING_DIRECT_DISTANCE_PX) {
      const severity = Math.min(
        1,
        Math.max(0.18, 1 - directDist / WARNING_DIRECT_DISTANCE_PX)
      );
      return {
        nodeA: a,
        nodeB: b,
        charge: a.charge,
        junctionPoint: null,
        severity,
      };
    }

    return null;
  }

  /**
   * Renders active adjacent warning arcs and shattering short-circuit discharge visuals.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  render(ctx, elapsed = 0) {
    this.renderWarnings(ctx, elapsed);
    this.renderDischarge(ctx, elapsed);
  }

  /**
   * Renders warning arcs and threatened junction rings beneath node tile faces.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  renderWarnings(ctx, elapsed = 0) {
    if (this.warningArcs.length === 0) {
      return;
    }

    const flickerStep = Math.floor(elapsed * 24);
    for (let i = 0; i < this.warningArcs.length; i += 1) {
      const arc = this.warningArcs[i];
      const isPos = arc.charge === NODE_CHARGE.POSITIVE;
      const colors = isPos
        ? {
            outer: `rgba(255, 118, 42, ${(0.38 + arc.severity * 0.4).toFixed(3)})`,
            core: `rgba(255, 240, 178, ${(0.65 + arc.severity * 0.32).toFixed(3)})`,
            outerWidth: 5 + arc.severity * 3,
            coreWidth: 1.8,
          }
        : {
            outer: `rgba(74, 172, 255, ${(0.38 + arc.severity * 0.4).toFixed(3)})`,
            core: `rgba(222, 246, 255, ${(0.65 + arc.severity * 0.32).toFixed(3)})`,
            outerWidth: 5 + arc.severity * 3,
            coreWidth: 1.8,
          };

      const seedBase = flickerStep * 97 + i * 31;
      const jitter = 7 + arc.severity * 9;

      if (arc.junctionPoint) {
        const jx = arc.junctionPoint.x;
        const jy = arc.junctionPoint.y;

        drawJaggedBolt(ctx, arc.nodeA.x, arc.nodeA.y, jx, jy, jitter, seedBase, colors);
        drawJaggedBolt(ctx, jx, jy, arc.nodeB.x, arc.nodeB.y, jitter, seedBase + 13, colors);

        // Pulsing danger halo right on the threatened junction hub.
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 14);
        ctx.save();
        ctx.strokeStyle = isPos
          ? `rgba(255, 110, 48, ${(0.45 + pulse * 0.35).toFixed(3)})`
          : `rgba(92, 188, 255, ${(0.45 + pulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(jx, jy, 17 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        drawJaggedBolt(
          ctx,
          arc.nodeA.x,
          arc.nodeA.y,
          arc.nodeB.x,
          arc.nodeB.y,
          jitter,
          seedBase,
          colors
        );
      }
    }
  }

  /**
   * Renders shattering cracks and high-energy short-circuit discharge bolts over tiles.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  renderDischarge(ctx, elapsed = 0) {
    if (!this.activeDischarge) {
      return;
    }

    const d = this.activeDischarge;
    const progress = Math.min(1, d.elapsed / d.duration);
    const isPos = d.charge === NODE_CHARGE.POSITIVE;
    const flickerSeed = Math.floor(elapsed * 32) * 53;

    // 1. Expanding electrical flash ring at the discharge contact point.
    ctx.save();
    const flashRadius = 18 + progress * 110;
    const flashAlpha = Math.max(0, 1 - progress * 0.85);
    const grad = ctx.createRadialGradient(
      d.contactX,
      d.contactY,
      2,
      d.contactX,
      d.contactY,
      flashRadius
    );
    grad.addColorStop(0, `rgba(255, 252, 232, ${(flashAlpha * 0.85).toFixed(3)})`);
    grad.addColorStop(
      0.4,
      isPos
        ? `rgba(255, 128, 48, ${(flashAlpha * 0.52).toFixed(3)})`
        : `rgba(88, 186, 255, ${(flashAlpha * 0.52).toFixed(3)})`
    );
    grad.addColorStop(1, 'rgba(255, 128, 48, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(d.contactX, d.contactY, flashRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Shattered plaster crack fracture lines radiating from contact point.
    ctx.strokeStyle = 'rgba(32, 22, 16, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const segs of d.cracks) {
      ctx.beginPath();
      ctx.moveTo(d.contactX, d.contactY);
      const visibleCount = Math.max(1, Math.ceil(segs.length * Math.min(1, progress * 2.2)));
      for (let i = 0; i < visibleCount; i += 1) {
        ctx.lineTo(segs[i].x, segs[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 3. Blazing twin arc bolts between the colliding identical nodes.
    const boltColors = isPos
      ? {
          outer: 'rgba(232, 68, 38, 0.78)',
          core: 'rgba(255, 248, 210, 0.96)',
          outerWidth: 9,
          coreWidth: 3,
        }
      : {
          outer: 'rgba(56, 152, 248, 0.78)',
          core: 'rgba(236, 250, 255, 0.96)',
          outerWidth: 9,
          coreWidth: 3,
        };
    drawJaggedBolt(
      ctx,
      d.nodeA.x,
      d.nodeA.y,
      d.nodeB.x,
      d.nodeB.y,
      18,
      flickerSeed,
      boltColors
    );
    drawJaggedBolt(
      ctx,
      d.nodeA.x,
      d.nodeA.y,
      d.nodeB.x,
      d.nodeB.y,
      14,
      flickerSeed + 19,
      boltColors
    );
  }
}

    return { ChargeHazardSystem };
  })();

  __mods['src/systems/ParticleSystem.js'] = (function () {
const { NODE_CHARGE } = __mods['src/entities/Node.js'];

const MAX_PARTICLES = 260;

const GOLD_LEAF_COLORS = ['#fff5c4', '#f6d167', '#dfa638', '#c68421'];
const WET_PLASTER_COLORS = ['#fff9ea', '#efe1c2', '#dfcea8'];
const DRY_PLASTER_COLORS = ['#b9ae9a', '#988e7c', '#746c5e'];
const POS_SPARK_COLORS = ['#fff0ad', '#ffbe4d', '#ff7b36'];
const NEG_SPARK_COLORS = ['#dcf5ff', '#80ccff', '#3a86e8'];
const SHATTER_SHARD_COLORS = ['#f0c869', '#3f7cc2', '#a64832', '#2f2419'];

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Manages pooled 2D canvas particles and tactile screen feedback:
 * - Gold-leaf sparkles on cadence lock
 * - Wet plaster flecks / dry stone chips during node sliding
 * - Electric repulsion sparks on same-charge near-misses
 * - Shatter debris + decaying camera shake and tint flash on failure
 */
class ParticleSystem {
  constructor({ maxParticles = MAX_PARTICLES } = {}) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.flashColor = 'rgba(255, 255, 255, 0)';
    this.flashAlpha = 0;
    this.flashDuration = 0;
    this.flashElapsed = 0;

    this._slideEmitCooldown = 0;
    this._sparkEmitCooldown = 0;
  }

  /**
   * Clears all active particles, camera shake, and screen flashes.
   */
  reset() {
    this.particles.length = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.flashDuration = 0;
    this.flashElapsed = 0;
    this._slideEmitCooldown = 0;
    this._sparkEmitCooldown = 0;
  }

  /**
   * Triggers a decaying camera shake pulse.
   * @param {number} [intensity] Max displacement in logical pixels.
   * @param {number} [duration] Duration in seconds.
   */
  triggerShake(intensity = 6.5, duration = 0.42) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration - this.shakeTime, duration);
    this.shakeTime = 0;
  }

  /**
   * Triggers a brief translucent color flash overlay across the stage.
   * @param {string} rgbaBase CSS rgb/rgba base color (alpha handled dynamically).
   * @param {number} [peakAlpha]
   * @param {number} [duration]
   */
  triggerFlash(rgbPrefix = '255, 224, 130', peakAlpha = 0.22, duration = 0.26) {
    this.flashColor = rgbPrefix;
    this.flashAlpha = Math.max(this.flashAlpha, peakAlpha);
    this.flashDuration = Math.max(0.05, duration);
    this.flashElapsed = 0;
  }

  /**
   * Returns current decaying camera shake offset in logical pixels.
   * @returns {{ x: number, y: number }}
   */
  getShakeOffset() {
    if (this.shakeDuration <= 0 || this.shakeTime >= this.shakeDuration) {
      return { x: 0, y: 0 };
    }
    const progress = this.shakeTime / this.shakeDuration;
    const decay = (1 - progress) * (1 - progress);
    const mag = this.shakeIntensity * decay;
    const phase = this.shakeTime * 74;
    return {
      x: Math.sin(phase * 1.6) * mag,
      y: Math.cos(phase * 2.1) * mag,
    };
  }

  /**
   * Emits fluttering gold-leaf sparkles when a platform locks cadence synchronization.
   * @param {number} x
   * @param {number} y
   * @param {number} [count]
   */
  emitGoldLeafBurst(x, y, count = 22) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + randomRange(-0.22, 0.22);
      const speed = randomRange(42, 145);
      this._spawn({
        kind: 'goldLeaf',
        x: x + randomRange(-18, 18),
        y: y + randomRange(-8, 8),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - randomRange(25, 65),
        gravity: 90,
        drag: 2.2,
        size: randomRange(3.2, 6.2),
        rotation: randomRange(0, Math.PI * 2),
        spin: randomRange(-8, 8),
        life: randomRange(0.55, 1.05),
        color: pickRandom(GOLD_LEAF_COLORS),
        flutterPhase: randomRange(0, Math.PI * 2),
      });
    }
  }

  /**
   * Emits wet lime droplets or dry chalk chips when sliding a node along a rail.
   * @param {number} x
   * @param {number} y
   * @param {number} dirX
   * @param {number} dirY
   * @param {number} [plasterSaturation]
   * @param {number} [distanceMoved]
   */
  emitPlasterFlecks(x, y, dirX, dirY, plasterSaturation = 0, distanceMoved = 10) {
    if (distanceMoved < 0.5 || this._slideEmitCooldown > 0) {
      return;
    }
    this._slideEmitCooldown = 0.028;

    const isDry = plasterSaturation >= 0.45;
    const palette = isDry ? DRY_PLASTER_COLORS : WET_PLASTER_COLORS;
    const count = Math.min(5, Math.max(2, Math.round(distanceMoved / 8)));
    const backAngle = Math.atan2(-dirY, -dirX);

    for (let i = 0; i < count; i += 1) {
      const spread = randomRange(-0.95, 0.95);
      const ang = backAngle + spread;
      const speed = randomRange(32, 96);
      this._spawn({
        kind: isDry ? 'chip' : 'droplet',
        x: x - dirX * 10 + randomRange(-6, 6),
        y: y - dirY * 10 + randomRange(-6, 6),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - randomRange(10, 32),
        gravity: isDry ? 220 : 170,
        drag: 3.1,
        size: isDry ? randomRange(2.2, 4.2) : randomRange(2.0, 3.6),
        rotation: randomRange(0, Math.PI * 2),
        spin: randomRange(-6, 6),
        life: randomRange(0.24, 0.46),
        color: pickRandom(palette),
      });
    }
  }

  /**
   * Emits electric repulsion sparks on adjacent same-charge near-misses.
   * @param {number} x
   * @param {number} y
   * @param {'+' | '-'} [charge]
   * @param {number} [severity]
   * @param {number} [count]
   */
  emitRepulsionSparks(x, y, charge = NODE_CHARGE.POSITIVE, severity = 0.6, count = 4) {
    const palette = charge === NODE_CHARGE.POSITIVE ? POS_SPARK_COLORS : NEG_SPARK_COLORS;
    const clampedSev = Math.min(1, Math.max(0.2, severity));

    for (let i = 0; i < count; i += 1) {
      const ang = randomRange(0, Math.PI * 2);
      const speed = randomRange(90, 210) * (0.7 + clampedSev * 0.5);
      this._spawn({
        kind: 'spark',
        x: x + randomRange(-8, 8),
        y: y + randomRange(-8, 8),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        gravity: 60,
        drag: 4.5,
        size: randomRange(2.0, 3.4),
        rotation: ang,
        spin: 0,
        life: randomRange(0.16, 0.34),
        color: pickRandom(palette),
      });
    }
  }

  /**
   * Updates rate-limited proximity sparks for active ChargeHazard warning arcs.
   * @param {number} dt
   * @param {Array<Object>} warningArcs
   */
  emitWarningArcSparks(dt, warningArcs) {
    this._sparkEmitCooldown = Math.max(0, this._sparkEmitCooldown - dt);
    if (!Array.isArray(warningArcs) || warningArcs.length === 0 || this._sparkEmitCooldown > 0) {
      return;
    }

    let emitted = false;
    for (const arc of warningArcs) {
      if (arc.severity < 0.38) {
        continue;
      }
      const originX = arc.junctionPoint
        ? arc.junctionPoint.x
        : (arc.nodeA.x + arc.nodeB.x) * 0.5;
      const originY = arc.junctionPoint
        ? arc.junctionPoint.y
        : (arc.nodeA.y + arc.nodeB.y) * 0.5;
      this.emitRepulsionSparks(originX, originY, arc.charge, arc.severity, 3);
      emitted = true;
    }

    if (emitted) {
      this._sparkEmitCooldown = 0.065;
    }
  }

  /**
   * Emits shattering mosaic shards, stone rubble, and spark streaks on level failure.
   * @param {number} x
   * @param {number} y
   * @param {'shortCircuit' | 'plasterOverwhelm'} [kind]
   * @param {'+' | '-'} [charge]
   */
  emitFailureShatter(x, y, kind = 'shortCircuit', charge = NODE_CHARGE.POSITIVE) {
    const isShort = kind === 'shortCircuit';
    const shardCount = isShort ? 26 : 22;

    for (let i = 0; i < shardCount; i += 1) {
      const ang = (i / shardCount) * Math.PI * 2 + randomRange(-0.25, 0.25);
      const speed = randomRange(75, 240);
      this._spawn({
        kind: 'chip',
        x: x + randomRange(-12, 12),
        y: y + randomRange(-12, 12),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - randomRange(30, 80),
        gravity: 280,
        drag: 1.5,
        size: randomRange(3.2, 6.4),
        rotation: randomRange(0, Math.PI * 2),
        spin: randomRange(-12, 12),
        life: randomRange(0.45, 0.85),
        color: isShort ? pickRandom(SHATTER_SHARD_COLORS) : pickRandom(DRY_PLASTER_COLORS),
      });
    }

    if (isShort) {
      this.emitRepulsionSparks(x, y, charge, 1.0, 16);
      this.triggerShake(7.5, 0.46);
      this.triggerFlash(
        charge === NODE_CHARGE.POSITIVE ? '255, 132, 56' : '96, 186, 255',
        0.26,
        0.3
      );
    } else {
      this.triggerShake(5.5, 0.45);
      this.triggerFlash('178, 166, 146', 0.22, 0.32);
    }
  }

  /**
   * Advances all active particles, cooldowns, camera shake, and screen flash timers.
   * @param {number} dt
   */
  update(dt) {
    if (dt <= 0) {
      return;
    }

    this._slideEmitCooldown = Math.max(0, this._slideEmitCooldown - dt);

    if (this.shakeTime < this.shakeDuration) {
      this.shakeTime = Math.min(this.shakeDuration, this.shakeTime + dt);
    }

    if (this.flashAlpha > 0 && this.flashDuration > 0) {
      this.flashElapsed += dt;
      if (this.flashElapsed >= this.flashDuration) {
        this.flashAlpha = 0;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }

      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;
    }
  }

  /**
   * Renders all pooled particles and optional subtle full-stage flash overlay.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [width]
   * @param {number} [height]
   */
  render(ctx, width = 1280, height = 720) {
    if (this.particles.length > 0) {
      ctx.save();
      for (const p of this.particles) {
        const lifeRatio = 1 - p.age / p.life;
        const alpha = Math.min(1, lifeRatio * 1.35);

        if (p.kind === 'goldLeaf') {
          this._drawGoldLeaf(ctx, p, alpha);
        } else if (p.kind === 'spark') {
          this._drawSpark(ctx, p, alpha);
        } else if (p.kind === 'chip') {
          this._drawChip(ctx, p, alpha);
        } else {
          this._drawDroplet(ctx, p, alpha);
        }
      }
      ctx.restore();
    }

    if (this.flashAlpha > 0 && this.flashDuration > 0) {
      const t = 1 - this.flashElapsed / this.flashDuration;
      const alpha = Math.max(0, this.flashAlpha * t);
      if (alpha > 0.005) {
        ctx.save();
        ctx.fillStyle = `rgba(${this.flashColor}, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }
  }

  _drawGoldLeaf(ctx, p, alpha) {
    const flutter = 0.45 + 0.55 * Math.abs(Math.cos(p.age * 13 + p.flutterPhase));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.scale(1, flutter);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.lineTo(p.size * 0.65, 0);
    ctx.lineTo(0, p.size);
    ctx.lineTo(-p.size * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawSpark(ctx, p, alpha) {
    const tailX = p.x - p.vx * 0.032;
    const tailY = p.y - p.vy * 0.032;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawChip(ctx, p, alpha) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.5, -p.size * 0.4, p.size, p.size * 0.8);
    ctx.restore();
  }

  _drawDroplet(ctx, p, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _spawn(particle) {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }
    this.particles.push({
      age: 0,
      gravity: 0,
      drag: 0,
      spin: 0,
      flutterPhase: 0,
      ...particle,
    });
  }
}

    return { ParticleSystem };
  })();

  __mods['src/systems/ProgressionStore.js'] = (function () {
const DEFAULT_STORAGE_KEY = 'fresco_metronome_save_v1';
const DEFAULT_TOTAL_LEVELS = 7;

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) {
    return explicitStorage;
  }
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Computes 1 to 3 star rating based on completion speed and plaster preservation.
 * @param {Object} params
 * @param {number} [params.levelNumber]
 * @param {number} [params.playTime]
 * @param {number} [params.peakPlaster] Peak plaster saturation at completion (0..1).
 * @returns {number} Integer star count in [1, 3].
 */
function computeStarRating({ levelNumber = 1, playTime = 0, peakPlaster = 0 } = {}) {
  const safeNum = Math.max(1, Number(levelNumber) || 1);
  const safeTime = Math.max(0, Number(playTime) || 0);
  const safePlaster = Math.min(1, Math.max(0, Number(peakPlaster) || 0));

  const parThreeStarSec = 14 + safeNum * 3.5;
  const parTwoStarSec = 26 + safeNum * 5.0;

  if (safeTime <= parThreeStarSec && safePlaster <= 0.62) {
    return 3;
  }
  if (safeTime <= parTwoStarSec || safePlaster <= 0.76) {
    return 2;
  }
  return 1;
}

function createEmptySave(totalLevels = DEFAULT_TOTAL_LEVELS) {
  return {
    version: 1,
    totalLevels,
    highestUnlockedIndex: 0,
    lastPlayedIndex: 0,
    allUnlockedOverride: false,
    levels: {},
  };
}

/**
 * Manages campaign progression, best completion times, star ratings,
 * and persistent serialization via localStorage (with safe in-memory fallback).
 */
class ProgressionStore {
  /**
   * @param {Object} [options]
   * @param {string} [options.storageKey]
   * @param {number} [options.totalLevels]
   * @param {Storage | null} [options.storage]
   */
  constructor({
    storageKey = DEFAULT_STORAGE_KEY,
    totalLevels = DEFAULT_TOTAL_LEVELS,
    storage = undefined,
  } = {}) {
    this.storageKey = storageKey;
    this.totalLevels = Math.max(1, totalLevels);
    this._storage = resolveStorage(storage);
    this.data = this.load();
  }

  /**
   * Loads saved state from storage or initializes clean defaults.
   */
  load() {
    const base = createEmptySave(this.totalLevels);
    if (!this._storage) {
      return base;
    }

    try {
      const raw = this._storage.getItem(this.storageKey);
      if (!raw) {
        return base;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return base;
      }

      const maxIdx = this.totalLevels - 1;
      const unlocked = Number.isInteger(parsed.highestUnlockedIndex)
        ? Math.min(maxIdx, Math.max(0, parsed.highestUnlockedIndex))
        : 0;
      const lastPlayed = Number.isInteger(parsed.lastPlayedIndex)
        ? Math.min(maxIdx, Math.max(0, parsed.lastPlayedIndex))
        : unlocked;

      const levels = {};
      if (parsed.levels && typeof parsed.levels === 'object') {
        for (const [id, entry] of Object.entries(parsed.levels)) {
          if (!entry || typeof entry !== 'object') continue;
          const stars = Number.isFinite(entry.stars)
            ? Math.min(3, Math.max(0, Math.round(entry.stars)))
            : 0;
          const bestTime =
            typeof entry.bestTime === 'number' && Number.isFinite(entry.bestTime) && entry.bestTime >= 0
              ? entry.bestTime
              : null;
          levels[id] = {
            completed: Boolean(entry.completed) || stars > 0,
            bestTime,
            stars,
            attempts: Number.isInteger(entry.attempts) ? Math.max(0, entry.attempts) : 0,
          };
        }
      }

      return {
        version: 1,
        totalLevels: this.totalLevels,
        highestUnlockedIndex: unlocked,
        lastPlayedIndex: lastPlayed,
        allUnlockedOverride: Boolean(parsed.allUnlockedOverride),
        levels,
      };
    } catch {
      return base;
    }
  }

  /**
   * Persists current progression state to localStorage.
   * @returns {boolean} True when persisted to storage.
   */
  save() {
    if (!this._storage) {
      return false;
    }
    try {
      this._storage.setItem(this.storageKey, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Resets progression cleanly to initial apprentice state (Level 1 unlocked).
   */
  reset() {
    this.data = createEmptySave(this.totalLevels);
    this.save();
  }

  /**
   * Unlocks all campaign levels so masters or testers can access any dome vault immediately.
   */
  unlockAll() {
    this.data.highestUnlockedIndex = this.totalLevels - 1;
    this.data.allUnlockedOverride = true;
    this.save();
  }

  /**
   * Returns true if the 0-based level index is accessible.
   * @param {number} levelIndex
   */
  isLevelUnlocked(levelIndex) {
    if (levelIndex < 0 || levelIndex >= this.totalLevels) {
      return false;
    }
    return this.data.allUnlockedOverride || levelIndex <= this.data.highestUnlockedIndex;
  }

  /**
   * Records which level index was most recently entered.
   * @param {number} levelIndex
   */
  setLastPlayed(levelIndex) {
    if (levelIndex >= 0 && levelIndex < this.totalLevels) {
      this.data.lastPlayedIndex = levelIndex;
      this.save();
    }
  }

  /**
   * Returns saved completion metrics for a level id.
   * @param {string} levelId
   */
  getLevelRecord(levelId) {
    const existing = this.data.levels[levelId];
    if (!existing) {
      return { completed: false, bestTime: null, stars: 0, attempts: 0 };
    }
    return { ...existing };
  }

  /**
   * Increments play attempts when starting a level run.
   * @param {string} levelId
   */
  recordAttempt(levelId) {
    if (!levelId) return;
    const prev = this.getLevelRecord(levelId);
    this.data.levels[levelId] = {
      ...prev,
      attempts: prev.attempts + 1,
    };
    this.save();
  }

  /**
   * Records a level clear, awards 1-3 stars, updates best time, and unlocks the next vault.
   * @param {Object} params
   * @param {number} params.levelIndex
   * @param {string} params.levelId
   * @param {number} [params.levelNumber]
   * @param {number} params.playTime
   * @param {number} [params.peakPlaster]
   */
  recordLevelClear({ levelIndex, levelId, levelNumber, playTime, peakPlaster = 0 }) {
    const num = levelNumber || levelIndex + 1;
    const earnedStars = computeStarRating({ levelNumber: num, playTime, peakPlaster });
    const prev = this.getLevelRecord(levelId);

    const isFirstClear = !prev.completed;
    const isNewBestTime = prev.bestTime === null || playTime < prev.bestTime;
    const isNewBestStars = earnedStars > prev.stars;

    const updated = {
      completed: true,
      bestTime: isNewBestTime ? playTime : prev.bestTime,
      stars: Math.max(prev.stars, earnedStars),
      attempts: Math.max(1, prev.attempts),
    };
    this.data.levels[levelId] = updated;

    const nextUnlock = Math.min(this.totalLevels - 1, Math.max(0, levelIndex + 1));
    if (nextUnlock > this.data.highestUnlockedIndex) {
      this.data.highestUnlockedIndex = nextUnlock;
    }
    this.data.lastPlayedIndex = Math.min(this.totalLevels - 1, Math.max(0, levelIndex));
    this.save();

    return {
      earnedStars,
      bestStars: updated.stars,
      bestTime: updated.bestTime,
      isFirstClear,
      isNewBestTime,
      isNewBestStars,
      unlockedNextIndex: nextUnlock,
    };
  }

  /**
   * Aggregates total stars and completed vaults across the provided campaign level list.
   * @param {Array<{ id: string }>} levels
   */
  getCampaignSummary(levels = []) {
    const count = levels.length || this.totalLevels;
    let totalStars = 0;
    let completedCount = 0;

    for (let i = 0; i < count; i += 1) {
      const lvl = levels[i];
      if (!lvl) continue;
      const rec = this.data.levels[lvl.id];
      if (rec) {
        totalStars += rec.stars || 0;
        if (rec.completed) completedCount += 1;
      }
    }

    return {
      totalStars,
      maxStars: count * 3,
      completedCount,
      totalLevels: count,
      highestUnlockedIndex: this.data.highestUnlockedIndex,
      lastPlayedIndex: this.data.lastPlayedIndex,
      allUnlockedOverride: this.data.allUnlockedOverride,
    };
  }
}

    return { computeStarRating, ProgressionStore };
  })();

  __mods['src/input/slideController.js'] = (function () {
const { RAIL_ORIENTATION } = __mods['src/entities/Rail.js'];

const DEFAULT_KEYBOARD_SPEED = 360;
const POINTER_JUNCTION_CAPTURE_PX = 24;
const KEYBOARD_JUNCTION_ASSIST_PX = 26;
const PERPENDICULAR_PULL_MIN_PX = 10;
const AWAY_FROM_JUNCTION_MIN_PX = 6;
const JUNCTION_HYSTERESIS_PX = 4;

const DIRECTION_BY_KEY = Object.freeze({
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
});

function getSlotIndexFromEvent(event) {
  const code = event.code || '';
  if (code.startsWith('Digit') && code.length === 6) {
    const num = Number(code.slice(5));
    if (num >= 1 && num <= 6) return num - 1;
  }
  if (code.startsWith('Numpad') && code.length === 7) {
    const num = Number(code.slice(6));
    if (num >= 1 && num <= 6) return num - 1;
  }
  const keyNum = Number(event.key);
  if (Number.isInteger(keyNum) && keyNum >= 1 && keyNum <= 6) {
    return keyNum - 1;
  }
  return -1;
}

function clampTargetTForObstacles(segment, fromT, toT) {
  if (!segment || !Array.isArray(segment.obstacles) || segment.obstacles.length === 0) {
    return toT;
  }
  const padT = segment.length > 0 ? Math.min(0.035, 16 / segment.length) : 0;
  let clamped = toT;
  for (const obs of segment.obstacles) {
    const rawMin = Math.min(obs.minT ?? 0, obs.maxT ?? 0);
    const rawMax = Math.max(obs.minT ?? 0, obs.maxT ?? 0);
    const minStop = Math.max(0, rawMin - padT);
    const maxStop = Math.min(1, rawMax + padT);

    if (fromT <= rawMin && clamped > minStop) {
      clamped = Math.min(clamped, Math.min(fromT, minStop) === fromT ? minStop : Math.max(fromT, minStop));
    } else if (fromT >= rawMax && clamped < maxStop) {
      clamped = Math.max(clamped, Math.max(fromT, maxStop) === fromT ? maxStop : Math.min(fromT, maxStop));
    }
  }
  return clamped;
}

/**
 * Manages click/touch dragging and keyboard selection + sliding of ChargedNodes
 * constrained along an interconnected RailNetwork.
 */
class SlideController {
  /**
   * @param {Object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {import('../core/viewport.js').CanvasViewport} options.viewport
   * @param {import('../entities/Rail.js').RailNetwork} options.railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} [options.nodes]
   * @param {() => boolean} [options.isActive]
   * @param {number} [options.slideSpeed]
   * @param {(node: Object, info: Object) => void} [options.onNodeMoved]
   * @param {(node: Object | null, index: number) => void} [options.onNodeSelected]
   */
  constructor({
    canvas,
    viewport,
    railNetwork,
    nodes = [],
    isActive = () => true,
    slideSpeed = DEFAULT_KEYBOARD_SPEED,
    getRailSpeedMultiplier = null,
    onNodeMoved = null,
    onNodeSelected = null,
  }) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.railNetwork = railNetwork;
    this.nodes = nodes;
    this.isActive = isActive;
    this.slideSpeed = slideSpeed;
    this.getRailSpeedMultiplier = getRailSpeedMultiplier;
    this.onNodeMoved = onNodeMoved;
    this.onNodeSelected = onNodeSelected;

    this.selectedIndex = nodes.length > 0 ? 0 : -1;
    this.dragState = null;
    this.heldDirections = new Set();

    this._syncSelectionFlags();
  }

  /**
   * Replaces the active rail network and node list (e.g. on level load or reset).
   * @param {{ railNetwork?: Object, nodes?: Array }} next
   */
  setLevelData({ railNetwork, nodes }) {
    this.clearInputState();
    if (railNetwork) {
      this.railNetwork = railNetwork;
    }
    if (Array.isArray(nodes)) {
      this.nodes = nodes;
      this.selectedIndex = nodes.length > 0 ? 0 : -1;
    }
    this._syncSelectionFlags();
  }

  /**
   * Returns the currently selected node, or null if none exist.
   */
  getSelectedNode() {
    if (this.selectedIndex < 0 || this.selectedIndex >= this.nodes.length) {
      return null;
    }
    return this.nodes[this.selectedIndex];
  }

  /**
   * Returns true if a pointer drag is currently active.
   */
  isDragging() {
    return Boolean(this.dragState);
  }

  /**
   * Clears active drag state and held keyboard directions.
   */
  clearInputState() {
    if (this.dragState) {
      this._releaseDrag(this.dragState.pointerId);
    }
    this.heldDirections.clear();
  }

  /**
   * Selects a node by 0-based index.
   * @param {number} index
   * @returns {boolean}
   */
  selectNodeByIndex(index) {
    if (index < 0 || index >= this.nodes.length) {
      return false;
    }
    this.selectedIndex = index;
    this._syncSelectionFlags();
    if (typeof this.onNodeSelected === 'function') {
      this.onNodeSelected(this.getSelectedNode(), this.selectedIndex);
    }
    return true;
  }

  /**
   * Cycles keyboard selection forward (+1) or backward (-1).
   * @param {number} [step]
   * @returns {boolean}
   */
  cycleSelection(step = 1) {
    if (this.nodes.length === 0) {
      return false;
    }
    const base = this.selectedIndex >= 0 ? this.selectedIndex : 0;
    const next = (base + step + this.nodes.length * 4) % this.nodes.length;
    return this.selectNodeByIndex(next);
  }

  /**
   * Handles pointerdown on the canvas; returns true if a node drag started.
   * @param {PointerEvent} event
   * @returns {boolean}
   */
  handlePointerDown(event) {
    if (!this.isActive()) {
      return false;
    }
    if (typeof event.button === 'number' && event.button !== 0) {
      return false;
    }

    const point = this.viewport.screenToLogical(event.clientX, event.clientY);
    if (!point.inside) {
      return false;
    }

    // Prioritize unlocked interactive nodes over locked nodes when opposite charges overlap.
    let hitIndex = -1;
    let bestPriority = -1;
    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      const candidate = this.nodes[i];
      if (!candidate.containsPoint(point.x, point.y)) continue;
      const priority = (candidate.isLocked ? 0 : 4) + (candidate.isSelected ? 2 : 0);
      if (priority > bestPriority) {
        bestPriority = priority;
        hitIndex = i;
      }
    }
    if (hitIndex < 0) {
      return false;
    }

    const node = this.nodes[hitIndex];
    this.selectNodeByIndex(hitIndex);

    if (node.isLocked) {
      return true;
    }

    node.isDragging = true;
    this.dragState = {
      node,
      pointerId: event.pointerId ?? 0,
      grabDx: node.x - point.x,
      grabDy: node.y - point.y,
    };

    if (this.canvas && typeof this.canvas.setPointerCapture === 'function' && event.pointerId !== undefined) {
      try {
        this.canvas.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic pointer ids in headless/test contexts.
      }
    }

    return true;
  }

  /**
   * Handles pointermove for active node dragging.
   * @param {PointerEvent} event
   * @returns {boolean} True if an active drag consumed the move.
   */
  handlePointerMove(event) {
    if (!this.dragState) {
      return false;
    }
    if (!this.isActive()) {
      this.clearInputState();
      return false;
    }
    const pointerId = event.pointerId ?? 0;
    if (pointerId !== this.dragState.pointerId) {
      return false;
    }

    const point = this.viewport.screenToLogical(event.clientX, event.clientY);
    const desiredX = point.x + this.dragState.grabDx;
    const desiredY = point.y + this.dragState.grabDy;
    const node = this.dragState.node;
    const speedMult = this.getRailSpeedMultiplier
      ? this.getRailSpeedMultiplier(node.railId, node)
      : 1;

    if (node.isLocked || speedMult <= 0) {
      this._releaseDrag(pointerId);
      return false;
    }

    const targetX =
      speedMult < 0.999 ? node.x + (desiredX - node.x) * speedMult : desiredX;
    const targetY =
      speedMult < 0.999 ? node.y + (desiredY - node.y) * speedMult : desiredY;

    this.slideNodeToward(node, targetX, targetY);
    return true;
  }

  /**
   * Handles pointerup / pointercancel to conclude node dragging.
   * @param {PointerEvent} event
   * @returns {boolean} True if a drag was active and ended.
   */
  handlePointerUp(event) {
    if (!this.dragState) {
      return false;
    }
    const pointerId = event.pointerId ?? 0;
    if (pointerId !== this.dragState.pointerId) {
      return false;
    }
    this._releaseDrag(pointerId);
    return true;
  }

  /**
   * Handles keydown for node selection (Tab / 1-6) and directional sliding (WASD / Arrows).
   * @param {KeyboardEvent} event
   * @returns {boolean} True if the input controller handled the key event.
   */
  handleKeyDown(event) {
    if (!this.isActive()) {
      return false;
    }

    if (event.code === 'Tab') {
      event.preventDefault();
      if (!event.repeat) {
        this.cycleSelection(event.shiftKey ? -1 : 1);
      }
      return true;
    }

    const slotIdx = getSlotIndexFromEvent(event);
    if (slotIdx >= 0) {
      event.preventDefault();
      if (!event.repeat) {
        this.selectNodeByIndex(slotIdx);
      }
      return true;
    }

    const dir = DIRECTION_BY_KEY[event.code];
    if (dir) {
      event.preventDefault();
      this.heldDirections.add(dir);
      return true;
    }

    return false;
  }

  /**
   * Handles keyup to stop directional keyboard sliding.
   * @param {KeyboardEvent} event
   */
  handleKeyUp(event) {
    const dir = DIRECTION_BY_KEY[event.code];
    if (dir) {
      this.heldDirections.delete(dir);
    }
  }

  /**
   * Advances keyboard-driven sliding in the fixed-timestep simulation loop.
   * @param {number} dt
   */
  update(dt) {
    if (!this.isActive()) {
      if (this.heldDirections.size > 0 || this.dragState) {
        this.clearInputState();
      }
      return;
    }

    if (this.dragState || this.heldDirections.size === 0) {
      return;
    }

    const selected = this.getSelectedNode();
    if (!selected || selected.isLocked) {
      return;
    }

    let dirX = 0;
    let dirY = 0;
    if (this.heldDirections.has('left')) dirX -= 1;
    if (this.heldDirections.has('right')) dirX += 1;
    if (this.heldDirections.has('up')) dirY -= 1;
    if (this.heldDirections.has('down')) dirY += 1;

    if (dirX === 0 && dirY === 0) {
      return;
    }

    const speedMult = this.getRailSpeedMultiplier
      ? this.getRailSpeedMultiplier(selected.railId, selected)
      : 1;
    if (speedMult <= 0) {
      return;
    }

    this.slideNodeByDirection(selected, dirX, dirY, this.slideSpeed * dt * speedMult);
  }

  /**
   * Slides a node smoothly along connected rails toward world target (targetX, targetY).
   * Supports up to two junction transitions per call for fluid corner/T-junction dragging.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {number} targetX
   * @param {number} targetY
   * @returns {number} Distance moved in logical pixels.
   */
  slideNodeToward(node, targetX, targetY) {
    if (!node || node.isLocked || !this.railNetwork) {
      return 0;
    }

    const startRailId = node.railId;
    const startT = node.t;
    const startX = node.x;
    const startY = node.y;
    const legs = [];

    for (let hop = 0; hop < 2; hop += 1) {
      const seg = this.railNetwork.getSegment(node.railId);
      if (!seg || seg.type === RAIL_ORIENTATION.JUNCTION || seg.length <= 0) {
        break;
      }

      const legFromT = node.t;
      const currProj = seg.projectPoint(targetX, targetY);
      const turn = this._findBestPointerTurn(seg, node.t, currProj, targetX, targetY);

      if (turn) {
        const clampedToJunction = clampTargetTForObstacles(seg, node.t, turn.jRef.t);
        if (Math.abs(clampedToJunction - legFromT) > 1e-4) {
          legs.push({
            railId: seg.id,
            fromT: legFromT,
            toT: clampedToJunction,
            distance: Math.abs(clampedToJunction - legFromT) * seg.length,
          });
        }
        if (Math.abs(clampedToJunction - turn.jRef.t) <= 1e-4) {
          node.snapToRail(this.railNetwork, turn.nextSeg.id, turn.nextEntryT);
          continue;
        }
        node.snapToRail(this.railNetwork, seg.id, clampedToJunction);
        break;
      }

      const clampedT = clampTargetTForObstacles(seg, node.t, currProj.t);
      if (Math.abs(clampedT - legFromT) > 1e-4) {
        legs.push({
          railId: seg.id,
          fromT: legFromT,
          toT: clampedT,
          distance: Math.abs(clampedT - legFromT) * seg.length,
        });
      }
      node.snapToRail(this.railNetwork, seg.id, clampedT);
      break;
    }

    const distance = Math.hypot(node.x - startX, node.y - startY);
    this._emitMoveIfChanged(node, startRailId, startT, startX, startY, distance, legs);
    return distance;
  }

  /**
   * Slides a node along connected rails in direction (dirX, dirY) by stepDistance px,
   * automatically assisting turns into nearby orthogonal junctions.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {number} dirX
   * @param {number} dirY
   * @param {number} stepDistance
   * @returns {number} Distance moved in logical pixels.
   */
  slideNodeByDirection(node, dirX, dirY, stepDistance) {
    if (!node || node.isLocked || !this.railNetwork || stepDistance <= 0) {
      return 0;
    }

    const seg = this.railNetwork.getSegment(node.railId);
    if (!seg || seg.type === RAIL_ORIENTATION.JUNCTION || seg.length <= 0) {
      return 0;
    }

    const startRailId = node.railId;
    const startT = node.t;
    const startX = node.x;
    const startY = node.y;
    const legs = [];

    const isH = seg.type === RAIL_ORIENTATION.HORIZONTAL;
    const primaryDir = Math.sign(isH ? dirX : dirY);
    const perpDir = Math.sign(isH ? dirY : dirX);
    const perpType = isH ? RAIL_ORIENTATION.VERTICAL : RAIL_ORIENTATION.HORIZONTAL;

    if (perpDir !== 0) {
      const junctionMatch = this._findKeyboardTurnJunction(
        seg,
        node.t,
        primaryDir,
        perpDir,
        perpType
      );

      if (junctionMatch) {
        const distToJunction = Math.abs(junctionMatch.jRef.t - node.t) * seg.length;
        if (distToJunction > stepDistance && primaryDir === 0) {
          // Pure perpendicular input near a junction glides smoothly into the intersection.
          const deltaT = Math.sign(junctionMatch.jRef.t - node.t) * (stepDistance / seg.length);
          const nextT = clampTargetTForObstacles(seg, node.t, node.t + deltaT);
          if (Math.abs(nextT - node.t) > 1e-4) {
            legs.push({
              railId: seg.id,
              fromT: node.t,
              toT: nextT,
              distance: Math.abs(nextT - node.t) * seg.length,
            });
          }
          node.snapToRail(this.railNetwork, seg.id, nextT);
        } else if (distToJunction <= stepDistance + 1.5) {
          // Enter junction and continue remaining distance along the perpendicular rail.
          const clampedJunctionT = clampTargetTForObstacles(seg, node.t, junctionMatch.jRef.t);
          if (Math.abs(clampedJunctionT - node.t) > 1e-4) {
            legs.push({
              railId: seg.id,
              fromT: node.t,
              toT: clampedJunctionT,
              distance: Math.abs(clampedJunctionT - node.t) * seg.length,
            });
          }
          if (Math.abs(clampedJunctionT - junctionMatch.jRef.t) <= 1e-4) {
            const remainingDist = Math.max(0, stepDistance - distToJunction);
            const nextSeg = junctionMatch.nextSeg;
            const entryT = junctionMatch.nextEntryT;
            const deltaT = nextSeg.length > 0 ? (perpDir * remainingDist) / nextSeg.length : 0;
            const nextT = clampTargetTForObstacles(nextSeg, entryT, entryT + deltaT);
            if (Math.abs(nextT - entryT) > 1e-4) {
              legs.push({
                railId: nextSeg.id,
                fromT: entryT,
                toT: nextT,
                distance: Math.abs(nextT - entryT) * nextSeg.length,
              });
            }
            node.snapToRail(this.railNetwork, nextSeg.id, nextT);
          } else {
            node.snapToRail(this.railNetwork, seg.id, clampedJunctionT);
          }
        } else if (primaryDir !== 0) {
          const deltaT = (primaryDir * stepDistance) / seg.length;
          const nextT = clampTargetTForObstacles(seg, node.t, node.t + deltaT);
          if (Math.abs(nextT - node.t) > 1e-4) {
            legs.push({
              railId: seg.id,
              fromT: node.t,
              toT: nextT,
              distance: Math.abs(nextT - node.t) * seg.length,
            });
          }
          node.snapToRail(this.railNetwork, seg.id, nextT);
        }

        const distance = Math.hypot(node.x - startX, node.y - startY);
        this._emitMoveIfChanged(node, startRailId, startT, startX, startY, distance, legs);
        return distance;
      }
    }

    if (primaryDir !== 0) {
      const deltaT = (primaryDir * stepDistance) / seg.length;
      const nextT = clampTargetTForObstacles(seg, node.t, node.t + deltaT);
      if (Math.abs(nextT - node.t) > 1e-4) {
        legs.push({
          railId: seg.id,
          fromT: node.t,
          toT: nextT,
          distance: Math.abs(nextT - node.t) * seg.length,
        });
      }
      node.snapToRail(this.railNetwork, seg.id, nextT);
    }

    const distance = Math.hypot(node.x - startX, node.y - startY);
    this._emitMoveIfChanged(node, startRailId, startT, startX, startY, distance, legs);
    return distance;
  }

  _findBestPointerTurn(seg, nodeT, currProj, targetX, targetY) {
    if (!seg.junctionRefs || seg.junctionRefs.length === 0) {
      return null;
    }

    const isH = seg.type === RAIL_ORIENTATION.HORIZONTAL;
    const perpendicularPull = isH ? Math.abs(targetY - seg.y) : Math.abs(targetX - seg.x);
    if (perpendicularPull < PERPENDICULAR_PULL_MIN_PX) {
      return null;
    }

    const minT = Math.min(nodeT, currProj.t);
    const maxT = Math.max(nodeT, currProj.t);
    let bestTurn = null;

    for (const jRef of seg.junctionRefs) {
      const distFromNode = Math.abs(nodeT - jRef.t) * seg.length;
      const crossedJunction = jRef.t >= minT - 1e-4 && jRef.t <= maxT + 1e-4;
      if (distFromNode > POINTER_JUNCTION_CAPTURE_PX && !crossedJunction) {
        continue;
      }

      const neighbors = this.railNetwork.getConnectedIds(jRef.junctionId);
      for (const candId of neighbors) {
        const candSeg = this.railNetwork.getSegment(candId);
        if (
          !candSeg ||
          candSeg.id === seg.id ||
          candSeg.type === RAIL_ORIENTATION.JUNCTION ||
          candSeg.type === seg.type ||
          candSeg.length <= 0
        ) {
          continue;
        }
        if (!this.railNetwork.canTraverse(seg.id, candSeg.id)) {
          continue;
        }

        const candProj = candSeg.projectPoint(targetX, targetY);
        const awayFromJunction = Math.hypot(candProj.x - jRef.x, candProj.y - jRef.y);
        if (awayFromJunction < AWAY_FROM_JUNCTION_MIN_PX) {
          continue;
        }
        if (candProj.distance + JUNCTION_HYSTERESIS_PX >= currProj.distance) {
          continue;
        }

        const entryProj = candSeg.projectPoint(jRef.x, jRef.y);
        const score = candProj.distance;
        if (!bestTurn || score < bestTurn.score) {
          bestTurn = {
            jRef,
            nextSeg: candSeg,
            nextEntryT: entryProj.t,
            score,
          };
        }
      }
    }

    return bestTurn;
  }

  _findKeyboardTurnJunction(seg, nodeT, primaryDir, perpDir, perpType) {
    if (!seg.junctionRefs || seg.junctionRefs.length === 0) {
      return null;
    }

    let bestMatch = null;
    for (const jRef of seg.junctionRefs) {
      const distPx = Math.abs(jRef.t - nodeT) * seg.length;
      if (distPx > KEYBOARD_JUNCTION_ASSIST_PX) {
        continue;
      }
      if (primaryDir !== 0 && Math.sign(jRef.t - nodeT) !== primaryDir && distPx > 1.5) {
        continue;
      }

      const neighbors = this.railNetwork.getConnectedIds(jRef.junctionId);
      for (const candId of neighbors) {
        const candSeg = this.railNetwork.getSegment(candId);
        if (!candSeg || candSeg.type !== perpType || candSeg.length <= 0) {
          continue;
        }
        if (!this.railNetwork.canTraverse(seg.id, candSeg.id)) {
          continue;
        }

        const entryProj = candSeg.projectPoint(jRef.x, jRef.y);
        const testTarget = clampTargetTForObstacles(
          candSeg,
          entryProj.t,
          perpDir < 0 ? 0 : 1
        );
        const hasRoom = Math.abs(testTarget - entryProj.t) > 0.005;
        if (!hasRoom) {
          continue;
        }

        if (!bestMatch || distPx < bestMatch.distPx) {
          bestMatch = {
            jRef,
            nextSeg: candSeg,
            nextEntryT: entryProj.t,
            distPx,
          };
        }
      }
    }

    return bestMatch;
  }

  _emitMoveIfChanged(node, fromRailId, fromT, fromX, fromY, distance, legs = []) {
    if (distance > 0.001 && typeof this.onNodeMoved === 'function') {
      this.onNodeMoved(node, {
        fromRailId,
        fromT,
        fromX,
        fromY,
        toRailId: node.railId,
        toT: node.t,
        toX: node.x,
        toY: node.y,
        distance,
        legs,
      });
    }
  }

  _releaseDrag(pointerId) {
    if (!this.dragState) {
      return;
    }
    this.dragState.node.isDragging = false;
    if (
      this.canvas &&
      typeof this.canvas.releasePointerCapture === 'function' &&
      pointerId !== undefined
    ) {
      try {
        if (
          typeof this.canvas.hasPointerCapture !== 'function' ||
          this.canvas.hasPointerCapture(pointerId)
        ) {
          this.canvas.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if pointer capture wasn't active.
      }
    }
    this.dragState = null;
  }

  _syncSelectionFlags() {
    for (let i = 0; i < this.nodes.length; i += 1) {
      this.nodes[i].isSelected = i === this.selectedIndex;
    }
  }
}

    return { SlideController };
  })();

  __mods['src/render/backgroundRenderer.js'] = (function () {
const { LOGICAL_HEIGHT, LOGICAL_WIDTH } = __mods['src/core/viewport.js'];

const PIER_WIDTH = 126;
const ARCH_CENTER_X = LOGICAL_WIDTH * 0.5;
const ARCH_SPRING_Y = 256;
const ARCH_INNER_R = 1346;
const ARCH_OUTER_R = 1400;
const ARCH_CENTER_Y = 1494; // Inner crown = 1494 - 1346 = 148, outer crown = 94
const OCULUS_X = LOGICAL_WIDTH * 0.5;
const OCULUS_Y = 192;

/**
 * Deterministic PRNG (Mulberry32) for procedural stonework, wood grain, and dust motes.
 * @param {number} seed
 * @returns {() => number}
 */
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createOffscreenCanvas(width, height) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return null;
}

function traceRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Procedural Renaissance dome, stonework, timber scaffold, and ambient lighting renderer.
 * Static architectural layers are cached offscreen to keep 60 FPS frame budgets lightweight.
 */
class BackgroundRenderer {
  constructor() {
    this._cacheCanvas = null;
    this._cacheScale = 0;
    this._dustMotes = this._createDustMotes();
  }

  /**
   * Renders the full layered Renaissance background (cached architecture + live lighting).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   * @param {{ dpr?: number, washAlpha?: number }} [options]
   */
  render(ctx, elapsed = 0, options = {}) {
    const { dpr = 1, washAlpha = 0 } = options;
    const targetScale = Math.min(2, Math.max(1, Math.ceil(dpr)));

    this._ensureStaticCache(targetScale);

    if (this._cacheCanvas) {
      ctx.drawImage(this._cacheCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    } else {
      this._drawStaticArchitecture(ctx);
    }

    this._drawDynamicRigging(ctx, elapsed);
    this._drawAmbientLighting(ctx, elapsed);

    if (washAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(243, 231, 207, ${washAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    this._drawInnerFrameBorder(ctx);
  }

  /**
   * Invalidates the cached offscreen static buffer (useful if theme options change).
   */
  invalidateCache() {
    this._cacheCanvas = null;
    this._cacheScale = 0;
  }

  _ensureStaticCache(scale) {
    if (this._cacheCanvas && this._cacheScale === scale) {
      return;
    }

    const canvas = createOffscreenCanvas(
      Math.round(LOGICAL_WIDTH * scale),
      Math.round(LOGICAL_HEIGHT * scale)
    );
    if (!canvas) {
      return;
    }

    const cacheCtx = canvas.getContext('2d', { alpha: false });
    if (!cacheCtx) {
      return;
    }

    cacheCtx.setTransform(scale, 0, 0, scale, 0, 0);
    this._drawStaticArchitecture(cacheCtx);

    this._cacheCanvas = canvas;
    this._cacheScale = scale;
  }

  _createDustMotes() {
    const rng = createRng(167903);
    const motes = [];
    for (let i = 0; i < 28; i += 1) {
      motes.push({
        baseX: 220 + rng() * 840,
        baseY: 130 + rng() * 500,
        radius: 0.9 + rng() * 1.7,
        speedX: (rng() - 0.5) * 7,
        speedY: -3 - rng() * 5.5,
        phase: rng() * Math.PI * 2,
        alpha: 0.16 + rng() * 0.26,
      });
    }
    return motes;
  }

  _drawStaticArchitecture(ctx) {
    this._drawDomeVaultAndPlaster(ctx);
    this._drawArchedStonework(ctx);
    this._drawTimberScaffolding(ctx);
  }

  _drawDomeVaultAndPlaster(ctx) {
    // Deep sunlit cathedral plaster backdrop fading from warm Florentine oculus to slate-umber edges.
    const vaultGrad = ctx.createRadialGradient(
      OCULUS_X,
      OCULUS_Y,
      24,
      ARCH_CENTER_X,
      360,
      LOGICAL_WIDTH * 0.72
    );
    vaultGrad.addColorStop(0, '#fcf3de');
    vaultGrad.addColorStop(0.28, '#efe0bf');
    vaultGrad.addColorStop(0.65, '#d7bc90');
    vaultGrad.addColorStop(1, '#8c7457');

    ctx.fillStyle = vaultGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Distant coffered cupola bays radiating downward from the central oculus.
    ctx.save();
    const ribCount = 12;
    const cofferRings = [72, 136, 212, 300];
    const frescoTints = [
      'rgba(166, 72, 50, 0.11)',
      'rgba(47, 93, 128, 0.12)',
      'rgba(201, 152, 63, 0.11)',
    ];

    for (let r = 0; r < cofferRings.length - 1; r += 1) {
      const rInner = cofferRings[r];
      const rOuter = cofferRings[r + 1];
      for (let i = 0; i < ribCount; i += 1) {
        const a0 = (i / ribCount) * Math.PI * 2;
        const a1 = ((i + 1) / ribCount) * Math.PI * 2;
        const padA = 0.02;

        ctx.fillStyle = frescoTints[(r + i) % frescoTints.length];
        ctx.beginPath();
        ctx.arc(OCULUS_X, OCULUS_Y, rOuter - 5, a0 + padA, a1 - padA);
        ctx.arc(OCULUS_X, OCULUS_Y, rInner + 5, a1 - padA, a0 + padA, true);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(72, 54, 36, 0.13)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        const insetR0 = rInner + 11;
        const insetR1 = rOuter - 11;
        if (insetR1 > insetR0 + 6) {
          ctx.strokeStyle = 'rgba(201, 152, 63, 0.16)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(OCULUS_X, OCULUS_Y, insetR1, a0 + padA * 1.6, a1 - padA * 1.6);
          ctx.arc(OCULUS_X, OCULUS_Y, insetR0, a1 - padA * 1.6, a0 + padA * 1.6, true);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }

    // Glowing oculus ring skylight inside the dome vault.
    const oculusGrad = ctx.createRadialGradient(OCULUS_X, OCULUS_Y, 6, OCULUS_X, OCULUS_Y, 76);
    oculusGrad.addColorStop(0, 'rgba(255, 252, 238, 0.94)');
    oculusGrad.addColorStop(0.55, 'rgba(248, 228, 182, 0.65)');
    oculusGrad.addColorStop(1, 'rgba(232, 196, 116, 0)');
    ctx.fillStyle = oculusGrad;
    ctx.beginPath();
    ctx.arc(OCULUS_X, OCULUS_Y, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(92, 69, 43, 0.28)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(OCULUS_X, OCULUS_Y, 64, 0, Math.PI * 2);
    ctx.stroke();

    // Central wet-plaster fresco wall backing for crisp legibility of rails & nodes.
    const wallGrad = ctx.createRadialGradient(
      ARCH_CENTER_X,
      390,
      50,
      ARCH_CENTER_X,
      390,
      460
    );
    wallGrad.addColorStop(0, 'rgba(247, 237, 215, 0.72)');
    wallGrad.addColorStop(0.75, 'rgba(234, 216, 182, 0.48)');
    wallGrad.addColorStop(1, 'rgba(196, 169, 128, 0.14)');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(160, 150, 960, 500);

    // Faint sinopia plaster guide lines.
    ctx.strokeStyle = 'rgba(164, 74, 50, 0.11)';
    ctx.lineWidth = 1;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(ARCH_CENTER_X, 156);
    ctx.lineTo(ARCH_CENTER_X, 640);
    ctx.moveTo(220, 392);
    ctx.lineTo(1060, 392);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  _drawArchedStonework(ctx) {
    const rng = createRng(481516);
    const stonePalette = ['#cbb79a', '#bfa888', '#b59d7d', '#d3c1a5', '#a99173'];

    ctx.save();

    // Left and right flanking masonry piers + upper spandrel stone fill above the arch.
    const drawPier = (xStart, pierWidth, alignRight) => {
      const courseH = 34;
      for (let row = 0; row * courseH < LOGICAL_HEIGHT; row += 1) {
        const y = row * courseH;
        const offset = (row % 2) * 30;
        let x = xStart - offset;
        while (x < xStart + pierWidth) {
          const blockW = 54 + Math.floor(rng() * 24);
          const bx = Math.max(xStart, x);
          const bw = Math.min(x + blockW, xStart + pierWidth) - bx;
          if (bw > 6) {
            ctx.fillStyle = stonePalette[Math.floor(rng() * stonePalette.length)];
            ctx.fillRect(bx, y, bw, courseH);

            ctx.fillStyle = 'rgba(255, 246, 224, 0.24)';
            ctx.fillRect(bx + 1, y + 1, Math.max(0, bw - 2), 2);

            ctx.fillStyle = 'rgba(38, 29, 20, 0.3)';
            ctx.fillRect(bx, y + courseH - 2, bw, 2);

            ctx.strokeStyle = 'rgba(48, 37, 27, 0.44)';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(bx, y, bw, courseH);

            ctx.fillStyle = 'rgba(48, 36, 24, 0.14)';
            for (let s = 0; s < 3; s += 1) {
              ctx.fillRect(
                bx + 4 + rng() * Math.max(2, bw - 8),
                y + 5 + rng() * (courseH - 10),
                1.5,
                1.5
              );
            }
          }
          x += blockW;
        }
      }

      const shadeGrad = ctx.createLinearGradient(
        alignRight ? xStart : xStart + pierWidth - 26,
        0,
        alignRight ? xStart + 26 : xStart + pierWidth,
        0
      );
      if (alignRight) {
        shadeGrad.addColorStop(0, 'rgba(30, 24, 18, 0.45)');
        shadeGrad.addColorStop(1, 'rgba(30, 24, 18, 0)');
      } else {
        shadeGrad.addColorStop(0, 'rgba(30, 24, 18, 0)');
        shadeGrad.addColorStop(1, 'rgba(30, 24, 18, 0.45)');
      }
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(xStart, 0, pierWidth, LOGICAL_HEIGHT);

      // Carved terracotta cornice caps at springline & lower plinth.
      const edgeX = alignRight ? xStart - 8 : xStart;
      for (const bandY of [ARCH_SPRING_Y - 4, 636]) {
        ctx.fillStyle = '#974530';
        ctx.fillRect(edgeX, bandY, pierWidth + 8, 14);
        ctx.strokeStyle = '#312319';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(edgeX, bandY, pierWidth + 8, 14);

        ctx.fillStyle = 'rgba(232, 196, 116, 0.35)';
        ctx.fillRect(edgeX + 2, bandY + 2, pierWidth + 4, 2);
      }
    };

    drawPier(0, PIER_WIDTH, false);
    drawPier(LOGICAL_WIDTH - PIER_WIDTH, PIER_WIDTH, true);

    // Upper spandrel masonry courses tucked cleanly behind the arch extrados.
    const halfSpan = ARCH_CENTER_X - PIER_WIDTH;
    const halfAngle = Math.asin(halfSpan / ARCH_INNER_R);
    const startAngle = -Math.PI * 0.5 - halfAngle - 0.01;
    const endAngle = -Math.PI * 0.5 + halfAngle + 0.01;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(PIER_WIDTH, 0);
    ctx.lineTo(LOGICAL_WIDTH - PIER_WIDTH, 0);
    ctx.lineTo(LOGICAL_WIDTH - PIER_WIDTH, ARCH_SPRING_Y);
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_OUTER_R, endAngle, startAngle, true);
    ctx.lineTo(PIER_WIDTH, ARCH_SPRING_Y);
    ctx.closePath();
    ctx.clip();

    const spandrelH = 30;
    for (let row = 0; row * spandrelH < ARCH_SPRING_Y; row += 1) {
      const y = row * spandrelH;
      let x = PIER_WIDTH - (row % 2) * 32;
      while (x < LOGICAL_WIDTH - PIER_WIDTH) {
        const w = 58 + Math.floor(rng() * 24);
        ctx.fillStyle = stonePalette[Math.floor(rng() * stonePalette.length)];
        ctx.fillRect(x, y, w, spandrelH);
        ctx.strokeStyle = 'rgba(48, 37, 27, 0.38)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x, y, w, spandrelH);
        x += w;
      }
    }
    ctx.restore();

    // Arch drop shadow cast onto rear dome vault.
    ctx.strokeStyle = 'rgba(26, 20, 14, 0.28)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y + 8, ARCH_INNER_R + 22, startAngle, endAngle);
    ctx.stroke();

    // Terracotta extrados trim ring along the outer arch curve.
    ctx.fillStyle = '#994732';
    ctx.beginPath();
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_OUTER_R + 12, startAngle, endAngle);
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_OUTER_R - 2, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2d2117';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Individual radial stone voussoirs + central gilded keystone.
    const voussoirCount = 25;
    const angleStep = (endAngle - startAngle) / voussoirCount;
    const midIdx = Math.floor(voussoirCount / 2);

    for (let i = 0; i < voussoirCount; i += 1) {
      const a0 = startAngle + i * angleStep;
      const a1 = a0 + angleStep;
      const isKeystone = i === midIdx;
      const rIn = isKeystone ? ARCH_INNER_R - 8 : ARCH_INNER_R;
      const rOut = isKeystone ? ARCH_OUTER_R + 8 : ARCH_OUTER_R;

      ctx.beginPath();
      ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, rOut, a0, a1);
      ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, rIn, a1, a0, true);
      ctx.closePath();

      ctx.fillStyle = isKeystone
        ? '#dcc08e'
        : stonePalette[Math.floor(rng() * stonePalette.length)];
      ctx.fill();

      ctx.strokeStyle = '#31251b';
      ctx.lineWidth = isKeystone ? 1.8 : 1.3;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 245, 220, 0.32)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, rIn + 3, a0 + 0.004, a1 - 0.004);
      ctx.stroke();

      if (isKeystone) {
        const midA = (a0 + a1) * 0.5;
        const kx = ARCH_CENTER_X + Math.cos(midA) * ((rIn + rOut) * 0.5);
        const ky = ARCH_CENTER_Y + Math.sin(midA) * ((rIn + rOut) * 0.5);
        ctx.fillStyle = '#c9983f';
        ctx.beginPath();
        ctx.arc(kx, ky, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2c2015';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawWoodBeam(ctx, x1, y1, x2, y2, thickness, seed = 1) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    if (length < 1) {
      return;
    }
    const angle = Math.atan2(dy, dx);
    const rng = createRng(seed);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    const halfT = thickness * 0.5;

    ctx.fillStyle = 'rgba(18, 13, 9, 0.34)';
    ctx.fillRect(0, -halfT + 4, length, thickness + 2);

    const woodGrad = ctx.createLinearGradient(0, -halfT, 0, halfT);
    woodGrad.addColorStop(0, '#8f6038');
    woodGrad.addColorStop(0.28, '#774c2a');
    woodGrad.addColorStop(0.75, '#59361c');
    woodGrad.addColorStop(1, '#3e2310');

    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, -halfT, length, thickness);

    ctx.strokeStyle = 'rgba(38, 20, 8, 0.34)';
    ctx.lineWidth = 1;
    const grainCount = Math.max(2, Math.floor(thickness / 5));
    for (let g = 0; g < grainCount; g += 1) {
      const gy = -halfT + 3 + (g + 0.5) * ((thickness - 6) / grainCount);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let seg = 28; seg <= length; seg += 28) {
        const wave = (rng() - 0.5) * 2.2;
        ctx.lineTo(seg, gy + wave);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(235, 198, 138, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, -halfT + 1.5);
    ctx.lineTo(length - 1, -halfT + 1.5);
    ctx.stroke();

    ctx.strokeStyle = '#26170c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, -halfT, length, thickness);

    ctx.restore();
  }

  _drawRopeLashing(ctx, cx, cy, size = 18) {
    ctx.save();
    ctx.translate(cx, cy);

    const drawDiagonalWrap = (rot) => {
      ctx.save();
      ctx.rotate(rot);
      for (let i = -1; i <= 1; i += 1) {
        const offset = i * 4.2;
        ctx.strokeStyle = '#2a1d11';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-size * 0.6, offset);
        ctx.lineTo(size * 0.6, offset);
        ctx.stroke();

        ctx.strokeStyle = '#c8a56d';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-size * 0.56, offset);
        ctx.lineTo(size * 0.56, offset);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 240, 200, 0.45)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-size * 0.5, offset - 0.8);
        ctx.lineTo(size * 0.5, offset - 0.8);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawDiagonalWrap(Math.PI * 0.25);
    drawDiagonalWrap(-Math.PI * 0.25);

    ctx.restore();
  }

  _drawPulleyBlock(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = '#5a381d';
    ctx.strokeStyle = '#24160b';
    ctx.lineWidth = 1.5;
    traceRoundedRect(ctx, -11, -15, 22, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#b4873a';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b1e10';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#2b1e10';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawTimberScaffolding(ctx) {
    // Diagonal knee braces in upper corners & lower side bays.
    this._drawWoodBeam(ctx, 92, 232, 224, 108, 15, 11);
    this._drawWoodBeam(ctx, 1188, 232, 1056, 108, 15, 12);
    this._drawWoodBeam(ctx, 92, 412, 198, 290, 14, 13);
    this._drawWoodBeam(ctx, 1188, 412, 1082, 290, 14, 14);
    this._drawWoodBeam(ctx, 92, 616, 196, 492, 14, 15);
    this._drawWoodBeam(ctx, 1188, 616, 1084, 492, 14, 16);

    // Upper gallery cross-beams (split cleanly into left/right tie beams so the center arch keystone remains visible).
    this._drawWoodBeam(ctx, 48, 108, 306, 108, 18, 21);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 306, 108, LOGICAL_WIDTH - 48, 108, 18, 22);

    // Side cantilevered scaffold platforms.
    this._drawWoodBeam(ctx, 56, 290, 206, 290, 16, 23);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 206, 290, LOGICAL_WIDTH - 56, 290, 16, 24);
    this._drawWoodBeam(ctx, 56, 492, 206, 492, 16, 25);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 206, 492, LOGICAL_WIDTH - 56, 492, 16, 26);

    // Main vertical scaffold standards on left and right towers.
    this._drawWoodBeam(ctx, 88, 28, 88, LOGICAL_HEIGHT - 24, 20, 31);
    this._drawWoodBeam(ctx, 154, 28, 154, LOGICAL_HEIGHT - 24, 18, 32);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 154, 28, LOGICAL_WIDTH - 154, LOGICAL_HEIGHT - 24, 18, 33);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 88, 28, LOGICAL_WIDTH - 88, LOGICAL_HEIGHT - 24, 20, 34);

    // Lower workshop deck plank & supporting floor joists.
    this._drawWoodBeam(ctx, 36, 658, LOGICAL_WIDTH - 36, 658, 24, 41);
    for (let x = 250; x <= 1030; x += 260) {
      this._drawWoodBeam(ctx, x, 668, x, LOGICAL_HEIGHT - 20, 16, 50 + x);
    }

    // Static vertical rigging ropes along outer scaffold shafts + pulley blocks.
    for (const rx of [121, LOGICAL_WIDTH - 121]) {
      ctx.save();
      ctx.strokeStyle = 'rgba(26, 18, 10, 0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(rx + 2, 120);
      ctx.lineTo(rx + 2, 652);
      ctx.stroke();

      ctx.strokeStyle = '#c59e62';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rx, 120);
      ctx.lineTo(rx, 652);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(92, 64, 30, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rx, 120);
      ctx.lineTo(rx, 652);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      this._drawPulleyBlock(ctx, rx, 146);
    }

    // Hemp rope lashings at major scaffold timber joints.
    const lashingPoints = [
      [88, 108],
      [154, 108],
      [LOGICAL_WIDTH - 154, 108],
      [LOGICAL_WIDTH - 88, 108],
      [88, 290],
      [154, 290],
      [LOGICAL_WIDTH - 154, 290],
      [LOGICAL_WIDTH - 88, 290],
      [88, 492],
      [154, 492],
      [LOGICAL_WIDTH - 154, 492],
      [LOGICAL_WIDTH - 88, 492],
      [88, 658],
      [154, 658],
      [LOGICAL_WIDTH - 154, 658],
      [LOGICAL_WIDTH - 88, 658],
    ];
    for (const [lx, ly] of lashingPoints) {
      this._drawRopeLashing(ctx, lx, ly, 20);
    }
  }

  _drawDynamicRigging(ctx, elapsed) {
    // Two gently swaying brass workshop lanterns suspended cleanly inside the upper scaffold tie beams.
    const lanterns = [
      { anchorX: 256, anchorY: 117, length: 76, phase: 0.2 },
      { anchorX: LOGICAL_WIDTH - 256, anchorY: 117, length: 76, phase: 1.9 },
    ];

    for (const lantern of lanterns) {
      const sway = Math.sin(elapsed * 0.95 + lantern.phase) * 0.032;
      const tipX = lantern.anchorX + Math.sin(sway) * lantern.length;
      const tipY = lantern.anchorY + Math.cos(sway) * lantern.length;

      ctx.save();

      // Wrought-iron mounting ring at timber anchor.
      ctx.strokeStyle = '#302319';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lantern.anchorX, lantern.anchorY, 3.5, 0, Math.PI * 2);
      ctx.stroke();

      // Hemp rope cord.
      ctx.strokeStyle = '#332314';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(lantern.anchorX, lantern.anchorY + 2);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = '#c8a368';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(lantern.anchorX, lantern.anchorY + 2);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Warm flickering oil-lantern glow halo.
      const flicker = 0.88 + Math.sin(elapsed * 7.3 + lantern.phase * 4) * 0.07;
      const halo = ctx.createRadialGradient(tipX, tipY + 14, 4, tipX, tipY + 14, 92 * flicker);
      halo.addColorStop(0, 'rgba(255, 224, 145, 0.42)');
      halo.addColorStop(0.45, 'rgba(236, 174, 78, 0.16)');
      halo.addColorStop(1, 'rgba(236, 174, 78, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(tipX, tipY + 14, 96, 0, Math.PI * 2);
      ctx.fill();

      // Brass lantern housing.
      ctx.translate(tipX, tipY);
      ctx.rotate(-sway * 0.7);

      ctx.fillStyle = '#31251b';
      ctx.strokeStyle = '#c9983f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.lineTo(8, 2);
      ctx.lineTo(10, 22);
      ctx.lineTo(-10, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 226, 138, ${(0.86 * flicker).toFixed(3)})`;
      ctx.fillRect(-5, 6, 10, 12);

      ctx.fillStyle = '#9c732e';
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.lineTo(0, -6);
      ctx.lineTo(11, 2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  _drawAmbientLighting(ctx, elapsed) {
    ctx.save();

    // Volumetric golden sunbeams streaming diagonally from the dome oculus.
    const beamBreath = 0.88 + Math.sin(elapsed * 0.55) * 0.12;
    const rays = [
      { topX: 590, topW: 48, botX: 330, botW: 210, alpha: 0.08 * beamBreath },
      { topX: 640, topW: 62, botX: 620, botW: 250, alpha: 0.09 * beamBreath },
      { topX: 690, topW: 46, botX: 930, botW: 200, alpha: 0.07 * beamBreath },
    ];

    for (const ray of rays) {
      const grad = ctx.createLinearGradient(ray.topX, OCULUS_Y - 24, ray.botX, 668);
      grad.addColorStop(0, `rgba(255, 244, 206, ${(ray.alpha * 1.45).toFixed(4)})`);
      grad.addColorStop(0.55, `rgba(255, 232, 175, ${ray.alpha.toFixed(4)})`);
      grad.addColorStop(1, 'rgba(255, 232, 175, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ray.topX - ray.topW * 0.5, OCULUS_Y - 24);
      ctx.lineTo(ray.topX + ray.topW * 0.5, OCULUS_Y - 24);
      ctx.lineTo(ray.botX + ray.botW * 0.5, 668);
      ctx.lineTo(ray.botX - ray.botW * 0.5, 668);
      ctx.closePath();
      ctx.fill();
    }

    // Drifting sunlit plaster dust motes.
    for (const mote of this._dustMotes) {
      const x =
        210 +
        (((mote.baseX - 210 + elapsed * mote.speedX + Math.sin(elapsed * 0.8 + mote.phase) * 14) %
          860 +
          860) %
          860);
      const y =
        130 +
        (((mote.baseY - 130 + elapsed * mote.speedY) % 510 + 510) % 510);
      const twinkle = 0.65 + Math.sin(elapsed * 2.1 + mote.phase) * 0.35;

      ctx.fillStyle = `rgba(255, 244, 205, ${(mote.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Atmospheric edge vignette framing the dome workspace.
    const vig = ctx.createRadialGradient(
      ARCH_CENTER_X,
      360,
      340,
      ARCH_CENTER_X,
      360,
      LOGICAL_WIDTH * 0.68
    );
    vig.addColorStop(0, 'rgba(18, 14, 10, 0)');
    vig.addColorStop(0.76, 'rgba(20, 16, 12, 0.14)');
    vig.addColorStop(1, 'rgba(14, 12, 10, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.restore();
  }

  _drawInnerFrameBorder(ctx) {
    const outerPad = 20;
    const innerPad = 28;

    ctx.save();
    ctx.strokeStyle = '#252d39';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      outerPad,
      outerPad,
      LOGICAL_WIDTH - outerPad * 2,
      LOGICAL_HEIGHT - outerPad * 2
    );

    ctx.strokeStyle = '#c9983f';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(
      innerPad,
      innerPad,
      LOGICAL_WIDTH - innerPad * 2,
      LOGICAL_HEIGHT - innerPad * 2
    );

    const offsets = [
      [46, 46],
      [LOGICAL_WIDTH - 46, 46],
      [46, LOGICAL_HEIGHT - 46],
      [LOGICAL_WIDTH - 46, LOGICAL_HEIGHT - 46],
    ];
    for (const [rx, ry] of offsets) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.strokeStyle = '#c9983f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#c9983f';
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(3.5, 0);
      ctx.lineTo(0, 3.5);
      ctx.lineTo(-3.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

    return { BackgroundRenderer };
  })();

  __mods['src/ui/hudRenderer.js'] = (function () {
const { LOGICAL_WIDTH } = __mods['src/core/viewport.js'];

const HUD_COLORS = Object.freeze({
  panelFill: 'rgba(22, 27, 35, 0.94)',
  panelInset: 'rgba(14, 18, 24, 0.72)',
  goldLeaf: '#c9983f',
  goldBright: '#ecc875',
  divider: 'rgba(201, 152, 63, 0.28)',
  parchment: '#f2e6cf',
  parchmentMuted: 'rgba(242, 230, 207, 0.68)',
  syncGreen: '#6fd18f',
  syncGold: '#e9c163',
  moistureWet: '#8cc79c',
  moistureWarn: '#df9d46',
  moistureCrit: '#d95338',
});

function formatClock(totalSeconds) {
  const clamped = Math.max(0, totalSeconds || 0);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function traceHeaderFrame(ctx, cx, cy, width, height, cut = 10) {
  const x0 = cx - width * 0.5;
  const y0 = cy - height * 0.5;
  const x1 = cx + width * 0.5;
  const y1 = cy + height * 0.5;

  ctx.beginPath();
  ctx.moveTo(x0 + cut, y0);
  ctx.lineTo(x1 - cut, y0);
  ctx.lineTo(x1, y0 + cut);
  ctx.lineTo(x1, y1 - cut);
  ctx.lineTo(x1 - cut, y1);
  ctx.lineTo(x0 + cut, y1);
  ctx.lineTo(x0, y1 - cut);
  ctx.lineTo(x0, y0 + cut);
  ctx.closePath();
}

function drawDivider(ctx, x) {
  ctx.strokeStyle = HUD_COLORS.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, 40);
  ctx.lineTo(x, 84);
  ctx.stroke();
}

function drawDiamond(ctx, cx, cy, radius) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius, cy);
  ctx.closePath();
}

/**
 * Renders the diegetic Renaissance workshop HUD bar at the top of the 1280x720 stage:
 * - Current Level (1-7), Name, and Elapsed Clock
 * - Target vs. Current Scaffold BPM + 4-Beat Visualizer
 * - Sync Progress Bars + Platform Lock Pips
 * - Overall Plaster Moisture Gauge + Peak Dryness Alert
 */
function renderWorkshopHud(
  ctx,
  {
    levelNumber = 1,
    totalLevels = 7,
    levelName = "Apprentice's Arch",
    playTime = 0,
    metronome = null,
    platforms = [],
    plasterSystem = null,
    stageSyncProgress = null,
  }
) {
  ctx.save();

  // Outer engraved slate & gold header housing (y = 32..92, x = 46..1234).
  ctx.fillStyle = HUD_COLORS.panelFill;
  traceHeaderFrame(ctx, LOGICAL_WIDTH * 0.5, 62, 1188, 60, 10);
  ctx.fill();

  ctx.strokeStyle = HUD_COLORS.goldLeaf;
  ctx.lineWidth = 1.4;
  traceHeaderFrame(ctx, LOGICAL_WIDTH * 0.5, 62, 1188, 60, 10);
  ctx.stroke();

  ctx.textBaseline = 'middle';

  // --- Section 1: Level (1-7), Title, Elapsed Time (x = 64..326) ---
  const badgeX = 64;
  const badgeY = 40;
  const badgeW = 68;
  const badgeH = 19;
  ctx.fillStyle = 'rgba(201, 152, 63, 0.2)';
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
  ctx.strokeStyle = HUD_COLORS.goldLeaf;
  ctx.lineWidth = 1;
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

  ctx.textAlign = 'center';
  ctx.fillStyle = HUD_COLORS.goldBright;
  ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`LVL ${levelNumber} / ${totalLevels}`, badgeX + badgeW * 0.5, badgeY + badgeH * 0.5 + 0.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_COLORS.goldBright;
  ctx.font = '600 14px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(String(levelName).toUpperCase(), 140, 49.5, 186);

  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('TIME', 64, 74);

  ctx.fillStyle = HUD_COLORS.parchment;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(formatClock(playTime), 102, 74);

  // Subtle status indicator for active platform count.
  const lockedCount = Array.isArray(platforms)
    ? platforms.filter((p) => p.isLockedInSync).length
    : 0;
  const totalPlats = Array.isArray(platforms) ? platforms.length : 0;
  if (totalPlats > 0) {
    ctx.fillStyle =
      lockedCount === totalPlats ? HUD_COLORS.syncGreen : HUD_COLORS.parchmentMuted;
    ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(`LOCKS ${lockedCount}/${totalPlats}`, 176, 74);
  }

  drawDivider(ctx, 333);

  // --- Section 2: Target vs. Current BPM & Beat Visualizer (x = 344..622) ---
  const targetBpm = metronome ? metronome.getBpm() : 80;
  const activeDrivers = Array.isArray(platforms)
    ? platforms.filter((p) => p.hasFreqDriver)
    : [];
  const avgCurrentBpm =
    activeDrivers.length > 0
      ? Math.round(
          activeDrivers.reduce((sum, p) => sum + p.effectiveBpm, 0) / activeDrivers.length
        )
      : null;

  const allFreqMatched =
    totalPlats > 0 && platforms.every((p) => p.isFreqMatched);

  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('TARGET', 345, 49);

  ctx.fillStyle = HUD_COLORS.goldBright;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${targetBpm} BPM`, 392, 49);

  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('CURRENT', 466, 49);

  ctx.fillStyle = allFreqMatched
    ? HUD_COLORS.syncGreen
    : avgCurrentBpm !== null
      ? HUD_COLORS.parchment
      : HUD_COLORS.moistureWarn;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(avgCurrentBpm !== null ? `${avgCurrentBpm} BPM` : '-- BPM', 522, 49);

  // 4-beat measure visualizer + sweeping beat-phase pulse bar.
  const beatIndex = metronome ? metronome.beatIndex : 0;
  const beatPulse = metronome ? metronome.beatPulse : 0;
  const beatPhase = metronome ? metronome.getBeatPhase() : 0;
  const activeBeatSlot = beatIndex % 4;

  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('BEAT', 345, 74);

  for (let b = 0; b < 4; b += 1) {
    const px = 388 + b * 17;
    const py = 74;
    const isCurrent = b === activeBeatSlot;
    const isDownbeat = b === 0;
    const pipR = isCurrent ? 5.2 + beatPulse * 1.4 : isDownbeat ? 4.4 : 3.8;

    drawDiamond(ctx, px, py, pipR);
    if (isCurrent) {
      ctx.fillStyle = isDownbeat ? '#fff0b3' : HUD_COLORS.goldBright;
    } else {
      ctx.fillStyle = 'rgba(201, 152, 63, 0.22)';
    }
    ctx.fill();
    ctx.strokeStyle = isCurrent ? '#fff7dc' : 'rgba(201, 152, 63, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Beat sweep phase bar right next to the 4 beat diamonds.
  const sweepX = 466;
  const sweepY = 70;
  const sweepW = 144;
  const sweepH = 8;
  ctx.fillStyle = HUD_COLORS.panelInset;
  ctx.fillRect(sweepX, sweepY, sweepW, sweepH);

  const sweepFill = Math.max(0.03, 1 - beatPhase);
  ctx.fillStyle =
    beatPulse > 0.4
      ? '#ffe694'
      : `rgba(201, 152, 63, ${(0.45 + beatPulse * 0.45).toFixed(2)})`;
  ctx.fillRect(sweepX, sweepY, sweepW * sweepFill, sweepH);

  ctx.strokeStyle = 'rgba(201, 152, 63, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sweepX, sweepY, sweepW, sweepH);

  drawDivider(ctx, 630);

  // --- Section 3: Sync Progress Bars & Overall Plaster Moisture Gauge (x = 640..868) ---
  const syncRatio =
    typeof stageSyncProgress === 'number'
      ? Math.min(1, Math.max(0, stageSyncProgress))
      : totalPlats > 0
        ? platforms.reduce((sum, p) => sum + p.syncProgress, 0) / totalPlats
        : 0;
  const syncPct = Math.round(syncRatio * 100);

  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('SYNC', 642, 49);

  const syncBarX = 696;
  const syncBarY = 44;
  const syncBarW = 114;
  const syncBarH = 10;

  ctx.fillStyle = HUD_COLORS.panelInset;
  ctx.fillRect(syncBarX, syncBarY, syncBarW, syncBarH);

  if (syncRatio > 0.005) {
    ctx.fillStyle = lockedCount === totalPlats && totalPlats > 0 ? HUD_COLORS.syncGreen : HUD_COLORS.syncGold;
    ctx.fillRect(syncBarX, syncBarY, syncBarW * syncRatio, syncBarH);
  }
  ctx.strokeStyle = 'rgba(201, 152, 63, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(syncBarX, syncBarY, syncBarW, syncBarH);

  // Individual platform lock pips inside/beside sync readout.
  ctx.textAlign = 'right';
  ctx.fillStyle =
    lockedCount === totalPlats && totalPlats > 0 ? HUD_COLORS.syncGreen : HUD_COLORS.parchment;
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${syncPct}%`, 856, 49);

  // Overall Plaster Moisture Gauge (100% wet lime -> 0% dry stone) + Peak warning.
  const avgSat = plasterSystem ? plasterSystem.getAverageSaturation() : 0;
  const peakSat = plasterSystem ? plasterSystem.getPeakSaturation() : 0;
  const moistureRatio = Math.min(1, Math.max(0, 1 - avgSat));
  const moisturePct = Math.round(moistureRatio * 100);
  const peakPct = Math.round(peakSat * 100);

  ctx.textAlign = 'left';
  ctx.fillStyle = peakSat >= 0.7 ? '#ffae94' : HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('PLASTER', 642, 74);

  const moistBarX = 696;
  const moistBarY = 69;
  const moistBarW = 114;
  const moistBarH = 10;

  ctx.fillStyle = HUD_COLORS.panelInset;
  ctx.fillRect(moistBarX, moistBarY, moistBarW, moistBarH);

  const moistColor =
    peakSat >= 0.75
      ? HUD_COLORS.moistureCrit
      : peakSat >= 0.45 || moistureRatio < 0.6
        ? HUD_COLORS.moistureWarn
        : HUD_COLORS.moistureWet;
  if (moistureRatio > 0.005) {
    ctx.fillStyle = moistColor;
    ctx.fillRect(moistBarX, moistBarY, moistBarW * moistureRatio, moistBarH);

    // Diagonal warning tick pattern when plaster approaches hardening threshold (colorblind cue).
    if (peakSat >= 0.7) {
      ctx.strokeStyle = 'rgba(24, 18, 12, 0.55)';
      ctx.lineWidth = 1.2;
      const fillW = moistBarW * moistureRatio;
      ctx.beginPath();
      for (let tx = 4; tx < fillW - 2; tx += 8) {
        ctx.moveTo(moistBarX + tx, moistBarY + moistBarH);
        ctx.lineTo(moistBarX + tx + 4, moistBarY);
      }
      ctx.stroke();
    }
  }
  ctx.strokeStyle = peakSat >= 0.75 ? '#ffae94' : 'rgba(201, 152, 63, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(moistBarX, moistBarY, moistBarW, moistBarH);

  ctx.textAlign = 'right';
  ctx.fillStyle = peakSat >= 0.75 ? '#ffb396' : HUD_COLORS.parchment;
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    peakSat >= 0.65 ? `!${peakPct}%` : `${moisturePct}%`,
    856,
    74
  );

  drawDivider(ctx, 868);

  ctx.restore();
}

    return { renderWorkshopHud };
  })();

  __mods['src/ui/levelTutorialDemo.js'] = (function () {
const { NODE_CHARGE } = __mods['src/entities/Node.js'];

const DEMO_VIEW_W = 508;
const DEMO_VIEW_H = 266;
const MINI_NODE_RADIUS = 14;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

const LEVEL_DEMO_LIBRARY = Object.freeze({
  1: {
    eyebrow: 'APPRENTICE BRIEFING · FUNDAMENTALS',
    objective: '1 Platform  ·  80 BPM Static  ·  2 Tiles (1+, 1-)',
    hazard: 'Untended lime plaster slowly dries — scrub it wet with any tile.',
    controls: 'Drag tiles or use Tab / 1-2 + WASD / Arrows to slide.',
    rails: [
      { id: 'top', x1: 72, y1: 112, x2: 436, y2: 112, plasterRate: 0.025 },
      { id: 'bot', x1: 72, y1: 186, x2: 436, y2: 186, plasterRate: 0.032 },
    ],
    initialNodes: [
      { id: 'n1', charge: '+', railId: 'top', t: 0.14 },
      { id: 'n2', charge: '-', railId: 'bot', t: 0.8 },
    ],
    targetBpm: 80,
    targetT: 0.34,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Tune BPM & Phase',
        duration: 6.2,
        caption: 'Slide + Sun-Gold to match 80 BPM, then slide - Lapis to align beat phase.',
        instructions: [
          '1. Slide the circular + Sun-Gold tile right to the 80 BPM notch.',
          '2. Slide the octagonal - Lapis tile until the platform locks green (✓).',
          '3. Keep all platforms synchronized until the HUD SYNC gauge reaches 100%.',
        ],
        initialPlaster: { top: 0.06, bot: 0.08 },
        demoBpm: 80,
        timeline: [
          { at: 0.0, node: 'n1', railId: 'top', t: 0.14, hand: 'idle' },
          { at: 1.6, node: 'n1', railId: 'top', t: 0.34, hand: 'drag', note: 'Tune + to 80 BPM' },
          { at: 2.3, node: 'n2', railId: 'bot', t: 0.8, hand: 'move' },
          { at: 4.1, node: 'n2', railId: 'bot', t: 0.44, hand: 'drag', note: 'Align - beat phase!' },
          { at: 6.2, node: 'n2', railId: 'bot', t: 0.44, hand: 'hold', note: 'Synced!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Scrub Drying Lime',
        duration: 5.8,
        caption: 'Drying plaster turns stone-gray at 92%+. Slide across rails to smooth it!',
        instructions: [
          '1. Unworked plaster dries along grooves over time (amber warning at 70%).',
          '2. Sweeping any tile back and forth across a drying rail resets lime to wet (0%).',
          '3. Never let any rail hit 100% stone crust!',
        ],
        initialPlaster: { top: 0.15, bot: 0.72 },
        demoBpm: 80,
        timeline: [
          { at: 0.0, node: 'n2', railId: 'bot', t: 0.75, hand: 'idle', note: 'Lower rail drying!' },
          { at: 1.8, node: 'n2', railId: 'bot', t: 0.18, hand: 'drag', note: 'Sweep across groove' },
          { at: 3.4, node: 'n2', railId: 'bot', t: 0.76, hand: 'drag', note: 'Reset to fresh wet lime!' },
          { at: 4.8, node: 'n2', railId: 'bot', t: 0.45, hand: 'drag', note: 'Lime smooth & safe' },
          { at: 5.8, node: 'n2', railId: 'bot', t: 0.45, hand: 'hold' },
        ],
      },
    ],
  },
  2: {
    eyebrow: 'NAVE BRIEFING · BRIDGE & TEMPO SHIFT',
    objective: '2 Platforms  ·  80 -> 100 BPM Shift  ·  3 Tiles (2+, 1-)',
    hazard: 'Keep both + Sun-Gold tiles off the shared center bridge at the same time!',
    controls: 'Drag tiles around the T-junction corner, or press WASD / Arrows.',
    rails: [
      { id: 'top', x1: 72, y1: 100, x2: 436, y2: 100, plasterRate: 0.026 },
      { id: 'mid', x1: 112, y1: 152, x2: 396, y2: 152, plasterRate: 0.026 },
      { id: 'bot', x1: 72, y1: 204, x2: 436, y2: 204, plasterRate: 0.026 },
      { id: 'bridge', x1: 254, y1: 100, x2: 254, y2: 204, plasterRate: 0.03 },
    ],
    initialNodes: [
      { id: 'p1', charge: '+', railId: 'top', t: 0.22 },
      { id: 'm1', charge: '-', railId: 'mid', t: 0.25 },
      { id: 'p2', charge: '+', railId: 'bot', t: 0.78 },
    ],
    targetBpm: 80,
    targetT: 0.34,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Route Center Bridge',
        duration: 6.8,
        caption: 'One - Lapis tile phase-locks both platforms via the central bridge.',
        instructions: [
          '1. Tune both + tiles on Top & Bottom tracks without entering Center Bridge.',
          '2. Route the - Lapis tile up the Center Bridge onto Top Rail to phase-lock North.',
          '3. North remembers its phase bias—ride - down to Bottom Rail to lock South!',
        ],
        initialPlaster: { top: 0.05, mid: 0.1, bot: 0.05, bridge: 0.32 },
        demoBpm: 80,
        timeline: [
          { at: 0.0, node: 'm1', railId: 'mid', t: 0.25, hand: 'idle' },
          { at: 1.3, node: 'm1', railId: 'mid', t: 0.5, hand: 'drag', note: 'Enter bridge' },
          { at: 2.3, node: 'm1', railId: 'bridge', t: 0.0, hand: 'drag' },
          { at: 3.3, node: 'm1', railId: 'top', t: 0.66, hand: 'drag', note: 'Pass + & lock North!' },
          { at: 4.5, node: 'm1', railId: 'top', t: 0.5, hand: 'drag' },
          { at: 5.5, node: 'm1', railId: 'bridge', t: 1.0, hand: 'drag' },
          { at: 6.8, node: 'm1', railId: 'bot', t: 0.32, hand: 'drag', note: 'Lock South Nave!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Mid-Stage 100 BPM',
        duration: 5.6,
        caption: 'At 10s the pendulum accelerates to 100 BPM — slide both + tiles right!',
        instructions: [
          '1. Watch the Metronome telegraph arc light up 3s before 100 BPM kicks in.',
          '2. Re-tune both + tiles slightly further right along their horizontal tracks.',
          '3. Opposite + and - tiles pass cleanly, but + and + never touch!',
        ],
        initialPlaster: { top: 0.1, mid: 0.2, bot: 0.1, bridge: 0.12 },
        demoBpm: 100,
        telegraph: 'SHIFT -> 100 BPM',
        timeline: [
          { at: 0.0, node: 'p1', railId: 'top', t: 0.34, hand: 'idle', note: '100 BPM Surge!' },
          { at: 2.1, node: 'p1', railId: 'top', t: 0.56, hand: 'drag', note: 'Slide upper + to 100 BPM' },
          { at: 2.7, node: 'p2', railId: 'bot', t: 0.72, hand: 'move' },
          { at: 4.5, node: 'p2', railId: 'bot', t: 0.56, hand: 'drag', note: 'Match lower + to 100 BPM' },
          { at: 5.6, node: 'p2', railId: 'bot', t: 0.56, hand: 'hold', note: 'Dual 100 BPM lock!' },
        ],
      },
    ],
  },
  3: {
    eyebrow: 'VAULT BRIEFING · SPLIT-LANE ROUTING',
    objective: '2 Wings Simultaneously  ·  104 BPM  ·  4 Tiles (2+, 2-)',
    hazard: 'Identical charges (-) spark and shatter if both enter the center span!',
    controls: 'Slide left wing & right wing tiles into frequency & phase balance.',
    rails: [
      { id: 'lu', x1: 62, y1: 104, x2: 206, y2: 104, plasterRate: 0.025 },
      { id: 'll', x1: 62, y1: 202, x2: 206, y2: 202, plasterRate: 0.025 },
      { id: 'lb', x1: 134, y1: 104, x2: 134, y2: 202, plasterRate: 0.028 },
      { id: 'cs', x1: 134, y1: 153, x2: 374, y2: 153, plasterRate: 0.032 },
      { id: 'ru', x1: 302, y1: 104, x2: 446, y2: 104, plasterRate: 0.025 },
      { id: 'rl', x1: 302, y1: 202, x2: 446, y2: 202, plasterRate: 0.025 },
      { id: 'rb', x1: 374, y1: 104, x2: 374, y2: 202, plasterRate: 0.028 },
    ],
    initialNodes: [
      { id: 'pl', charge: '+', railId: 'll', t: 0.2 },
      { id: 'nl', charge: '-', railId: 'lu', t: 0.8 },
      { id: 'pr', charge: '+', railId: 'rl', t: 0.8 },
      { id: 'nr', charge: '-', railId: 'ru', t: 0.2 },
    ],
    targetBpm: 104,
    targetT: 0.6,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Never Share Center Span',
        duration: 6.4,
        caption: 'Two same-charge - tiles must NEVER occupy the center bridge together!',
        instructions: [
          '1. Both + and - swap tracks inside each wing (+ goes top, - goes bottom).',
          '2. Buffer one tile safely on its side bridge or end before moving the other.',
          '3. Blue jagged sparks warn you before a same-charge short-circuit happens!',
        ],
        initialPlaster: { lu: 0.08, ll: 0.08, lb: 0.14, cs: 0.45, ru: 0.08, rl: 0.08, rb: 0.14 },
        demoBpm: 104,
        timeline: [
          { at: 0.0, node: 'nl', railId: 'lu', t: 0.8, hand: 'idle' },
          { at: 1.4, node: 'nl', railId: 'lb', t: 0.0, hand: 'drag', note: 'Drop - through wing bridge' },
          { at: 2.4, node: 'nl', railId: 'lb', t: 0.5, hand: 'drag' },
          { at: 3.4, node: 'nl', railId: 'cs', t: 0.26, hand: 'drag', warnPair: ['nl', 'nr'], note: 'Scrub center, keep nr off cs!' },
          { at: 4.5, node: 'nl', railId: 'lb', t: 1.0, hand: 'drag' },
          { at: 6.4, node: 'nl', railId: 'll', t: 0.6, hand: 'drag', note: '- safely parked on Lower!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Lock Both Wings at 104',
        duration: 5.8,
        caption: 'Set both upper + tiles to 104 BPM and align lower - tiles together.',
        instructions: [
          '1. Slide Left + and Right + to 104 BPM along their upper rails.',
          '2. Adjust Left - and Right - along their lower rails to sync both wings.',
          '3. Keep an eye on the Center Span plaster rate (1.15x faster drying).',
        ],
        initialPlaster: { lu: 0.08, ll: 0.08, lb: 0.1, cs: 0.12, ru: 0.08, rl: 0.08, rb: 0.1 },
        demoBpm: 104,
        timeline: [
          { at: 0.0, node: 'pl', railId: 'll', t: 0.35, hand: 'idle' },
          { at: 1.6, node: 'pl', railId: 'lb', t: 0.0, hand: 'drag' },
          { at: 2.6, node: 'pl', railId: 'lu', t: 0.6, hand: 'drag', note: 'Left + locked at 104 BPM' },
          { at: 3.2, node: 'pr', railId: 'rb', t: 0.0, hand: 'move' },
          { at: 4.6, node: 'pr', railId: 'ru', t: 0.6, hand: 'drag', note: 'Right + locked at 104 BPM' },
          { at: 5.8, node: 'pr', railId: 'ru', t: 0.6, hand: 'hold', note: 'Both Vaults Synced!' },
        ],
      },
    ],
  },
  4: {
    eyebrow: 'TEMPO BRIEFING · TELEGRAPHED SHIFTS',
    objective: '2 Galleries  ·  75 -> 110 -> 90 -> 120 BPM  ·  4 Tiles (2+, 2-)',
    hazard: 'Outer vertical ribs dry 65% faster — watch the amber HUD gauge!',
    controls: 'React to the 3-second amber dial warning before tempo shifts.',
    rails: [
      { id: 'top', x1: 92, y1: 100, x2: 416, y2: 100, plasterRate: 0.02 },
      { id: 'bot', x1: 92, y1: 204, x2: 416, y2: 204, plasterRate: 0.02 },
      { id: 'left', x1: 92, y1: 100, x2: 92, y2: 204, plasterRate: 0.048 },
      { id: 'mid', x1: 254, y1: 100, x2: 254, y2: 204, plasterRate: 0.025 },
      { id: 'right', x1: 416, y1: 100, x2: 416, y2: 204, plasterRate: 0.048 },
    ],
    initialNodes: [
      { id: 'pu', charge: '+', railId: 'top', t: 0.25 },
      { id: 'nl', charge: '-', railId: 'left', t: 0.5 },
      { id: 'pl', charge: '+', railId: 'bot', t: 0.72 },
      { id: 'nr', charge: '-', railId: 'right', t: 0.5 },
    ],
    targetBpm: 110,
    targetT: 0.67,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Anticipate 3s Telegraph',
        duration: 6.2,
        caption: 'Watch the amber pendulum ring telegraph BPM shifts 3s ahead!',
        instructions: [
          '1. Every 10s the tempo cycles between 75, 110, 90, and 120 BPM.',
          '2. Use the 3-second amber telegraph prompt to position both + tiles early.',
          '3. Lock Upper & Lower galleries for 4.0s within any tempo window to win!',
        ],
        initialPlaster: { top: 0.1, bot: 0.1, left: 0.2, mid: 0.12, right: 0.2 },
        demoBpm: 110,
        telegraph: 'NEXT 110 BPM (2s)',
        timeline: [
          { at: 0.0, node: 'pu', railId: 'top', t: 0.28, hand: 'idle', note: 'Shifting 75 -> 110 BPM' },
          { at: 2.2, node: 'pu', railId: 'top', t: 0.67, hand: 'drag', note: 'Slide Upper + to 110 BPM' },
          { at: 2.9, node: 'pl', railId: 'bot', t: 0.28, hand: 'move' },
          { at: 5.0, node: 'pl', railId: 'bot', t: 0.67, hand: 'drag', note: 'Slide Lower + to 110 BPM' },
          { at: 6.2, node: 'pl', railId: 'bot', t: 0.67, hand: 'hold', note: '110 BPM Locked!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Scrub Outer Ribs',
        duration: 5.8,
        caption: 'Outer vertical ribs cure 1.65x faster — slide - tiles up & down!',
        instructions: [
          '1. Outer Left & Outer Right vertical columns dry much faster than flat rails.',
          '2. Slide - Lapis tiles all the way top-to-bottom along each outer rib.',
          '3. Avoid bringing both - tiles onto the horizontal tracks simultaneously!',
        ],
        initialPlaster: { top: 0.1, bot: 0.1, left: 0.78, mid: 0.12, right: 0.72 },
        demoBpm: 110,
        timeline: [
          { at: 0.0, node: 'nl', railId: 'left', t: 0.5, hand: 'idle', note: 'Outer ribs 78% dry!' },
          { at: 1.5, node: 'nl', railId: 'left', t: 0.08, hand: 'drag' },
          { at: 2.8, node: 'nl', railId: 'left', t: 0.92, hand: 'drag', note: 'Left rib smoothed wet!' },
          { at: 3.4, node: 'nr', railId: 'right', t: 0.5, hand: 'move' },
          { at: 4.8, node: 'nr', railId: 'right', t: 0.1, hand: 'drag' },
          { at: 5.8, node: 'nr', railId: 'right', t: 0.85, hand: 'drag', note: 'Both outer ribs saved!' },
        ],
      },
    ],
  },
  5: {
    eyebrow: 'LATTICE BRIEFING · BUFFER BAYS',
    objective: '2 Transepts  ·  112 BPM  ·  5 Tiles (3+, 2-)',
    hazard: 'Sequencing trap: climbing Left Column too early hits the mid-bar + tile!',
    controls: 'Park a blocking + tile inside Center Buffer Bay before moving others.',
    rails: [
      { id: 'upper', x1: 72, y1: 86, x2: 436, y2: 86, plasterRate: 0.025 },
      { id: 'mid', x1: 162, y1: 148, x2: 346, y2: 148, plasterRate: 0.025 },
      { id: 'lower', x1: 72, y1: 210, x2: 436, y2: 210, plasterRate: 0.025 },
      { id: 'colL', x1: 162, y1: 86, x2: 162, y2: 210, plasterRate: 0.026 },
      { id: 'colR', x1: 346, y1: 86, x2: 346, y2: 210, plasterRate: 0.026 },
      { id: 'bayC', x1: 254, y1: 112, x2: 254, y2: 184, plasterRate: 0.024 },
      { id: 'bayW', x1: 110, y1: 210, x2: 110, y2: 244, plasterRate: 0.022 },
      { id: 'bayE', x1: 398, y1: 210, x2: 398, y2: 244, plasterRate: 0.022 },
    ],
    initialNodes: [
      { id: 'p1', charge: '+', railId: 'bayW', t: 0.72 },
      { id: 'p2', charge: '+', railId: 'mid', t: 0.2 },
      { id: 'p3', charge: '+', railId: 'bayE', t: 0.72 },
      { id: 'n1', charge: '-', railId: 'upper', t: 0.28 },
      { id: 'n2', charge: '-', railId: 'lower', t: 0.65 },
    ],
    targetBpm: 112,
    targetT: 0.69,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Clear Mid-Bar First',
        duration: 6.6,
        caption: 'Route Mid-Bar + (#2) up onto Upper Rail BEFORE releasing West Bay + (#1)!',
        instructions: [
          '1. Slide tile #2 (+) left onto Left Column and up onto Upper Rail (112 BPM).',
          '2. Now Left Column & Mid-Bar are free—bring #1 (+) up and park it in Center Bay!',
          '3. Bring #3 (+) out of East Bay onto Lower Rail (112 BPM).',
        ],
        initialPlaster: { upper: 0.06, mid: 0.08, lower: 0.06, colL: 0.1, colR: 0.1, bayC: 0.1, bayW: 0.08, bayE: 0.08 },
        demoBpm: 112,
        timeline: [
          { at: 0.0, node: 'p2', railId: 'mid', t: 0.2, hand: 'idle' },
          { at: 1.2, node: 'p2', railId: 'colL', t: 0.5, hand: 'drag', note: 'Clear + (#2) first!' },
          { at: 2.2, node: 'p2', railId: 'upper', t: 0.0, hand: 'drag' },
          { at: 3.1, node: 'p2', railId: 'upper', t: 0.69, hand: 'drag', note: 'Set Upper + to 112 BPM' },
          { at: 3.8, node: 'p1', railId: 'bayW', t: 0.0, hand: 'move' },
          { at: 5.0, node: 'p1', railId: 'colL', t: 0.5, hand: 'drag' },
          { at: 6.6, node: 'p1', railId: 'bayC', t: 0.15, hand: 'drag', note: 'Park #1 safely in Center Bay!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Align Transept Phase',
        duration: 5.4,
        caption: 'With 3 + tiles isolated, align - (#4) & - (#5) to lock both transepts!',
        instructions: [
          '1. Tile #4 (-) slides along Upper Rail without touching tile #2 (+).',
          '2. Tile #5 (-) slides along Lower Rail without touching tile #3 (+).',
          '3. Hold synchronized 112 BPM cadence for 4.0s across the lattice.',
        ],
        initialPlaster: { upper: 0.08, mid: 0.1, lower: 0.08, colL: 0.12, colR: 0.12, bayC: 0.1, bayW: 0.08, bayE: 0.08 },
        demoBpm: 112,
        timeline: [
          { at: 0.0, node: 'n1', railId: 'upper', t: 0.28, hand: 'idle' },
          { at: 2.0, node: 'n1', railId: 'upper', t: 0.48, hand: 'drag', note: 'Align Upper - to beat' },
          { at: 2.7, node: 'n2', railId: 'lower', t: 0.65, hand: 'move' },
          { at: 4.5, node: 'n2', railId: 'lower', t: 0.42, hand: 'drag', note: 'Align Lower - to beat' },
          { at: 5.4, node: 'n2', railId: 'lower', t: 0.42, hand: 'hold', note: 'H-Lattice Synced!' },
        ],
      },
    ],
  },
  6: {
    eyebrow: 'RAPID BRIEFING · BLOCKERS & SURGES',
    objective: '3 Platforms  ·  90 <-> 130 BPM  ·  5 Tiles (3+, 2-) + Stone Blockers',
    hazard: 'Fast-curing lime plaster & chiseled stone dead-ends block rail tips.',
    controls: 'Tune around blocked tips; transfer a - tile onto Mid-Bar for South Choir.',
    rails: [
      { id: 'west', x1: 68, y1: 94, x2: 232, y2: 94, plasterRate: 0.044, obstacles: [{ minT: 0, maxT: 0.16 }] },
      { id: 'east', x1: 276, y1: 94, x2: 440, y2: 94, plasterRate: 0.044, obstacles: [{ minT: 0.84, maxT: 1 }] },
      { id: 'mid', x1: 162, y1: 152, x2: 346, y2: 152, plasterRate: 0.044 },
      { id: 'south', x1: 86, y1: 210, x2: 422, y2: 210, plasterRate: 0.04 },
      { id: 'bw', x1: 162, y1: 94, x2: 162, y2: 210, plasterRate: 0.042 },
      { id: 'be', x1: 346, y1: 94, x2: 346, y2: 210, plasterRate: 0.042 },
      { id: 'spur', x1: 254, y1: 152, x2: 254, y2: 196, plasterRate: 0.02, obstacles: [{ minT: 0.68, maxT: 1 }] },
    ],
    initialNodes: [
      { id: 'pw', charge: '+', railId: 'west', t: 0.36 },
      { id: 'pe', charge: '+', railId: 'east', t: 0.64 },
      { id: 'ps', charge: '+', railId: 'south', t: 0.5 },
      { id: 'nw', charge: '-', railId: 'bw', t: 0.5 },
      { id: 'ne', charge: '-', railId: 'be', t: 0.5 },
    ],
    targetBpm: 130,
    targetT: 0.73,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Stone Ends & 130 BPM',
        duration: 6.0,
        caption: 'Sealed gray stone segments block outer ends — stay in the open track!',
        instructions: [
          '1. Chiseled stone blocks halt tiles cleanly outside locked tips (0–16% / 84–100%).',
          '2. Both 90 BPM and 130 BPM targets sit comfortably inside open brass grooves.',
          '3. Plaster cures rapidly here — keep West, East, and South tracks fresh!',
        ],
        initialPlaster: { west: 0.25, east: 0.25, mid: 0.15, south: 0.2, bw: 0.12, be: 0.12, spur: 0.08 },
        demoBpm: 130,
        telegraph: 'RAPID SURGE -> 130 BPM',
        timeline: [
          { at: 0.0, node: 'pw', railId: 'west', t: 0.36, hand: 'idle' },
          { at: 1.5, node: 'pw', railId: 'west', t: 0.2, hand: 'drag', note: 'Halts cleanly at stone!' },
          { at: 3.3, node: 'pw', railId: 'west', t: 0.73, hand: 'drag', note: '130 BPM clear & wet!' },
          { at: 4.0, node: 'pe', railId: 'east', t: 0.64, hand: 'move' },
          { at: 5.5, node: 'pe', railId: 'east', t: 0.73, hand: 'drag', note: 'East Nave at 130 BPM' },
          { at: 6.0, node: 'pe', railId: 'east', t: 0.73, hand: 'hold' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Lock All 3 Vaults',
        duration: 6.2,
        caption: 'Lock West & East bridges with - tiles, then transfer one - onto Mid-Bar!',
        instructions: [
          '1. Adjust - #4 on West Bridge and - #5 on East Bridge to align West & East Nave.',
          '2. Locked platforms freeze their phase bias! Slide - #4 onto Mid-Bar cleanly.',
          '3. Align South Choir via Mid-Bar while all three + tiles stay locked at BPM.',
        ],
        initialPlaster: { west: 0.12, east: 0.12, mid: 0.55, south: 0.12, bw: 0.1, be: 0.1, spur: 0.08 },
        demoBpm: 130,
        timeline: [
          { at: 0.0, node: 'nw', railId: 'bw', t: 0.5, hand: 'idle' },
          { at: 1.6, node: 'nw', railId: 'bw', t: 0.3, hand: 'drag', note: 'Lock West Nave first!' },
          { at: 2.8, node: 'nw', railId: 'bw', t: 0.5, hand: 'drag' },
          { at: 4.5, node: 'nw', railId: 'mid', t: 0.38, hand: 'drag', note: 'Transfer onto Mid-Bar' },
          { at: 6.2, node: 'nw', railId: 'mid', t: 0.62, hand: 'drag', note: 'Sync South Choir too!' },
        ],
      },
    ],
  },
  7: {
    eyebrow: 'GRAND FINALE BRIEFING · THE CUPOLA',
    objective: '4 Vaults  ·  92->126->82->136 BPM  ·  6 Tiles (3+, 3-)',
    hazard: 'Central meridian stone blocks straight middle drops; outer piers dry rapidly!',
    controls: 'Crown + drives BOTH upper vaults; inner piers lock the 4th South-East vault.',
    rails: [
      { id: 'crown', x1: 158, y1: 82, x2: 350, y2: 82, plasterRate: 0.04 },
      { id: 'upSpan', x1: 94, y1: 128, x2: 414, y2: 128, plasterRate: 0.04 },
      { id: 'loSpan', x1: 94, y1: 174, x2: 414, y2: 174, plasterRate: 0.04 },
      { id: 'base', x1: 158, y1: 220, x2: 350, y2: 220, plasterRate: 0.036 },
      { id: 'colW', x1: 94, y1: 128, x2: 94, y2: 174, plasterRate: 0.042 },
      { id: 'pierW', x1: 158, y1: 82, x2: 158, y2: 220, plasterRate: 0.046 },
      { id: 'meridian', x1: 254, y1: 82, x2: 254, y2: 220, plasterRate: 0.02, obstacles: [{ minT: 0.42, maxT: 0.58 }] },
      { id: 'pierE', x1: 350, y1: 82, x2: 350, y2: 220, plasterRate: 0.046 },
      { id: 'colE', x1: 414, y1: 128, x2: 414, y2: 174, plasterRate: 0.042 },
    ],
    initialNodes: [
      { id: 'pc', charge: '+', railId: 'crown', t: 0.22 },
      { id: 'pu', charge: '+', railId: 'upSpan', t: 0.65 },
      { id: 'pl', charge: '+', railId: 'loSpan', t: 0.35 },
      { id: 'nw', charge: '-', railId: 'colW', t: 0.5 },
      { id: 'ne', charge: '-', railId: 'colE', t: 0.5 },
      { id: 'nb', charge: '-', railId: 'base', t: 0.22 },
    ],
    targetBpm: 126,
    targetT: 0.65,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Crown & 4th Vault Transfer',
        duration: 6.8,
        caption: 'Lock NW, NE & SW first—then route East - onto East Pier to lock the 4th vault!',
        instructions: [
          '1. Upper Crown + controls BOTH West & East Cupolas; Upper & Lower Spans drive Naves.',
          '2. Lock NW (Left Column), NE (Right Column), and SW (Base Chord) with - tiles.',
          '3. Slide East - across Upper Span onto East Pier (avoid Base t=1.0!) to sync SE!',
        ],
        initialPlaster: { crown: 0.1, upSpan: 0.1, loSpan: 0.1, base: 0.1, colW: 0.1, pierW: 0.2, meridian: 0.1, pierE: 0.48, colE: 0.1 },
        demoBpm: 126,
        telegraph: 'CUPOLA SURGE -> 126 BPM',
        timeline: [
          { at: 0.0, node: 'ne', railId: 'colE', t: 0.5, hand: 'idle' },
          { at: 1.4, node: 'ne', railId: 'colE', t: 0.25, hand: 'drag', note: '1. Lock East Cupola' },
          { at: 2.5, node: 'ne', railId: 'colE', t: 0.0, hand: 'drag' },
          { at: 3.7, node: 'ne', railId: 'upSpan', t: 0.8, hand: 'drag', note: '2. Cross to East Pier' },
          { at: 5.2, node: 'ne', railId: 'pierE', t: 0.16, hand: 'drag', note: 'Scrub East Pier wet!' },
          { at: 6.8, node: 'ne', railId: 'pierE', t: 0.72, hand: 'drag', note: '3. Lock 4th Vault (SE)!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Keystone & Shifting Concerto',
        duration: 6.0,
        caption: 'Steer around the central keystone blocker and track multi-stage tempo shifts!',
        instructions: [
          '1. The central meridian stone blocker seals the center cross—route via inner piers.',
          '2. Keep + tiles off piers & Base Chord clear of Pier bottoms to avoid short-circuits.',
          '3. Hold all 4 dome vaults locked together for 4.0s to master the Grand Cupola!',
        ],
        initialPlaster: { crown: 0.15, upSpan: 0.15, loSpan: 0.15, base: 0.15, colW: 0.15, pierW: 0.25, meridian: 0.15, pierE: 0.15, colE: 0.15 },
        demoBpm: 126,
        timeline: [
          { at: 0.0, node: 'pc', railId: 'crown', t: 0.22, hand: 'idle', note: 'Track 92 -> 126 -> 82 -> 136' },
          { at: 2.2, node: 'pc', railId: 'crown', t: 0.65, hand: 'drag', note: 'Match Crown + to 126 BPM' },
          { at: 3.0, node: 'pu', railId: 'upSpan', t: 0.42, hand: 'move' },
          { at: 4.5, node: 'pu', railId: 'upSpan', t: 0.65, hand: 'drag', note: 'Sync Upper + to 126 BPM' },
          { at: 6.0, node: 'pu', railId: 'upSpan', t: 0.65, hand: 'hold', note: 'Grand Cupola Ready!' },
        ],
      },
    ],
  },
});

/**
 * Self-contained interactive motion tutorial simulator & Canvas renderer tailored
 * dynamically per level (Levels 1-7), supporting both choreographed looping video demos
 * and live click-and-drag user sandbox interaction.
 */
class LevelTutorialDemo {
  constructor() {
    this.levelNumber = 1;
    this.spec = LEVEL_DEMO_LIBRARY[1];
    this.chapterIndex = 0;
    this.mode = 'auto'; // 'auto' | 'interactive'
    this.paused = false;
    this.chapterElapsed = 0;
    this.totalElapsed = 0;

    this.stageRect = { x: 148, y: 170, w: DEMO_VIEW_W, h: DEMO_VIEW_H };
    this.nodes = [];
    this.plaster = new Map();
    this.dragNode = null;
    this.hoveredNode = null;
    this.cautionWarn = null;
    this.cautionTimer = 0;

    this.handX = 160;
    this.handY = 120;
    this.handState = 'idle';
    this.activeNote = '';
    this.syncRatio = 0;

    this.configure(1);
  }

  /**
   * Configures the interactive motion demo for the given 1-based level number.
   * @param {number} levelNumber
   */
  configure(levelNumber = 1) {
    const safeNum = clamp(Math.round(Number(levelNumber) || 1), 1, 7);
    this.levelNumber = safeNum;
    this.spec = LEVEL_DEMO_LIBRARY[safeNum] || LEVEL_DEMO_LIBRARY[1];
    this.chapterIndex = 0;
    this.mode = 'auto';
    this.paused = false;
    this.totalElapsed = 0;
    this._resetChapterState();
  }

  getBriefingCopy() {
    const chapter = this.getActiveChapter();
    return {
      eyebrow: this.spec.eyebrow,
      objective: this.spec.objective,
      hazard: this.spec.hazard,
      controls: this.spec.controls,
      chapterTabLabels: this.spec.chapters.map((c) => c.tabLabel),
      activeCaption: chapter ? chapter.caption : '',
      instructions: chapter ? chapter.instructions : [],
      activeStepIndex: this.chapterIndex,
    };
  }

  getActiveChapter() {
    return this.spec.chapters[this.chapterIndex] || this.spec.chapters[0];
  }

  selectChapter(index) {
    const clamped = clamp(index, 0, this.spec.chapters.length - 1);
    this.chapterIndex = clamped;
    this.mode = 'auto';
    this.paused = false;
    this._resetChapterState();
  }

  togglePlayPause() {
    this.paused = !this.paused;
    return this.paused;
  }

  toggleInteractiveMode() {
    this.mode = this.mode === 'auto' ? 'interactive' : 'auto';
    this.paused = false;
    if (this.mode === 'auto') {
      this._resetChapterState();
    } else {
      this.activeNote = 'Sandbox Active: Drag any + or - tile along the rails!';
    }
    return this.mode;
  }

  _resetChapterState() {
    const chapter = this.getActiveChapter();
    this.chapterElapsed = 0;
    this.dragNode = null;
    this.cautionWarn = null;
    this.cautionTimer = 0;
    this.syncRatio = 0;

    this.nodes = this.spec.initialNodes.map((n) => {
      const rail = this._getRail(n.railId);
      const pt = this._railPoint(rail, n.t);
      return { ...n, x: pt.x, y: pt.y };
    });

    this.plaster.clear();
    const initPlaster = chapter?.initialPlaster || {};
    for (const r of this.spec.rails) {
      this.plaster.set(r.id, initPlaster[r.id] ?? 0.08);
    }

    if (chapter && chapter.timeline && chapter.timeline.length > 0) {
      const k0 = chapter.timeline[0];
      const rail = this._getRail(k0.railId);
      const pt = this._railPoint(rail, k0.t);
      this.handX = pt.x;
      this.handY = pt.y;
      this.handState = k0.hand || 'idle';
      this.activeNote = k0.note || '';
      const targetNode = this.nodes.find((n) => n.id === k0.node);
      if (targetNode) {
        targetNode.railId = k0.railId;
        targetNode.t = k0.t;
        targetNode.x = pt.x;
        targetNode.y = pt.y;
      }
    }
  }

  _getRail(id) {
    return this.spec.rails.find((r) => r.id === id) || this.spec.rails[0];
  }

  _railLength(rail) {
    return Math.hypot(rail.x2 - rail.x1, rail.y2 - rail.y1);
  }

  _railPoint(rail, t) {
    const c = clamp(t, 0, 1);
    return {
      x: rail.x1 + (rail.x2 - rail.x1) * c,
      y: rail.y1 + (rail.y2 - rail.y1) * c,
    };
  }

  _projectToRail(rail, lx, ly) {
    const dx = rail.x2 - rail.x1;
    const dy = rail.y2 - rail.y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0) return { x: rail.x1, y: rail.y1, t: 0, distance: Infinity };
    let t = clamp(((lx - rail.x1) * dx + (ly - rail.y1) * dy) / lenSq, 0, 1);

    // Clamp cleanly outside pre-hardened obstacle blocks inside mini demo rails.
    if (Array.isArray(rail.obstacles)) {
      const len = Math.sqrt(lenSq);
      const padT = len > 0 ? Math.min(0.05, 10 / len) : 0;
      for (const obs of rail.obstacles) {
        if (t >= obs.minT - padT && t <= obs.maxT + padT) {
          const mid = (obs.minT + obs.maxT) * 0.5;
          t = t < mid ? Math.max(0, obs.minT - padT) : Math.min(1, obs.maxT + padT);
        }
      }
    }
    const x = rail.x1 + dx * t;
    const y = rail.y1 + dy * t;
    return { x, y, t, distance: Math.hypot(lx - x, ly - y) };
  }

  _applyMotionSample(node, prevRailId, prevT, nextRailId, nextT) {
    const rail = this._getRail(nextRailId);
    const pt = this._railPoint(rail, nextT);
    const dist = Math.hypot(pt.x - node.x, pt.y - node.y);
    node.railId = nextRailId;
    node.t = nextT;
    node.x = pt.x;
    node.y = pt.y;

    if (dist > 0.2) {
      const len = Math.max(1, this._railLength(rail));
      const wipe = (dist / len) * 2.3;
      const curSat = this.plaster.get(nextRailId) || 0;
      this.plaster.set(nextRailId, Math.max(0, curSat - wipe));
    }
    if (prevRailId !== nextRailId) {
      const prevRail = this._getRail(prevRailId);
      const prevLen = Math.max(1, this._railLength(prevRail));
      const curSat = this.plaster.get(prevRailId) || 0;
      this.plaster.set(prevRailId, Math.max(0, curSat - 0.18 * (40 / prevLen)));
    }
  }

  update(dt) {
    if (dt <= 0) return;
    this.totalElapsed += dt;

    if (this.cautionTimer > 0) {
      this.cautionTimer = Math.max(0, this.cautionTimer - dt);
      if (this.cautionTimer === 0) {
        this.cautionWarn = null;
      }
    }

    // Gently cycle drying plaster in active view (reset safely in interactive mode at 90% so demo never locks up).
    if (!this.paused) {
      for (const r of this.spec.rails) {
        const cur = this.plaster.get(r.id) || 0;
        const rate = (r.plasterRate || 0.025) * (this.mode === 'interactive' ? 0.55 : 0.75);
        this.plaster.set(r.id, Math.min(0.88, cur + rate * dt));
      }
    }

    if (this.mode === 'auto' && !this.paused) {
      const chapter = this.getActiveChapter();
      const dur = chapter.duration || 6;
      this.chapterElapsed += dt;
      if (this.chapterElapsed >= dur) {
        // Auto-advance between Chapter 1 and Chapter 2 smoothly like a looping instructional video!
        this.chapterIndex = (this.chapterIndex + 1) % this.spec.chapters.length;
        this._resetChapterState();
      } else {
        this._evaluateAutoTimeline(this.getActiveChapter(), this.chapterElapsed);
      }
    }

    // Compute simulated sync meter from how closely '+' tiles sit near targetT.
    const posNodes = this.nodes.filter((n) => n.charge === NODE_CHARGE.POSITIVE);
    if (posNodes.length > 0) {
      const avgErr =
        posNodes.reduce((sum, n) => sum + Math.abs(n.t - this.spec.targetT), 0) / posNodes.length;
      const targetSync = clamp(1 - avgErr / 0.28, 0, 1);
      this.syncRatio += (targetSync - this.syncRatio) * clamp(dt * 8, 0, 1);
    }
  }

  _evaluateAutoTimeline(chapter, tSec) {
    const keys = chapter.timeline;
    if (!keys || keys.length === 0) return;

    let segIdx = 0;
    for (let i = 0; i < keys.length - 1; i += 1) {
      if (tSec >= keys[i].at) {
        segIdx = i;
      }
    }

    // Fast-forward prior completed discrete keyframes cleanly when looping or jumping segments.
    for (let i = 0; i <= segIdx; i += 1) {
      const kf = keys[i];
      if (i < segIdx && kf.node) {
        const node = this.nodes.find((n) => n.id === kf.node);
        if (node && (node.railId !== kf.railId || Math.abs(node.t - kf.t) > 0.002)) {
          this._applyMotionSample(node, node.railId, node.t, kf.railId, kf.t);
        }
      }
    }

    const kA = keys[segIdx];
    const kB = keys[Math.min(keys.length - 1, segIdx + 1)];
    const span = Math.max(0.001, kB.at - kA.at);
    const localT = clamp((tSec - kA.at) / span, 0, 1);
    const smooth = easeInOut(localT);

    const pA = this._railPoint(this._getRail(kA.railId), kA.t);
    const pB = this._railPoint(this._getRail(kB.railId), kB.t);
    this.handX = lerp(pA.x, pB.x, smooth);
    this.handY = lerp(pA.y, pB.y, smooth);
    this.handState = kB.hand || kA.hand || 'idle';
    this.activeNote = kB.note || kA.note || '';

    if (kB.node && this.handState === 'drag') {
      const targetNode = this.nodes.find((n) => n.id === kB.node);
      if (targetNode) {
        if (kA.railId === kB.railId && kA.node === kB.node) {
          const interpT = lerp(kA.t, kB.t, smooth);
          this._applyMotionSample(targetNode, targetNode.railId, targetNode.t, kB.railId, interpT);
        } else {
          // Cross-junction snap smoothly along L-corner toward kB.
          const rB = this._getRail(kB.railId);
          const proj = this._projectToRail(rB, this.handX, this.handY);
          this._applyMotionSample(targetNode, targetNode.railId, targetNode.t, kB.railId, proj.t);
        }
      }
    }

    // Highlight caution spark arc when storyboard demonstrates a hazard warning.
    if (kB.warnPair && this.handState === 'drag') {
      const [idA, idB] = kB.warnPair;
      const nA = this.nodes.find((n) => n.id === idA);
      const nB = this.nodes.find((n) => n.id === idB);
      if (nA && nB) {
        this.cautionWarn = { nA, nB, text: 'Caution: Avoid Same-Charge Bridge Contact!' };
        this.cautionTimer = 0.25;
      }
    }
  }

  /**
   * Handles pointerdown inside the interactive tutorial viewport.
   * Grabbing any tile switches seamlessly into live practice sandbox mode.
   */
  handlePointerDown(logicalX, logicalY) {
    const r = this.stageRect;
    if (logicalX < r.x || logicalX > r.x + r.w || logicalY < r.y || logicalY > r.y + r.h) {
      return false;
    }

    const lx = logicalX - r.x;
    const ly = logicalY - r.y;

    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      const node = this.nodes[i];
      if (Math.hypot(lx - node.x, ly - node.y) <= MINI_NODE_RADIUS + 8) {
        this.mode = 'interactive';
        this.paused = false;
        this.dragNode = node;
        this.activeNote = `Dragging ${node.charge} tile — slide along tracks & avoid ${node.charge} overlap!`;
        return true;
      }
    }

    // Clicking inside the demo background enters interactive practice mode immediately.
    this.toggleInteractiveMode();
    return true;
  }

  handlePointerMove(logicalX, logicalY) {
    const r = this.stageRect;
    const lx = clamp(logicalX - r.x, 0, r.w);
    const ly = clamp(logicalY - r.y, 0, r.h);

    if (!this.dragNode) {
      let hover = null;
      if (logicalX >= r.x && logicalX <= r.x + r.w && logicalY >= r.y && logicalY <= r.y + r.h) {
        for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
          if (Math.hypot(lx - this.nodes[i].x, ly - this.nodes[i].y) <= MINI_NODE_RADIUS + 8) {
            hover = this.nodes[i];
            break;
          }
        }
      }
      this.hoveredNode = hover;
      return Boolean(hover);
    }

    // Find best reachable connected rail segment near cursor for mini sandbox sliding.
    let best = null;
    for (const rail of this.spec.rails) {
      const proj = this._projectToRail(rail, lx, ly);
      const railScore = proj.distance + (rail.id === this.dragNode.railId ? -6 : 0);
      if (proj.distance <= 34 && (!best || railScore < best.score)) {
        best = { rail, proj, score: railScore };
      }
    }

    if (best) {
      // Prevent placing two same-charge mini tiles on the same rail — show safe spark bounce warning!
      const conflict = this.nodes.find(
        (other) =>
          other.id !== this.dragNode.id &&
          other.charge === this.dragNode.charge &&
          (other.railId === best.rail.id ||
            Math.hypot(other.x - best.proj.x, other.y - best.proj.y) <= MINI_NODE_RADIUS * 2)
      );

      if (conflict) {
        this.cautionWarn = {
          nA: this.dragNode,
          nB: conflict,
          text: `Short-Circuit Rule: Keep ${this.dragNode.charge} tiles on separate rails!`,
        };
        this.cautionTimer = 1.25;
        this.activeNote = this.cautionWarn.text;
        return true;
      }

      this._applyMotionSample(
        this.dragNode,
        this.dragNode.railId,
        this.dragNode.t,
        best.rail.id,
        best.proj.t
      );
    }

    return true;
  }

  handlePointerUp() {
    if (this.dragNode) {
      this.dragNode = null;
      return true;
    }
    return false;
  }

  /**
   * Renders the animated, interactive motion demonstration stage inside the level briefing modal.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { x, y, w, h } = this.stageRect;
    const chapter = this.getActiveChapter();
    const activeBpm = chapter?.demoBpm || 80;

    ctx.save();
    ctx.translate(x, y);

    // 1. Dark slate drafting backdrop with subtle blueprint grid lines.
    ctx.fillStyle = '#151b24';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(201, 152, 63, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = 32; gx < w; gx += 32) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
    }
    for (let gy = 32; gy < h; gy += 32) {
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
    }
    ctx.stroke();

    ctx.strokeStyle = this.mode === 'interactive' ? '#6fd18f' : '#c9983f';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(0, 0, w, h);

    // 2. Top status strip: Playback badge + Mini Metronome Pendulum + Live Sync Indicator.
    ctx.fillStyle = 'rgba(12, 16, 22, 0.86)';
    ctx.fillRect(1, 1, w - 2, 42);
    ctx.strokeStyle = 'rgba(201, 152, 63, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, 43);
    ctx.lineTo(w - 1, 43);
    ctx.stroke();

    // Live Mode Pill (VIDEO DEMO vs TRY IT SANDBOX).
    const pillFill = this.mode === 'interactive' ? '#2f6d46' : '#8b5e1a';
    ctx.fillStyle = pillFill;
    ctx.fillRect(10, 10, 114, 22);
    ctx.fillStyle = '#fff5df';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      this.mode === 'interactive'
        ? 'TRY IT (LIVE)'
        : this.paused
          ? 'PAUSED VIDEO'
          : 'MOTION DEMO',
      67,
      21.5
    );

    // Mini animated swinging pendulum aligned to activeBpm.
    const pendX = w * 0.5;
    const pendY = 10;
    const beatFreq = activeBpm / 60;
    const swingAngle = Math.sin(this.totalElapsed * beatFreq * Math.PI) * 0.42;
    const tipX = pendX - Math.sin(swingAngle) * 26;
    const tipY = pendY + Math.cos(swingAngle) * 26;

    if (chapter?.telegraph) {
      const flash = 0.5 + 0.5 * Math.sin(this.totalElapsed * 7);
      ctx.fillStyle = `rgba(240, 182, 74, ${(0.22 + flash * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pendX, 22, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#d4a348';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pendX, pendY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#ffe594';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = chapter?.telegraph ? '#ffd670' : '#f2e6cf';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${activeBpm} BPM`, pendX + 26, 21.5);

    // Sync badge at top-right of mini viewport.
    const isSynced = this.syncRatio >= 0.78;
    ctx.textAlign = 'right';
    ctx.fillStyle = isSynced ? '#7ee69e' : '#e6bd64';
    ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      isSynced ? 'SYNC LOCKED' : `CADENCE ${Math.round(this.syncRatio * 100)}%`,
      w - 12,
      21.5
    );

    // 3. Mini flanking oscillating scaffold platform showing live sync lock reaction.
    const oscY = 148 + Math.sin(this.totalElapsed * beatFreq * Math.PI * 2) * 14 * (0.4 + 0.6 * this.syncRatio);
    ctx.strokeStyle = 'rgba(197, 160, 102, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(24, 52);
    ctx.lineTo(24, oscY - 5);
    ctx.moveTo(46, 52);
    ctx.lineTo(46, oscY - 5);
    ctx.stroke();

    ctx.fillStyle = isSynced ? '#3f8a5b' : '#85532b';
    ctx.strokeStyle = isSynced ? '#8ee9aa' : '#c9983f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(14, oscY - 5, 42, 10);
    ctx.strokeRect(14, oscY - 5, 42, 10);

    // 4. Mini Rails, Plaster Saturation Grooves & Obstacle Blocks.
    for (const rail of this.spec.rails) {
      const isH = Math.abs(rail.y2 - rail.y1) <= 2;
      const len = Math.max(1, this._railLength(rail));
      const sat = this.plaster.get(rail.id) || 0;

      // Rail casing.
      ctx.strokeStyle = '#6f5122';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rail.x1, rail.y1);
      ctx.lineTo(rail.x2, rail.y2);
      ctx.stroke();

      // Inner plaster track colored smoothly from wet parchment -> tacky amber -> hardened gray stone.
      const grooveColor =
        sat >= 0.7
          ? '#8a8275'
          : sat >= 0.45
            ? '#cbb082'
            : '#f3e5c7';
      ctx.strokeStyle = grooveColor;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(rail.x1, rail.y1);
      ctx.lineTo(rail.x2, rail.y2);
      ctx.stroke();

      if (sat >= 0.6) {
        const pulse = 0.45 + 0.45 * Math.sin(this.totalElapsed * 8);
        ctx.strokeStyle = `rgba(218, 92, 56, ${(0.35 + pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(rail.x1, rail.y1);
        ctx.lineTo(rail.x2, rail.y2);
        ctx.stroke();
      }

      // Stone obstacle blocks.
      if (Array.isArray(rail.obstacles)) {
        for (const obs of rail.obstacles) {
          const p0 = this._railPoint(rail, obs.minT);
          const p1 = this._railPoint(rail, obs.maxT);
          ctx.strokeStyle = '#38322a';
          ctx.lineWidth = 11;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Subtle BPM target diamond marker on primary horizontal spans.
      if (isH && len >= 140 && this.spec.targetT > 0) {
        const tp = this._railPoint(rail, this.spec.targetT);
        ctx.fillStyle = isSynced ? '#7ee69e' : 'rgba(232, 196, 116, 0.7)';
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y - 11);
        ctx.lineTo(tp.x + 4, tp.y - 7);
        ctx.lineTo(tp.x, tp.y - 3);
        ctx.lineTo(tp.x - 4, tp.y - 7);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Same-charge warning spark arc if active.
    if (this.cautionWarn) {
      const { nA, nB } = this.cautionWarn;
      ctx.strokeStyle = '#ff8b66';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(nA.x, nA.y);
      ctx.lineTo((nA.x + nB.x) * 0.5, (nA.y + nB.y) * 0.5 - 8);
      ctx.lineTo(nB.x, nB.y);
      ctx.stroke();
    }

    // 6. Mini Charged Tiles (+ Circular Gold vs - Octagonal Lapis).
    for (const node of this.nodes) {
      this._renderMiniNode(ctx, node);
    }

    // 7. Animated Instructional Cursor / Drag Hand (in Motion Demo mode).
    if (this.mode === 'auto') {
      this._renderDemoCursor(ctx);
    }

    // 8. Bottom video caption + timeline scrubber progress bar.
    ctx.fillStyle = 'rgba(12, 16, 22, 0.9)';
    ctx.fillRect(1, h - 34, w - 2, 33);

    const captionText =
      this.activeNote ||
      (this.mode === 'interactive'
        ? 'Live Sandbox: Grab & slide tiles, then click WATCH DEMO anytime!'
        : chapter?.caption || '');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.cautionWarn ? '#ffb092' : '#efe0c2';
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(captionText, w * 0.5, h - 20);

    // Scrubber bar along the bottom edge.
    const progressRatio =
      this.mode === 'auto' && chapter?.duration > 0
        ? clamp(this.chapterElapsed / chapter.duration, 0, 1)
        : 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(1, h - 5, w - 2, 4);
    ctx.fillStyle = this.mode === 'interactive' ? '#6fd18f' : '#e8c474';
    ctx.fillRect(1, h - 5, (w - 2) * progressRatio, 4);

    ctx.restore();
  }

  _renderMiniNode(ctx, node) {
    const isPos = node.charge === NODE_CHARGE.POSITIVE;
    const isActive = this.dragNode?.id === node.id || this.hoveredNode?.id === node.id;
    const r = MINI_NODE_RADIUS;

    ctx.save();
    ctx.translate(node.x, node.y);

    if (isActive) {
      ctx.strokeStyle = isPos ? '#ffe596' : '#9cd0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = isPos ? '#e5b03e' : '#326ba8';
    ctx.strokeStyle = '#181e27';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (isPos) {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else {
      const cut = r * 0.42;
      ctx.moveTo(-r + cut, -r);
      ctx.lineTo(r - cut, -r);
      ctx.lineTo(r, -r + cut);
      ctx.lineTo(r, r - cut);
      ctx.lineTo(r - cut, r);
      ctx.lineTo(-r + cut, r);
      ctx.lineTo(-r, r - cut);
      ctx.lineTo(-r, -r + cut);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isPos ? '#fff8df' : '#dff0ff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.5, 0);
    ctx.lineTo(5.5, 0);
    if (isPos) {
      ctx.moveTo(0, -5.5);
      ctx.lineTo(0, 5.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  _renderDemoCursor(ctx) {
    const isGrab = this.handState === 'drag';
    const r = isGrab ? 18 : 22;

    ctx.save();
    ctx.translate(this.handX, this.handY);

    // Subtle animated ripple ring around the instructional cursor.
    ctx.strokeStyle = isGrab ? 'rgba(111, 209, 143, 0.85)' : 'rgba(232, 196, 116, 0.6)';
    ctx.lineWidth = isGrab ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp Renaissance pointer gauntlet arrow offset slightly below-right of contact point.
    ctx.fillStyle = '#fff5dc';
    ctx.strokeStyle = '#1d242e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(6, 20);
    ctx.lineTo(11, 15);
    ctx.lineTo(17, 21);
    ctx.lineTo(20, 18);
    ctx.lineTo(14, 12);
    ctx.lineTo(19, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

    return { LevelTutorialDemo };
  })();

  __mods['src/ui/tutorialRenderer.js'] = (function () {
const { LOGICAL_WIDTH } = __mods['src/core/viewport.js'];
const { NODE_CHARGE } = __mods['src/entities/Node.js'];

function drawArrowChevrons(ctx, x, y, dir, color, phase) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < 2; i += 1) {
    const wave = (phase + i * 0.5) % 1;
    const alpha = Math.sin(wave * Math.PI);
    const ox = x + dir * (28 + wave * 18);
    ctx.globalAlpha = Math.max(0.15, alpha * 0.9);
    ctx.beginPath();
    ctx.moveTo(ox - dir * 6, y - 6);
    ctx.lineTo(ox, y);
    ctx.lineTo(ox - dir * 6, y + 6);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Manages non-intrusive interactive tutorial cues for Level 1 (Apprentice's Arch),
 * reacting dynamically to node sliding, BPM/phase matching, and drying lime plaster.
 */
class TutorialGuide {
  constructor() {
    this.cues = [];
    this.reset();
  }

  /**
   * Configures cues for the active level and resets progress flags.
   * @param {Array<Object>} [cues]
   */
  configure(cues = []) {
    this.cues = Array.isArray(cues) ? [...cues] : [];
    this.reset();
  }

  /**
   * Resets tutorial progression state for a fresh attempt.
   */
  reset() {
    this.totalDistance = 0;
    this.hasSlid = false;
    this.hasTroweledPlaster = false;
    this.activeStep = this.cues.length > 0 ? 'slide' : null;
    this.bannerText = '';
    this.bannerTone = 'gold';
    this.highlightRailId = null;
  }

  /**
   * Returns true if tutorial cues are enabled for the current level.
   */
  isEnabled() {
    return this.cues.length > 0;
  }

  /**
   * Tracks player sliding and troweling actions for adaptive prompt progression.
   * @param {import('../entities/Node.js').ChargedNode} _node
   * @param {{ distance: number }} moveInfo
   * @param {number} [satBefore]
   */
  onNodeMoved(_node, moveInfo, satBefore = 0) {
    if (!this.isEnabled() || !moveInfo) {
      return;
    }
    this.totalDistance += moveInfo.distance || 0;
    if (this.totalDistance >= 20) {
      this.hasSlid = true;
    }
    if (satBefore >= 0.14 && moveInfo.distance >= 8) {
      this.hasTroweledPlaster = true;
    }
  }

  /**
   * Evaluates which non-intrusive cue best guides the player right now.
   */
  update({ platforms = [], plasterSystem = null }) {
    if (!this.isEnabled()) {
      this.activeStep = null;
      this.bannerText = '';
      this.highlightRailId = null;
      return;
    }

    const plasterCue = this.cues.find((c) => c.id === 'plaster');
    const warnThreshold = plasterCue?.warnThreshold ?? 0.22;
    const peakSat = plasterSystem ? plasterSystem.getPeakSaturation() : 0;

    // Identify driest rail if plaster smoothing prompt should surface.
    let driestRailId = null;
    if (plasterSystem && plasterSystem.rails) {
      let maxS = 0;
      for (const [id, entry] of plasterSystem.rails.entries()) {
        if (entry.saturation > maxS) {
          maxS = entry.saturation;
          driestRailId = id;
        }
      }
    }

    const primaryPlatform = platforms[0] || null;
    const freqMatched = Boolean(primaryPlatform && primaryPlatform.isFreqMatched);
    const locked = Boolean(primaryPlatform && primaryPlatform.isLockedInSync);

    if (peakSat >= 0.36 || (peakSat >= warnThreshold && !this.hasTroweledPlaster)) {
      this.activeStep = 'plaster';
      this.bannerTone = 'plaster';
      this.bannerText =
        'Plaster is drying! Slide a tile back and forth across the rail to smooth it wet.';
      this.highlightRailId = driestRailId;
      return;
    }

    this.highlightRailId = null;

    if (!this.hasSlid) {
      this.activeStep = 'slide';
      this.bannerTone = 'gold';
      this.bannerText =
        '1. Drag + Gold right (or press A / D) toward the 80 BPM marker.';
      return;
    }

    if (!freqMatched) {
      this.activeStep = 'tempo';
      this.bannerTone = 'gold';
      this.bannerText =
        'Align + Gold with the 80 BPM mark to match the swinging pendulum speed.';
      return;
    }

    if (!locked) {
      this.activeStep = 'phase';
      this.bannerTone = 'cobalt';
      this.bannerText =
        '2. Slide - Cobalt on the lower rail (Tab / 2, then A / D) to match the beat!';
      return;
    }

    this.activeStep = 'hold';
    this.bannerTone = 'sync';
    this.bannerText = 'Cadence locked! Hold steady — keep plaster smooth until SYNC fills.';
  }

  /**
   * Renders non-intrusive target marks, subtle slide chevrons, and the top-arena cue ribbon.
   */
  render(ctx, { railNetwork = null, nodes = [], platforms = [], elapsed = 0 }) {
    if (!this.isEnabled() || !this.activeStep) {
      return;
    }

    const slideCue = this.cues.find((c) => c.id === 'slide');
    const primaryPlatform = platforms[0] || null;
    const freqMatched = Boolean(primaryPlatform && primaryPlatform.isFreqMatched);

    // 1. Etched 80 BPM target notch on the frequency rail.
    if (slideCue && railNetwork) {
      const targetRail = railNetwork.getSegment(slideCue.railId);
      if (targetRail) {
        const pt = targetRail.getPointAt(slideCue.targetT ?? 1 / 3);
        ctx.save();
        ctx.strokeStyle = freqMatched ? '#6fd18f' : 'rgba(232, 196, 116, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 18);
        ctx.lineTo(pt.x, pt.y - 12);
        ctx.moveTo(pt.x, pt.y + 12);
        ctx.lineTo(pt.x, pt.y + 18);
        ctx.stroke();

        ctx.fillStyle = freqMatched ? '#6fd18f' : '#e6c373';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 23);
        ctx.lineTo(pt.x + 5, pt.y - 18);
        ctx.lineTo(pt.x, pt.y - 13);
        ctx.lineTo(pt.x - 5, pt.y - 18);
        ctx.closePath();
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = freqMatched ? '#2e6f45' : 'rgba(44, 32, 21, 0.78)';
        ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
        ctx.fillText(slideCue.targetLabel || '80 BPM', pt.x, pt.y + 27);
        ctx.restore();
      }
    }

    // 2. Subtle animated directional arrows near the active tutorial node.
    const posNode = nodes.find((n) => n.charge === NODE_CHARGE.POSITIVE);
    const negNode = nodes.find((n) => n.charge === NODE_CHARGE.NEGATIVE);
    const animPhase = elapsed * 1.1;

    if ((this.activeStep === 'slide' || this.activeStep === 'tempo') && posNode && slideCue && railNetwork) {
      const targetRail = railNetwork.getSegment(slideCue.railId);
      if (targetRail) {
        const targetPt = targetRail.getPointAt(slideCue.targetT ?? 1 / 3);
        const dir = targetPt.x >= posNode.x ? 1 : -1;
        if (Math.abs(targetPt.x - posNode.x) > 8) {
          drawArrowChevrons(ctx, posNode.x, posNode.y, dir, '#b97719', animPhase);
        }
      }
    } else if (this.activeStep === 'phase' && negNode) {
      drawArrowChevrons(ctx, negNode.x, negNode.y, -1, '#2b5f9e', animPhase);
      drawArrowChevrons(ctx, negNode.x, negNode.y, 1, '#2b5f9e', animPhase);
    } else if (this.activeStep === 'plaster' && this.highlightRailId && railNetwork) {
      const drySeg = railNetwork.getSegment(this.highlightRailId);
      if (drySeg) {
        const pulse = 0.45 + 0.45 * Math.sin(elapsed * 6);
        ctx.save();
        ctx.strokeStyle = `rgba(222, 134, 62, ${(pulse * 0.72).toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(
          drySeg.x1 - 6,
          drySeg.y - drySeg.railWidth * 0.5 - 6,
          drySeg.length + 12,
          drySeg.railWidth + 12
        );
        ctx.restore();
      }
    }

    // 3. Clean floating cue ribbon above upper rail (y = 282..314), clear of metronome (y <= 267).
    if (this.bannerText) {
      this._renderCueBanner(ctx);
    }
  }

  _renderCueBanner(ctx) {
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = 297;

    let border = '#c9983f';
    let pillTag = 'GUIDE';
    if (this.bannerTone === 'cobalt') {
      border = '#5b94d6';
      pillTag = 'PHASE';
    } else if (this.bannerTone === 'plaster') {
      border = '#de8547';
      pillTag = 'PLASTER';
    } else if (this.bannerTone === 'sync') {
      border = '#6fd18f';
      pillTag = 'SYNC';
    }

    ctx.save();
    ctx.font = '600 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    const textW = ctx.measureText ? ctx.measureText(this.bannerText).width : this.bannerText.length * 6.8;
    const boxW = Math.min(720, Math.max(380, Math.ceil(textW + 84)));
    const boxH = 30;
    const x0 = cx - boxW * 0.5;
    const y0 = cy - boxH * 0.5;

    ctx.fillStyle = 'rgba(24, 30, 39, 0.9)';
    ctx.fillRect(x0, y0, boxW, boxH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(x0, y0, boxW, boxH);

    // Compact left tag pill.
    ctx.fillStyle = border;
    ctx.fillRect(x0 + 6, y0 + 5, 56, boxH - 10);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#181e27';
    ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(pillTag, x0 + 34, cy + 0.5);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4ead4';
    ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(this.bannerText, x0 + 72, cy + 0.5, boxW - 84);

    ctx.restore();
  }
}

    return { TutorialGuide };
  })();

  __mods['src/levels/levelData.js'] = (function () {
const { LOGICAL_HEIGHT, LOGICAL_WIDTH } = __mods['src/core/viewport.js'];
const { ChargedNode, NODE_CHARGE, normalizeCharge } = __mods['src/entities/Node.js'];
const { ScaffoldPlatform } = __mods['src/entities/Platform.js'];
const { RAIL_ORIENTATION, RailNetwork, SWITCH_AXIS } = __mods['src/entities/Rail.js'];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const VALID_OPEN_AXES = new Set(Object.values(SWITCH_AXIS));
const VALID_RAIL_TYPES = new Set([RAIL_ORIENTATION.HORIZONTAL, RAIL_ORIENTATION.VERTICAL]);
const MIN_BPM = 30;
const MAX_BPM = 220;
const EPS = 2;

function toRomanNumeral(num) {
  return ROMAN_NUMERALS[num - 1] || String(num);
}

/**
 * Default workshop sandbox layout used prior to level-specific campaign loading.
 */
const DEFAULT_WORKSHOP_LEVEL = Object.freeze({
  id: 'workshop-preview',
  number: 1,
  roman: 'I',
  name: "Apprentice's Arch",
  subtitle: 'Synchronize the scaffold to 80 BPM before the lime plaster sets.',
  requiredSyncDuration: 3.5,
  baseBpm: 80,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.02,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    { id: 'rail-upper', type: RAIL_ORIENTATION.HORIZONTAL, x1: 320, y1: 300, x2: 960, y2: 300 },
    { id: 'rail-middle', type: RAIL_ORIENTATION.HORIZONTAL, x1: 370, y1: 410, x2: 910, y2: 410 },
    { id: 'rail-lower', type: RAIL_ORIENTATION.HORIZONTAL, x1: 320, y1: 520, x2: 960, y2: 520 },
    { id: 'bridge-left', type: RAIL_ORIENTATION.VERTICAL, x1: 490, y1: 300, x2: 490, y2: 520 },
    { id: 'bridge-right', type: RAIL_ORIENTATION.VERTICAL, x1: 790, y1: 300, x2: 790, y2: 520 },
  ],
  junctions: [],
  nodes: [
    { id: 'node-pos-upper', charge: NODE_CHARGE.POSITIVE, railId: 'rail-upper', t: 0.18, slotNumber: 1 },
    { id: 'node-neg-middle', charge: NODE_CHARGE.NEGATIVE, railId: 'rail-middle', t: 0.5, slotNumber: 2 },
    { id: 'node-pos-lower', charge: NODE_CHARGE.POSITIVE, railId: 'rail-lower', t: 0.82, slotNumber: 3 },
  ],
  platforms: [
    {
      id: 'platform-west',
      label: 'West Wing',
      anchorX: 256,
      anchorY: 388,
      freqRailIds: ['rail-upper', 'bridge-left'],
      phaseRailIds: ['rail-middle', 'bridge-left'],
    },
    {
      id: 'platform-east',
      label: 'East Wing',
      anchorX: 1024,
      anchorY: 388,
      freqRailIds: ['rail-lower', 'bridge-right'],
      phaseRailIds: ['rail-middle', 'bridge-right'],
      initialPhase: 0.35,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 1 — Apprentice's Arch (Guided Tutorial):
 * 2 parallel rails, 2 opposite-charge nodes (+, -), 1 target platform,
 * static 80 BPM tempo, slow lime plaster drying, and guided tutorial cues.
 */
const LEVEL_1_APPRENTICE_ARCH = Object.freeze({
  id: 'level-1',
  number: 1,
  roman: 'I',
  name: "Apprentice's Arch",
  subtitle: 'Tune + Gold to 80 BPM, align - Cobalt to the beat, and keep lime fresh.',
  requiredSyncDuration: 3.0,
  baseBpm: 80,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.011,
    initialSaturation: 0,
  },
  autoJunctions: false,
  rails: [
    {
      id: 'l1-rail-freq',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 350,
      y1: 345,
      x2: 930,
      y2: 345,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l1-rail-phase',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 350,
      y1: 465,
      x2: 930,
      y2: 465,
      plasterRateMultiplier: 1.0,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l1-pos',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l1-rail-freq',
      t: 0.14,
      slotNumber: 1,
    },
    {
      id: 'l1-neg',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l1-rail-phase',
      t: 0.78,
      slotNumber: 2,
    },
  ],
  platforms: [
    {
      id: 'l1-platform',
      label: 'Arch Lift',
      anchorX: 256,
      anchorY: 396,
      freqRailIds: ['l1-rail-freq'],
      phaseRailIds: ['l1-rail-phase'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 5.5,
      phaseTolerance: 0.16,
      lockHoldDuration: 0.4,
      initialPhase: 0.38,
    },
  ],
  tutorialCues: [
    {
      id: 'slide',
      railId: 'l1-rail-freq',
      targetT: 1 / 3,
      targetLabel: '80 BPM',
    },
    {
      id: 'cadence',
      phaseRailId: 'l1-rail-phase',
    },
    {
      id: 'plaster',
      warnThreshold: 0.22,
    },
  ],
});

/**
 * Level 2 — Nave Scaffolds:
 * 3 horizontal rails connected by 1 central transfer bridge, 3 nodes (2+, 1-),
 * 2 target platforms, and a mid-stage tempo shift (80 -> 100 BPM).
 */
const LEVEL_2_NAVE_SCAFFOLDS = Object.freeze({
  id: 'level-2',
  number: 2,
  roman: 'II',
  name: 'Nave Scaffolds',
  subtitle: 'Transfer - Cobalt across the center bridge and adapt to the 100 BPM shift.',
  requiredSyncDuration: 3.5,
  baseBpm: 80,
  tempoSchedule: [
    {
      atTime: 10,
      bpm: 100,
      rampDuration: 1.5,
      label: 'Nave Allegro',
    },
  ],
  plaster: {
    baseDryRate: 0.015,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l2-rail-top',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 300,
      x2: 950,
      y2: 300,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l2-rail-mid',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 370,
      y1: 410,
      x2: 910,
      y2: 410,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l2-rail-bot',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 520,
      x2: 950,
      y2: 520,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l2-bridge-center',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 300,
      x2: 640,
      y2: 520,
      plasterRateMultiplier: 1.0,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l2-pos-top',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l2-rail-top',
      t: 0.16,
      slotNumber: 1,
    },
    {
      id: 'l2-neg-mid',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l2-rail-mid',
      t: 0.25,
      slotNumber: 2,
    },
    {
      id: 'l2-pos-bot',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l2-rail-bot',
      t: 0.84,
      slotNumber: 3,
    },
  ],
  platforms: [
    {
      id: 'l2-plat-north',
      label: 'North Nave',
      anchorX: 256,
      anchorY: 388,
      freqRailIds: ['l2-rail-top'],
      phaseRailIds: ['l2-rail-top'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.8,
      phaseTolerance: 0.14,
      lockHoldDuration: 0.45,
      initialPhase: 0.15,
    },
    {
      id: 'l2-plat-south',
      label: 'South Nave',
      anchorX: 1024,
      anchorY: 388,
      freqRailIds: ['l2-rail-bot'],
      phaseRailIds: ['l2-rail-bot'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.8,
      phaseTolerance: 0.14,
      lockHoldDuration: 0.45,
      initialPhase: 0.62,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 3 — Split-Lane Vaults:
 * Dual left and right scaffold wings linked by a tight central span, 4 nodes (2+, 2-),
 * and simultaneous dual-wing cadence balancing at 104 BPM.
 */
const LEVEL_3_SPLIT_LANE_VAULTS = Object.freeze({
  id: 'level-3',
  number: 3,
  roman: 'III',
  name: 'Split-Lane Vaults',
  subtitle: 'Untangle both scaffold wings and synchronize West and East vaults together.',
  requiredSyncDuration: 4.0,
  baseBpm: 104,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.017,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l3-left-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 315,
      x2: 600,
      y2: 315,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-left-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 505,
      x2: 600,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-left-bridge',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 465,
      y1: 315,
      x2: 465,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-center-span',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 465,
      y1: 410,
      x2: 815,
      y2: 410,
      plasterRateMultiplier: 1.15,
    },
    {
      id: 'l3-right-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 680,
      y1: 315,
      x2: 950,
      y2: 315,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-right-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 680,
      y1: 505,
      x2: 950,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-right-bridge',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 815,
      y1: 315,
      x2: 815,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l3-pos-left',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l3-left-lower',
      t: 0.16,
      slotNumber: 1,
    },
    {
      id: 'l3-neg-left',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l3-left-upper',
      t: 0.85,
      slotNumber: 2,
    },
    {
      id: 'l3-pos-right',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l3-right-lower',
      t: 0.84,
      slotNumber: 3,
    },
    {
      id: 'l3-neg-right',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l3-right-upper',
      t: 0.15,
      slotNumber: 4,
    },
  ],
  platforms: [
    {
      id: 'l3-plat-west',
      label: 'West Vault',
      anchorX: 256,
      anchorY: 410,
      freqRailIds: ['l3-left-upper'],
      phaseRailIds: ['l3-left-lower'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.2,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.45,
      initialPhase: 0.2,
    },
    {
      id: 'l3-plat-east',
      label: 'East Vault',
      anchorX: 1024,
      anchorY: 410,
      freqRailIds: ['l3-right-upper'],
      phaseRailIds: ['l3-right-lower'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.2,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.45,
      initialPhase: 0.72,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 4 — Shifting Cadence:
 * Rhythmic tempo progression (75 -> 110 -> 90 -> 120 BPM) telegraphed 3s ahead,
 * paired with faster plaster drying along the outer vertical ribs.
 */
const LEVEL_4_SHIFTING_CADENCE = Object.freeze({
  id: 'level-4',
  number: 4,
  roman: 'IV',
  name: 'Shifting Cadence',
  subtitle: 'Watch the 3s dial telegraph as tempo surges 75 -> 110 -> 90 -> 120 BPM.',
  requiredSyncDuration: 4.0,
  baseBpm: 75,
  tempoSchedule: [
    {
      everySeconds: 10,
      startAt: 10,
      sequence: [110, 90, 120, 75],
      rampDuration: 1.4,
      label: 'Cadence Shift',
    },
  ],
  plaster: {
    baseDryRate: 0.016,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l4-rail-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 370,
      y1: 300,
      x2: 910,
      y2: 300,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l4-rail-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 370,
      y1: 520,
      x2: 910,
      y2: 520,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l4-outer-left',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 370,
      y1: 300,
      x2: 370,
      y2: 520,
      plasterRateMultiplier: 1.65,
    },
    {
      id: 'l4-bridge-mid',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 300,
      x2: 640,
      y2: 520,
      plasterRateMultiplier: 1.1,
    },
    {
      id: 'l4-outer-right',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 910,
      y1: 300,
      x2: 910,
      y2: 520,
      plasterRateMultiplier: 1.65,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l4-pos-upper',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l4-rail-upper',
      t: 0.16,
      slotNumber: 1,
    },
    {
      id: 'l4-neg-left',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l4-outer-left',
      t: 0.5,
      slotNumber: 2,
    },
    {
      id: 'l4-pos-lower',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l4-rail-lower',
      t: 0.84,
      slotNumber: 3,
    },
    {
      id: 'l4-neg-right',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l4-outer-right',
      t: 0.5,
      slotNumber: 4,
    },
  ],
  platforms: [
    {
      id: 'l4-plat-west',
      label: 'Upper Gallery',
      anchorX: 256,
      anchorY: 410,
      freqRailIds: ['l4-rail-upper'],
      phaseRailIds: ['l4-outer-left', 'l4-rail-upper'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.0,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.4,
      initialPhase: 0.18,
    },
    {
      id: 'l4-plat-east',
      label: 'Lower Gallery',
      anchorX: 1024,
      anchorY: 410,
      freqRailIds: ['l4-rail-lower'],
      phaseRailIds: ['l4-outer-right', 'l4-rail-lower'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.0,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.4,
      initialPhase: 0.65,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 5 — Cross-Rail Lattice:
 * Intersecting H-lattice network with tactical passing bays and 5 nodes (3+, 2-),
 * requiring sequenced buffer slides to avoid same-charge rail sharing.
 */
const LEVEL_5_CROSS_RAIL_LATTICE = Object.freeze({
  id: 'level-5',
  number: 5,
  roman: 'V',
  name: 'Cross-Rail Lattice',
  subtitle: 'Sequence slides through the passing bays so identical charges never share a rail.',
  requiredSyncDuration: 4.0,
  baseBpm: 112,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.02,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l5-rail-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 295,
      x2: 950,
      y2: 295,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-rail-mid',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 405,
      x2: 950,
      y2: 405,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-rail-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 515,
      x2: 950,
      y2: 515,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-col-left',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 485,
      y1: 295,
      x2: 485,
      y2: 515,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-col-right',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 795,
      y1: 295,
      x2: 795,
      y2: 515,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-bay-center',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 355,
      x2: 640,
      y2: 455,
      plasterRateMultiplier: 1.15,
    },
    {
      id: 'l5-bay-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 395,
      y1: 515,
      x2: 395,
      y2: 585,
      plasterRateMultiplier: 1.1,
    },
    {
      id: 'l5-bay-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 885,
      y1: 515,
      x2: 885,
      y2: 585,
      plasterRateMultiplier: 1.1,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l5-pos-1',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l5-bay-west',
      t: 0.72,
      slotNumber: 1,
    },
    {
      id: 'l5-pos-2',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l5-rail-mid',
      t: 0.2,
      slotNumber: 2,
    },
    {
      id: 'l5-pos-3',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l5-bay-east',
      t: 0.72,
      slotNumber: 3,
    },
    {
      id: 'l5-neg-1',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l5-rail-upper',
      t: 0.28,
      slotNumber: 4,
    },
    {
      id: 'l5-neg-2',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l5-rail-lower',
      t: 0.65,
      slotNumber: 5,
    },
  ],
  platforms: [
    {
      id: 'l5-plat-west',
      label: 'Transept West',
      anchorX: 256,
      anchorY: 405,
      freqRailIds: ['l5-rail-upper'],
      phaseRailIds: ['l5-rail-upper', 'l5-col-left'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 3.8,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.45,
      initialPhase: 0.15,
    },
    {
      id: 'l5-plat-east',
      label: 'Transept East',
      anchorX: 1024,
      anchorY: 405,
      freqRailIds: ['l5-rail-lower'],
      phaseRailIds: ['l5-rail-lower', 'l5-col-right'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 3.8,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.45,
      initialPhase: 0.6,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 6 — Rapid Fresco:
 * High-speed lime plaster drying, pre-hardened dead-end rail obstacles,
 * 3 split-lane target platforms, and asymmetric 130 BPM bursts.
 */
const LEVEL_6_RAPID_FRESCO = Object.freeze({
  id: 'level-6',
  number: 6,
  roman: 'VI',
  name: 'Rapid Fresco',
  subtitle: 'Beat fast-drying lime, dodge sealed stone ends, and ride 130 BPM surges.',
  requiredSyncDuration: 3.5,
  baseBpm: 90,
  tempoSchedule: [
    {
      everySeconds: 11,
      startAt: 8,
      sequence: [130, 90],
      rampDuration: 0.9,
      label: 'Rapid Surge',
    },
  ],
  plaster: {
    baseDryRate: 0.028,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l6-rail-west',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 335,
      y1: 300,
      x2: 615,
      y2: 300,
      plasterRateMultiplier: 1.25,
      obstacles: [{ minT: 0.0, maxT: 0.16 }],
    },
    {
      id: 'l6-rail-east',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 665,
      y1: 300,
      x2: 945,
      y2: 300,
      plasterRateMultiplier: 1.25,
      obstacles: [{ minT: 0.84, maxT: 1.0 }],
    },
    {
      id: 'l6-mid-bar',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 495,
      y1: 385,
      x2: 785,
      y2: 385,
      plasterRateMultiplier: 1.25,
    },
    {
      id: 'l6-rail-south',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 360,
      y1: 470,
      x2: 920,
      y2: 470,
      plasterRateMultiplier: 1.15,
    },
    {
      id: 'l6-bridge-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 495,
      y1: 300,
      x2: 495,
      y2: 470,
      plasterRateMultiplier: 1.2,
    },
    {
      id: 'l6-bridge-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 785,
      y1: 300,
      x2: 785,
      y2: 470,
      plasterRateMultiplier: 1.2,
    },
    {
      id: 'l6-spur-center',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 385,
      x2: 640,
      y2: 444,
      plasterRateMultiplier: 0.68,
      obstacles: [{ minT: 0.68, maxT: 1.0 }],
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l6-pos-west',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l6-rail-west',
      t: 0.36,
      slotNumber: 1,
    },
    {
      id: 'l6-pos-east',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l6-rail-east',
      t: 0.64,
      slotNumber: 2,
    },
    {
      id: 'l6-pos-south',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l6-rail-south',
      t: 0.5,
      slotNumber: 3,
    },
    {
      id: 'l6-neg-west',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l6-bridge-west',
      t: 0.5,
      slotNumber: 4,
    },
    {
      id: 'l6-neg-east',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l6-bridge-east',
      t: 0.5,
      slotNumber: 5,
    },
  ],
  platforms: [
    {
      id: 'l6-plat-west',
      label: 'West Nave',
      anchorX: 256,
      anchorY: 385,
      axis: 'vertical',
      amplitude: 30,
      freqRailIds: ['l6-rail-west'],
      phaseRailIds: ['l6-bridge-west', 'l6-rail-west'],
      minBpm: 50,
      maxBpm: 160,
      bpmTolerance: 3.6,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.4,
      initialPhase: 0.12,
    },
    {
      id: 'l6-plat-east',
      label: 'East Nave',
      anchorX: 1024,
      anchorY: 385,
      axis: 'vertical',
      amplitude: 30,
      freqRailIds: ['l6-rail-east'],
      phaseRailIds: ['l6-bridge-east', 'l6-rail-east'],
      minBpm: 50,
      maxBpm: 160,
      bpmTolerance: 3.6,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.4,
      initialPhase: 0.58,
    },
    {
      id: 'l6-plat-south',
      label: 'South Choir',
      anchorX: 640,
      anchorY: 556,
      axis: 'horizontal',
      amplitude: 36,
      freqRailIds: ['l6-rail-south'],
      phaseRailIds: ['l6-rail-south', 'l6-mid-bar'],
      minBpm: 50,
      maxBpm: 160,
      bpmTolerance: 3.6,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.4,
      initialPhase: 0.84,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 7 — The Grand Cupola (Finale):
 * Full tiered dome scaffold network, 4 target platforms, 6 charged nodes (3+, 3-),
 * central meridian keystone obstacle, multi-stage tempo concerto, and rapid lime drying.
 */
const LEVEL_7_GRAND_CUPOLA = Object.freeze({
  id: 'level-7',
  number: 7,
  roman: 'VII',
  name: 'The Grand Cupola',
  subtitle: 'Unite all 4 cupola vaults under shifting tempos and wet lime.',
  requiredSyncDuration: 4.0,
  baseBpm: 92,
  tempoSchedule: [
    {
      atTime: 9,
      bpm: 126,
      rampDuration: 1.0,
      label: 'Cupola Surge',
    },
    {
      atTime: 19,
      bpm: 82,
      rampDuration: 1.0,
      label: 'Solemn Grave',
    },
    {
      everySeconds: 10,
      startAt: 29,
      sequence: [136, 92, 126],
      rampDuration: 0.9,
      label: 'Finale Cadence',
    },
  ],
  plaster: {
    baseDryRate: 0.03,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l7-crown',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 490,
      y1: 278,
      x2: 790,
      y2: 278,
      plasterRateMultiplier: 1.18,
    },
    {
      id: 'l7-upper-span',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 375,
      y1: 368,
      x2: 905,
      y2: 368,
      plasterRateMultiplier: 1.18,
    },
    {
      id: 'l7-lower-span',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 375,
      y1: 458,
      x2: 905,
      y2: 458,
      plasterRateMultiplier: 1.18,
    },
    {
      id: 'l7-base',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 490,
      y1: 548,
      x2: 790,
      y2: 548,
      plasterRateMultiplier: 1.12,
    },
    {
      id: 'l7-col-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 375,
      y1: 368,
      x2: 375,
      y2: 458,
      plasterRateMultiplier: 1.2,
    },
    {
      id: 'l7-pier-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 490,
      y1: 278,
      x2: 490,
      y2: 548,
      plasterRateMultiplier: 1.25,
    },
    {
      id: 'l7-meridian',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 278,
      x2: 640,
      y2: 548,
      plasterRateMultiplier: 0.65,
      obstacles: [{ minT: 0.42, maxT: 0.58 }],
    },
    {
      id: 'l7-pier-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 790,
      y1: 278,
      x2: 790,
      y2: 548,
      plasterRateMultiplier: 1.25,
    },
    {
      id: 'l7-col-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 905,
      y1: 368,
      x2: 905,
      y2: 458,
      plasterRateMultiplier: 1.2,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l7-pos-crown',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l7-crown',
      t: 0.22,
      slotNumber: 1,
    },
    {
      id: 'l7-pos-upper',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l7-upper-span',
      t: 0.65,
      slotNumber: 2,
    },
    {
      id: 'l7-pos-lower',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l7-lower-span',
      t: 0.35,
      slotNumber: 3,
    },
    {
      id: 'l7-neg-west',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l7-col-west',
      t: 0.5,
      slotNumber: 4,
    },
    {
      id: 'l7-neg-east',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l7-col-east',
      t: 0.5,
      slotNumber: 5,
    },
    {
      id: 'l7-neg-base',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l7-base',
      t: 0.22,
      slotNumber: 6,
    },
  ],
  platforms: [
    {
      id: 'l7-plat-nw',
      label: 'West Cupola',
      anchorX: 274,
      anchorY: 318,
      width: 76,
      axis: 'vertical',
      amplitude: 28,
      freqRailIds: ['l7-crown'],
      phaseRailIds: ['l7-col-west'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.12,
    },
    {
      id: 'l7-plat-ne',
      label: 'East Cupola',
      anchorX: 1006,
      anchorY: 318,
      width: 76,
      axis: 'vertical',
      amplitude: 28,
      freqRailIds: ['l7-crown'],
      phaseRailIds: ['l7-col-east'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.62,
    },
    {
      id: 'l7-plat-sw',
      label: 'West Nave',
      anchorX: 156,
      anchorY: 432,
      width: 76,
      axis: 'vertical',
      amplitude: 32,
      freqRailIds: ['l7-upper-span'],
      phaseRailIds: ['l7-base'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.36,
    },
    {
      id: 'l7-plat-se',
      label: 'East Nave',
      anchorX: 1124,
      anchorY: 432,
      width: 76,
      axis: 'vertical',
      amplitude: 32,
      freqRailIds: ['l7-lower-span'],
      phaseRailIds: ['l7-pier-east', 'l7-pier-west'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.84,
    },
  ],
  tutorialCues: [],
});

/**
 * Campaign level registry spanning all 7 levels (Phases 15-21).
 */
const CAMPAIGN_LEVELS = [
  LEVEL_1_APPRENTICE_ARCH,
  LEVEL_2_NAVE_SCAFFOLDS,
  LEVEL_3_SPLIT_LANE_VAULTS,
  LEVEL_4_SHIFTING_CADENCE,
  LEVEL_5_CROSS_RAIL_LATTICE,
  LEVEL_6_RAPID_FRESCO,
  LEVEL_7_GRAND_CUPOLA,
];

function projectPointToRailSpec(px, py, rail) {
  const dx = rail.x2 - rail.x1;
  const dy = rail.y2 - rail.y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0) return Infinity;
  const t = Math.min(1, Math.max(0, ((px - rail.x1) * dx + (py - rail.y1) * dy) / lenSq));
  return Math.hypot(px - (rail.x1 + dx * t), py - (rail.y1 + dy * t));
}

function isFiniteNumber(val) {
  return typeof val === 'number' && Number.isFinite(val);
}

function validateTempoEntry(entry, idx, errors) {
  if (!entry || typeof entry !== 'object') {
    errors.push(`tempoSchedule[${idx}] must be an object.`);
    return [];
  }
  const bpms = [];
  if (entry.everySeconds !== undefined) {
    if (!isFiniteNumber(entry.everySeconds) || entry.everySeconds <= 0) {
      errors.push(`tempoSchedule[${idx}].everySeconds must be > 0.`);
    }
    if (!Array.isArray(entry.sequence) || entry.sequence.length === 0) {
      errors.push(`tempoSchedule[${idx}].sequence must be a non-empty BPM array.`);
    } else {
      entry.sequence.forEach((b, seqIdx) => {
        if (!isFiniteNumber(b) || b < MIN_BPM || b > MAX_BPM) {
          errors.push(`tempoSchedule[${idx}].sequence[${seqIdx}] must be in [${MIN_BPM}, ${MAX_BPM}].`);
        } else {
          bpms.push(b);
        }
      });
    }
  } else {
    if (!isFiniteNumber(entry.atTime) || entry.atTime < 0) {
      errors.push(`tempoSchedule[${idx}].atTime must be >= 0.`);
    }
    if (!isFiniteNumber(entry.bpm) || entry.bpm < MIN_BPM || entry.bpm > MAX_BPM) {
      errors.push(`tempoSchedule[${idx}].bpm must be in [${MIN_BPM}, ${MAX_BPM}].`);
    } else {
      bpms.push(entry.bpm);
    }
  }
  if (entry.rampDuration !== undefined && (!isFiniteNumber(entry.rampDuration) || entry.rampDuration < 0)) {
    errors.push(`tempoSchedule[${idx}].rampDuration must be >= 0.`);
  }
  return bpms;
}

/**
 * Validates a declarative level configuration object against structural, topological,
 * and gameplay safety invariants (e.g. non-colliding initial same-charge nodes).
 * @param {Object} config
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
function validateLevelConfig(config) {
  const errors = [];
  const warnings = [];

  if (!config || typeof config !== 'object') {
    return { valid: false, errors: ['Level configuration must be an object.'], warnings };
  }

  if (!config.id || typeof config.id !== 'string') {
    errors.push('Level config requires a non-empty string id.');
  }
  if (!Number.isInteger(config.number) || config.number < 1) {
    errors.push('Level config requires an integer number >= 1.');
  }
  if (!config.name || typeof config.name !== 'string') {
    errors.push('Level config requires a non-empty string name.');
  }
  if (
    config.requiredSyncDuration !== undefined &&
    (!isFiniteNumber(config.requiredSyncDuration) || config.requiredSyncDuration <= 0)
  ) {
    errors.push('requiredSyncDuration must be a positive number.');
  }

  // Metronome / Tempo checks.
  const allScheduledBpms = [];
  if (!isFiniteNumber(config.baseBpm) || config.baseBpm < MIN_BPM || config.baseBpm > MAX_BPM) {
    errors.push(`baseBpm must be between ${MIN_BPM} and ${MAX_BPM}.`);
  } else {
    allScheduledBpms.push(config.baseBpm);
  }
  if (config.tempoSchedule !== undefined) {
    if (!Array.isArray(config.tempoSchedule)) {
      errors.push('tempoSchedule must be an array.');
    } else {
      config.tempoSchedule.forEach((entry, idx) => {
        allScheduledBpms.push(...validateTempoEntry(entry, idx, errors));
      });
    }
  }

  // Plaster settings checks.
  if (!config.plaster || typeof config.plaster !== 'object') {
    errors.push('Level config requires a plaster configuration object.');
  } else {
    if (!isFiniteNumber(config.plaster.baseDryRate) || config.plaster.baseDryRate < 0 || config.plaster.baseDryRate > 0.5) {
      errors.push('plaster.baseDryRate must be in [0, 0.5].');
    }
    if (
      config.plaster.initialSaturation !== undefined &&
      (!isFiniteNumber(config.plaster.initialSaturation) ||
        config.plaster.initialSaturation < 0 ||
        config.plaster.initialSaturation >= 1)
    ) {
      errors.push('plaster.initialSaturation must be in [0, 1).');
    }
  }

  // Rails & Junctions checks.
  const seenIds = new Set();
  const railMap = new Map();

  if (!Array.isArray(config.rails) || config.rails.length === 0) {
    errors.push('Level config requires a non-empty rails array.');
  } else {
    config.rails.forEach((rail, idx) => {
      if (!rail || typeof rail !== 'object' || !rail.id) {
        errors.push(`rails[${idx}] requires an id.`);
        return;
      }
      if (seenIds.has(rail.id)) {
        errors.push(`Duplicate rail/junction id "${rail.id}".`);
        return;
      }
      seenIds.add(rail.id);

      if (!VALID_RAIL_TYPES.has(rail.type)) {
        errors.push(`rails[${idx}] ("${rail.id}") has invalid type "${rail.type}".`);
        return;
      }
      if (
        !isFiniteNumber(rail.x1) ||
        !isFiniteNumber(rail.y1) ||
        !isFiniteNumber(rail.x2) ||
        !isFiniteNumber(rail.y2)
      ) {
        errors.push(`rails[${idx}] ("${rail.id}") requires finite coordinates x1, y1, x2, y2.`);
        return;
      }
      if (
        rail.x1 < 0 ||
        rail.x2 > LOGICAL_WIDTH ||
        rail.x1 > LOGICAL_WIDTH ||
        rail.x2 < 0 ||
        rail.y1 < 0 ||
        rail.y2 > LOGICAL_HEIGHT ||
        rail.y1 > LOGICAL_HEIGHT ||
        rail.y2 < 0
      ) {
        errors.push(`rails[${idx}] ("${rail.id}") exceeds 1280x720 bounds.`);
      }

      if (rail.type === RAIL_ORIENTATION.HORIZONTAL) {
        if (Math.abs(rail.y2 - rail.y1) > EPS) {
          errors.push(`Horizontal rail "${rail.id}" must have matching y1 and y2.`);
        }
        if (Math.abs(rail.x2 - rail.x1) < 10) {
          errors.push(`Horizontal rail "${rail.id}" must have non-trivial length.`);
        }
      } else {
        if (Math.abs(rail.x2 - rail.x1) > EPS) {
          errors.push(`Vertical rail "${rail.id}" must have matching x1 and x2.`);
        }
        if (Math.abs(rail.y2 - rail.y1) < 10) {
          errors.push(`Vertical rail "${rail.id}" must have non-trivial length.`);
        }
      }

      if (
        rail.plasterRateMultiplier !== undefined &&
        (!isFiniteNumber(rail.plasterRateMultiplier) || rail.plasterRateMultiplier < 0)
      ) {
        errors.push(`rails[${idx}].plasterRateMultiplier must be >= 0.`);
      }

      if (Array.isArray(rail.obstacles)) {
        rail.obstacles.forEach((obs, oIdx) => {
          if (
            !obs ||
            !isFiniteNumber(obs.minT) ||
            !isFiniteNumber(obs.maxT) ||
            obs.minT < 0 ||
            obs.maxT > 1 ||
            obs.minT >= obs.maxT
          ) {
            errors.push(`rails[${idx}].obstacles[${oIdx}] must have 0 <= minT < maxT <= 1.`);
          }
        });
      }

      railMap.set(rail.id, rail);
    });
  }

  if (config.junctions !== undefined) {
    if (!Array.isArray(config.junctions)) {
      errors.push('junctions must be an array when provided.');
    } else {
      config.junctions.forEach((j, idx) => {
        if (!j || typeof j !== 'object' || !j.id) {
          errors.push(`junctions[${idx}] requires an id.`);
          return;
        }
        if (seenIds.has(j.id)) {
          errors.push(`Duplicate junction id "${j.id}".`);
          return;
        }
        seenIds.add(j.id);
        if (!isFiniteNumber(j.x) || !isFiniteNumber(j.y)) {
          errors.push(`junctions[${idx}] ("${j.id}") requires finite x and y.`);
        }
        if (j.openAxis !== undefined && !VALID_OPEN_AXES.has(j.openAxis)) {
          errors.push(`junctions[${idx}] ("${j.id}") has invalid openAxis "${j.openAxis}".`);
        }
      });
    }
  }

  // Initial Nodes checks.
  const nodeIds = new Set();
  let posNodeCount = 0;
  const validatedNodes = [];

  if (!Array.isArray(config.nodes) || config.nodes.length === 0) {
    errors.push('Level config requires a non-empty nodes array.');
  } else {
    config.nodes.forEach((n, idx) => {
      if (!n || typeof n !== 'object' || !n.id) {
        errors.push(`nodes[${idx}] requires an id.`);
        return;
      }
      if (nodeIds.has(n.id)) {
        errors.push(`Duplicate node id "${n.id}".`);
        return;
      }
      nodeIds.add(n.id);

      let charge;
      try {
        charge = normalizeCharge(n.charge);
      } catch (err) {
        errors.push(`nodes[${idx}] ("${n.id}"): ${err.message}`);
        return;
      }
      if (charge === NODE_CHARGE.POSITIVE) {
        posNodeCount += 1;
      }

      if (!n.railId || !railMap.has(n.railId)) {
        errors.push(`nodes[${idx}] ("${n.id}") references unknown railId "${n.railId}".`);
        return;
      }
      if (!isFiniteNumber(n.t) || n.t < 0 || n.t > 1) {
        errors.push(`nodes[${idx}] ("${n.id}") t must be in [0, 1].`);
        return;
      }

      const rail = railMap.get(n.railId);
      if (Array.isArray(rail.obstacles)) {
        const insideObstacle = rail.obstacles.some((o) => n.t >= o.minT && n.t <= o.maxT);
        if (insideObstacle) {
          errors.push(`nodes[${idx}] ("${n.id}") spawns inside a pre-hardened obstacle.`);
        }
      }

      validatedNodes.push({ ...n, charge, rail });
    });
  }

  // Verify initial node spawns do not immediately short-circuit on same rail or shared touch.
  for (let i = 0; i < validatedNodes.length; i += 1) {
    for (let j = i + 1; j < validatedNodes.length; j += 1) {
      const a = validatedNodes[i];
      const b = validatedNodes[j];
      if (a.charge !== b.charge) {
        continue;
      }
      if (a.railId === b.railId) {
        errors.push(
          `Initial short-circuit: identically charged nodes "${a.id}" and "${b.id}" share rail "${a.railId}".`
        );
        continue;
      }
      const ax = a.rail.x1 + (a.rail.x2 - a.rail.x1) * a.t;
      const ay = a.rail.y1 + (a.rail.y2 - a.rail.y1) * a.t;
      const bx = b.rail.x1 + (b.rail.x2 - b.rail.x1) * b.t;
      const by = b.rail.y1 + (b.rail.y2 - b.rail.y1) * b.t;
      if (
        projectPointToRailSpec(ax, ay, b.rail) <= 2.5 ||
        projectPointToRailSpec(bx, by, a.rail) <= 2.5
      ) {
        errors.push(
          `Initial short-circuit: identically charged nodes "${a.id}" and "${b.id}" touch at a shared junction.`
        );
      }
    }
  }

  if (posNodeCount === 0) {
    errors.push('Level requires at least one Positive (+) node to drive platform cadence.');
  }

  // Target Platforms checks.
  const platIds = new Set();
  if (!Array.isArray(config.platforms) || config.platforms.length === 0) {
    errors.push('Level config requires a non-empty platforms array.');
  } else {
    config.platforms.forEach((p, idx) => {
      if (!p || typeof p !== 'object' || !p.id) {
        errors.push(`platforms[${idx}] requires an id.`);
        return;
      }
      if (platIds.has(p.id)) {
        errors.push(`Duplicate platform id "${p.id}".`);
        return;
      }
      platIds.add(p.id);

      if (!isFiniteNumber(p.anchorX) || !isFiniteNumber(p.anchorY)) {
        errors.push(`platforms[${idx}] ("${p.id}") requires finite anchorX and anchorY.`);
      }

      const minBpm = p.minBpm ?? 50;
      const maxBpm = p.maxBpm ?? 140;
      if (!isFiniteNumber(minBpm) || !isFiniteNumber(maxBpm) || minBpm >= maxBpm) {
        errors.push(`platforms[${idx}] ("${p.id}") requires minBpm < maxBpm.`);
      } else {
        for (const targetBpm of allScheduledBpms) {
          if (targetBpm < minBpm || targetBpm > maxBpm) {
            warnings.push(
              `Platform "${p.id}" range [${minBpm}, ${maxBpm}] does not cover tempo ${targetBpm} BPM.`
            );
          }
        }
      }

      const freqIds = Array.isArray(p.freqRailIds)
        ? p.freqRailIds
        : Array.isArray(p.coupledRailIds)
          ? p.coupledRailIds
          : [];
      const phaseIds = Array.isArray(p.phaseRailIds)
        ? p.phaseRailIds
        : Array.isArray(p.coupledRailIds)
          ? p.coupledRailIds
          : [];

      if (freqIds.length === 0) {
        errors.push(`platforms[${idx}] ("${p.id}") must specify freqRailIds or coupledRailIds.`);
      }

      for (const rId of [...freqIds, ...phaseIds]) {
        if (!railMap.has(rId)) {
          errors.push(`platforms[${idx}] ("${p.id}") references unknown rail "${rId}".`);
        }
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Throws an Error with detailed validation failures if config is invalid.
 * @param {Object} config
 * @returns {Object} The validated config.
 */
function assertValidLevelConfig(config) {
  const result = validateLevelConfig(config);
  if (!result.valid) {
    throw new Error(
      `Invalid level configuration "${config?.id || 'unknown'}":\n- ${result.errors.join('\n- ')}`
    );
  }
  return config;
}

/**
 * Validates and instantiates live RailNetwork, ChargedNode[], ScaffoldPlatform[],
 * metronome settings, and plaster configuration from a declarative level config.
 * @param {Object} config
 */
function loadLevel(config) {
  assertValidLevelConfig(config);

  const segments = [
    ...config.rails.map((r) => ({ ...r })),
    ...(Array.isArray(config.junctions)
      ? config.junctions.map((j) => ({ ...j, type: RAIL_ORIENTATION.JUNCTION }))
      : []),
  ];

  const railNetwork = new RailNetwork({
    segments,
    autoJunctions: config.autoJunctions !== false,
  });

  const nodes = config.nodes.map(
    (n, idx) =>
      new ChargedNode({
        id: n.id,
        charge: n.charge,
        railId: n.railId,
        t: n.t,
        slotNumber: typeof n.slotNumber === 'number' ? n.slotNumber : idx + 1,
        railNetwork,
      })
  );

  const platforms = config.platforms.map((p) => new ScaffoldPlatform({ ...p }));
  const roman = config.roman || toRomanNumeral(config.number);

  return {
    config,
    meta: {
      id: config.id,
      number: config.number,
      roman,
      name: config.name,
      title: config.title || `Level ${roman} · ${config.name}`,
      subtitle: config.subtitle || '',
      requiredSyncDuration: config.requiredSyncDuration ?? 3.5,
    },
    railNetwork,
    nodes,
    platforms,
    metronomeConfig: {
      bpm: config.baseBpm,
      tempoSchedule: Array.isArray(config.tempoSchedule) ? [...config.tempoSchedule] : [],
    },
    plasterConfig: {
      baseDryRate: config.plaster.baseDryRate,
      initialSaturation: config.plaster.initialSaturation ?? 0,
    },
    tutorialCues: Array.isArray(config.tutorialCues) ? [...config.tutorialCues] : [],
  };
}

/**
 * Retrieves a campaign level configuration by 0-based index, or falls back to DEFAULT_WORKSHOP_LEVEL.
 * @param {number} levelIndex
 * @returns {Object}
 */
function getLevelConfig(levelIndex = 0) {
  if (CAMPAIGN_LEVELS.length > 0) {
    const clamped = Math.min(CAMPAIGN_LEVELS.length - 1, Math.max(0, levelIndex));
    return CAMPAIGN_LEVELS[clamped];
  }
  return DEFAULT_WORKSHOP_LEVEL;
}

    return { toRomanNumeral, DEFAULT_WORKSHOP_LEVEL, LEVEL_1_APPRENTICE_ARCH, LEVEL_2_NAVE_SCAFFOLDS, LEVEL_3_SPLIT_LANE_VAULTS, LEVEL_4_SHIFTING_CADENCE, LEVEL_5_CROSS_RAIL_LATTICE, LEVEL_6_RAPID_FRESCO, LEVEL_7_GRAND_CUPOLA, CAMPAIGN_LEVELS, validateLevelConfig, assertValidLevelConfig, loadLevel, getLevelConfig };
  })();

  __mods['src/render/stageRenderer.js'] = (function () {
const { LOGICAL_HEIGHT, LOGICAL_WIDTH } = __mods['src/core/viewport.js'];
const { renderWorkshopHud } = __mods['src/ui/hudRenderer.js'];
const { BackgroundRenderer } = __mods['src/render/backgroundRenderer.js'];

let fallbackBackgroundRenderer = null;

function getBackgroundRenderer(renderer) {
  if (renderer) {
    return renderer;
  }
  if (!fallbackBackgroundRenderer) {
    fallbackBackgroundRenderer = new BackgroundRenderer();
  }
  return fallbackBackgroundRenderer;
}

const PALETTE = Object.freeze({
  parchmentCenter: '#f3e7cf',
  parchmentMid: '#e6d3af',
  parchmentEdge: '#cfb386',
  inkDark: '#2a1f15',
  inkMuted: 'rgba(44, 32, 21, 0.62)',
  sinopia: 'rgba(164, 74, 50, 0.16)',
  sepiaLine: 'rgba(58, 43, 29, 0.15)',
  goldLeaf: '#c9983f',
  goldBright: '#e8c474',
  slateAccent: '#252d39',
  slateDeep: '#181e27',
  terracotta: '#a64832',
  cobalt: '#2f5d80',
});

/**
 * Formats seconds as MM:SS.d for workshop HUD timers.
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatElapsedClock(totalSeconds) {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * Traces a chamfered Renaissance rectangular path centered at (cx, cy).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} width
 * @param {number} height
 * @param {number} cut
 */
function traceChamferRect(ctx, cx, cy, width, height, cut = 14) {
  const x0 = cx - width * 0.5;
  const y0 = cy - height * 0.5;
  const x1 = cx + width * 0.5;
  const y1 = cy + height * 0.5;
  const c = Math.max(2, Math.min(cut, width * 0.25, height * 0.25));

  ctx.beginPath();
  ctx.moveTo(x0 + c, y0);
  ctx.lineTo(x1 - c, y0);
  ctx.lineTo(x1, y0 + c);
  ctx.lineTo(x1, y1 - c);
  ctx.lineTo(x1 - c, y1);
  ctx.lineTo(x0 + c, y1);
  ctx.lineTo(x0, y1 - c);
  ctx.lineTo(x0, y0 + c);
  ctx.closePath();
}

/**
 * Draws a Renaissance cartouche panel centered at (cx, cy).
 */
function drawChamferPlaque(
  ctx,
  {
    cx,
    cy,
    width,
    height,
    cut = 16,
    fill = 'rgba(243, 231, 207, 0.95)',
    borderColor = PALETTE.slateAccent,
    accentColor = PALETTE.goldLeaf,
  }
) {
  ctx.save();
  ctx.shadowColor = 'rgba(16, 19, 24, 0.28)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = fill;
  traceChamferRect(ctx, cx, cy, width, height, cut);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  traceChamferRect(ctx, cx, cy, width, height, cut);
  ctx.stroke();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, cx, cy, width - 12, height - 12, Math.max(4, cut - 4));
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders an interactive Renaissance button from a { x, y, w, h, label, variant } spec.
 */
function drawCanvasButton(ctx, button, isHovered = false) {
  const { x, y, w, h, label, variant = 'primary' } = button;
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  let fill = isHovered ? '#313c4b' : PALETTE.slateAccent;
  let border = isHovered ? PALETTE.goldBright : PALETTE.goldLeaf;
  let textColor = '#f5ead4';

  if (variant === 'secondary') {
    fill = isHovered ? 'rgba(222, 196, 154, 0.98)' : 'rgba(235, 217, 184, 0.94)';
    border = isHovered ? PALETTE.inkDark : PALETTE.slateAccent;
    textColor = PALETTE.inkDark;
  } else if (variant === 'danger') {
    fill = isHovered ? '#b9543c' : PALETTE.terracotta;
    border = isHovered ? PALETTE.goldBright : '#e4c291';
    textColor = '#fbf3e4';
  }

  ctx.save();
  if (isHovered) {
    ctx.shadowColor = 'rgba(201, 152, 63, 0.35)';
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = fill;
  traceChamferRect(ctx, cx, cy, w, h, 8);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = border;
  ctx.lineWidth = isHovered ? 2 : 1.5;
  traceChamferRect(ctx, cx, cy, w, h, 8);
  ctx.stroke();

  ctx.fillStyle = textColor;
  const fontSize = h <= 34 || w <= 165 ? 11.5 : 14;
  ctx.font = `600 ${fontSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 0.5, Math.max(40, w - 12));
  ctx.restore();
}

/**
 * Draws a centered brass-trimmed dark-slate nameplate along the lower scaffold beam.
 */
function drawFooterPlate(ctx, text, y = 660) {
  ctx.save();
  ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  const metrics = ctx.measureText ? ctx.measureText(text) : { width: text.length * 7 };
  const plateW = Math.max(260, Math.ceil(metrics.width + 44));
  const cx = LOGICAL_WIDTH * 0.5;

  ctx.fillStyle = 'rgba(24, 30, 39, 0.92)';
  traceChamferRect(ctx, cx, y, plateW, 28, 7);
  ctx.fill();

  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.1;
  traceChamferRect(ctx, cx, y, plateW, 28, 7);
  ctx.stroke();

  ctx.fillStyle = '#efe0c2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 0.5);
  ctx.restore();
}

/**
 * Draws the shared procedural Renaissance dome, stonework, timber scaffold, and ambient lighting.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} elapsed
 * @param {{ dpr?: number, washAlpha?: number, backgroundRenderer?: BackgroundRenderer }} [options]
 */
function drawAtelierBackdrop(ctx, elapsed = 0, options = {}) {
  const { dpr = 1, washAlpha = 0, backgroundRenderer = null } = options;
  const renderer = getBackgroundRenderer(backgroundRenderer);
  renderer.render(ctx, elapsed, { dpr, washAlpha });
}

function drawOrnamentalDivider(ctx, cx, y, halfWidth = 170) {
  ctx.save();
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfWidth, y);
  ctx.lineTo(cx - 14, y);
  ctx.moveTo(cx + 14, y);
  ctx.lineTo(cx + halfWidth, y);
  ctx.stroke();

  ctx.fillStyle = PALETTE.goldLeaf;
  ctx.beginPath();
  ctx.moveTo(cx, y - 6);
  ctx.lineTo(cx + 6, y);
  ctx.lineTo(cx, y + 6);
  ctx.lineTo(cx - 6, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderTitleScreen(
  ctx,
  {
    elapsed = 0,
    dpr = 1,
    buttons = [],
    hoveredButtonId = null,
    backgroundRenderer = null,
    campaignSummary = null,
  }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.08, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 296;

  drawTitleAtelierIllustration(ctx, cx, cy, elapsed);

  drawChamferPlaque(ctx, { cx, cy, width: 620, height: 274, cut: 18 });

  // Pendulum emblem inside title cartouche.
  const swing = Math.sin(elapsed * 2.2) * 0.36;
  const pivotX = cx;
  const pivotY = cy - 64;
  const armLen = 32;
  const tipX = pivotX + Math.sin(swing) * armLen;
  const tipY = pivotY - Math.cos(swing) * armLen;

  ctx.save();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 102);
  ctx.lineTo(cx - 17, cy - 62);
  ctx.lineTo(cx + 17, cy - 62);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  ctx.fillStyle = PALETTE.goldBright;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 40px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO METRONOME', cx, cy - 16);

  drawOrnamentalDivider(ctx, cx, cy + 14, 210);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 13.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('G1679  ·  RENAISSANCE DOME ATELIER', cx, cy + 38);

  // Three concise pill rules along the lower cartouche frieze.
  const rules = [
    { label: 'SEPARATE  +  &  -  SAME CHARGES', color: '#9c6c22' },
    { label: 'MATCH  PENDULUM  CADENCE', color: PALETTE.slateAccent },
    { label: 'WIPE  WET  LIME  PLASTER', color: PALETTE.terracotta },
  ];
  const chipW = 180;
  const chipGap = 12;
  const startChipX = cx - chipW - chipGap;
  for (let i = 0; i < rules.length; i += 1) {
    const rcx = startChipX + i * (chipW + chipGap);
    const rcy = cy + 72;
    ctx.fillStyle = 'rgba(37, 45, 57, 0.08)';
    traceChamferRect(ctx, rcx, rcy, chipW, 24, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 43, 29, 0.24)';
    ctx.lineWidth = 1;
    traceChamferRect(ctx, rcx, rcy, chipW, 24, 6);
    ctx.stroke();

    ctx.fillStyle = rules[i].color;
    ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(rules[i].label, rcx, rcy + 0.5);
  }

  // Campaign progress badge inside cartouche footer.
  if (campaignSummary) {
    const { totalStars = 0, maxStars = 21, completedCount = 0, totalLevels = 7 } = campaignSummary;
    const summaryText =
      completedCount > 0 || totalStars > 0
        ? `CAMPAIGN PROGRESS  ·  ${completedCount} / ${totalLevels} VAULTS  ·  ${totalStars} / ${maxStars} STARS`
        : 'SEVEN DOME VAULTS  ·  APPRENTICE TO GRAND CUPOLA';
    ctx.fillStyle = completedCount > 0 ? '#7d5717' : 'rgba(44, 32, 21, 0.58)';
    ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(summaryText, cx, cy + 106);
  }
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(44, 32, 21, 0.72)';
  ctx.font = '600 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('ENTER / SPACE: START CAMPAIGN   ·   D / L: DOME MAP', cx, 594);
  ctx.restore();

  drawFooterPlate(ctx, `1280 × 720 LOGICAL STAGE  ·  DPR ${dpr.toFixed(2)}×`);
}

function drawTitleAtelierIllustration(ctx, cx, cy, elapsed) {
  ctx.save();

  // Outer engraved dome compass rings behind cartouche.
  ctx.strokeStyle = 'rgba(37, 45, 57, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 238, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(201, 152, 63, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  // Brass astrolabe radial degree ticks.
  ctx.strokeStyle = 'rgba(130, 96, 40, 0.36)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = 224;
    const r1 = i % 3 === 0 ? 246 : 234;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Symmetrical flanking brass rail miniatures & charged mosaic nodes.
  const leftRailX0 = 108;
  const leftRailX1 = 304;
  const rightRailX0 = 976;
  const rightRailX1 = 1172;
  const railY = 300;
  const osc = Math.sin(elapsed * 1.45);

  for (const [x0, x1] of [
    [leftRailX0, leftRailX1],
    [rightRailX0, rightRailX1],
  ]) {
    ctx.fillStyle = 'rgba(42, 31, 21, 0.35)';
    ctx.fillRect(x0, railY - 6, x1 - x0, 12);
    ctx.strokeStyle = PALETTE.goldLeaf;
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, railY - 6, x1 - x0, 12);
  }

  // Left + Sun-Gold mosaic node & right - Lapis-Cobalt mosaic node gently cruising their rails.
  const posX = (leftRailX0 + leftRailX1) * 0.5 + osc * 52;
  const negX = (rightRailX0 + rightRailX1) * 0.5 - osc * 52;

  drawIllustrationNode(ctx, posX, railY, '+', '#e8b64c', '#fff4cc', '#70490f');
  drawIllustrationNode(ctx, negX, railY, '-', '#3a75a6', '#d6ecff', '#16324c');

  // Suspended flanking timber scaffold miniature platforms hanging beside the cupola.
  const swingWave = Math.sin(elapsed * 2.1) * 18;
  drawIllustrationPlatform(ctx, 206, 420 + swingWave, '48 BPM');
  drawIllustrationPlatform(ctx, 1074, 420 - swingWave, 'SYNC');

  ctx.restore();
}

function drawIllustrationNode(ctx, x, y, symbol, fill, core, stroke) {
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 28);
  halo.addColorStop(0, symbol === '+' ? 'rgba(244, 198, 86, 0.45)' : 'rgba(66, 134, 196, 0.45)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (symbol === '+') {
    ctx.arc(x, y, 16, 0, Math.PI * 2);
  } else {
    const r = 15.5;
    const cut = 6.5;
    ctx.moveTo(x - r + cut, y - r);
    ctx.lineTo(x + r - cut, y - r);
    ctx.lineTo(x + r, y - r + cut);
    ctx.lineTo(x + r, y + r - cut);
    ctx.lineTo(x + r - cut, y + r);
    ctx.lineTo(x - r + cut, y + r);
    ctx.lineTo(x - r, y + r - cut);
    ctx.lineTo(x - r, y - r + cut);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = core;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + 6, y);
  if (symbol === '+') {
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x, y + 6);
  }
  ctx.stroke();
  ctx.restore();
}

function drawIllustrationPlatform(ctx, cx, cy, caption) {
  ctx.save();
  ctx.strokeStyle = 'rgba(184, 146, 86, 0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 26, 316);
  ctx.lineTo(cx - 26, cy - 8);
  ctx.moveTo(cx + 26, 316);
  ctx.lineTo(cx + 26, cy - 8);
  ctx.stroke();

  ctx.fillStyle = '#734826';
  ctx.strokeStyle = '#26170c';
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - 38, cy - 8, 76, 15);
  ctx.strokeRect(cx - 38, cy - 8, 76, 15);

  ctx.fillStyle = 'rgba(24, 30, 39, 0.85)';
  ctx.fillRect(cx - 30, cy + 16, 60, 18);
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 30, cy + 16, 60, 18);

  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(caption, cx, cy + 25.5);
  ctx.restore();
}

/**
 * Draws a symmetric 5-point vector star centered at (cx, cy).
 */
function drawStarGlyph(ctx, cx, cy, outerR = 10, filled = true) {
  const innerR = outerR * 0.44;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI * 0.5 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();

  if (filled) {
    ctx.fillStyle = '#f1c75b';
    ctx.fill();
    ctx.strokeStyle = '#6c4912';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(42, 31, 21, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 31, 21, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPadlockGlyph(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.strokeStyle = 'rgba(58, 43, 29, 0.68)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -3, 4.5, Math.PI, 0);
  ctx.stroke();

  ctx.fillStyle = 'rgba(58, 43, 29, 0.72)';
  ctx.fillRect(-6, -2, 12, 10);
  ctx.fillStyle = PALETTE.parchmentMid;
  ctx.beginPath();
  ctx.arc(0, 3, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const DOME_MAP_LAYOUT = Object.freeze([
  { index: 0, cx: 245, cy: 500, w: 206, h: 90 },
  { index: 1, cx: 640, cy: 500, w: 206, h: 90 },
  { index: 2, cx: 1035, cy: 500, w: 206, h: 90 },
  { index: 3, cx: 345, cy: 368, w: 206, h: 90 },
  { index: 4, cx: 640, cy: 368, w: 206, h: 90 },
  { index: 5, cx: 935, cy: 368, w: 206, h: 90 },
  { index: 6, cx: 640, cy: 224, w: 244, h: 98 },
]);

/**
 * Renders the 7-level Renaissance Dome Elevation Selector with unlock status, stars, and best times.
 */
function renderLevelSelectScreen(
  ctx,
  {
    elapsed = 0,
    dpr = 1,
    levels = [],
    progression = null,
    summary = null,
    focusedIndex = 0,
    buttons = [],
    hoveredButtonId = null,
    backgroundRenderer = null,
  }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.14, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;

  // Dome map header plaque.
  drawChamferPlaque(ctx, { cx, cy: 84, width: 620, height: 74, cut: 14 });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 28px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('GRAND CUPOLA DOME MAP', cx, 72);

  const totalStars = summary?.totalStars ?? 0;
  const maxStars = summary?.maxStars ?? 21;
  const completed = summary?.completedCount ?? 0;
  ctx.fillStyle = '#7d5717';
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${totalStars} / ${maxStars} STARS   ·   ${completed} / ${levels.length || 7} VAULTS PRESERVED`,
    cx,
    102
  );
  ctx.restore();

  // Architectural cupola silhouette arch & sequential progression ribs behind the 7 medallions.
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 96, 40, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(205, 520);
  ctx.quadraticCurveTo(320, 224, 640, 200);
  ctx.quadraticCurveTo(960, 224, 1075, 520);
  ctx.stroke();

  const ribConnections = [
    [0, 1],
    [1, 2],
    [0, 3],
    [1, 4],
    [2, 5],
    [3, 4],
    [4, 5],
    [3, 6],
    [4, 6],
    [5, 6],
  ];
  for (const [aIdx, bIdx] of ribConnections) {
    const a = DOME_MAP_LAYOUT[aIdx];
    const b = DOME_MAP_LAYOUT[bIdx];
    const bothUnlocked =
      progression && progression.isLevelUnlocked(aIdx) && progression.isLevelUnlocked(bIdx);
    ctx.strokeStyle = bothUnlocked ? 'rgba(201, 152, 63, 0.65)' : 'rgba(58, 43, 29, 0.24)';
    ctx.lineWidth = bothUnlocked ? 3.2 : 2;
    ctx.beginPath();
    ctx.moveTo(a.cx, a.cy);
    ctx.lineTo(b.cx, b.cy);
    ctx.stroke();
  }
  ctx.restore();

  // Render the 7 interactive Dome Vault medallions.
  for (let i = 0; i < DOME_MAP_LAYOUT.length; i += 1) {
    const slot = DOME_MAP_LAYOUT[i];
    const levelCfg = levels[i];
    if (!levelCfg) continue;

    const btnId = `select-level-${i + 1}`;
    const isUnlocked = progression ? progression.isLevelUnlocked(i) : true;
    const record = progression
      ? progression.getLevelRecord(levelCfg.id)
      : { completed: false, bestTime: null, stars: 0 };
    const isHovered = hoveredButtonId === btnId;
    const isFocused = focusedIndex === i;

    const fill = !isUnlocked
      ? 'rgba(204, 190, 164, 0.88)'
      : record.completed
        ? isHovered
          ? 'rgba(250, 240, 218, 0.99)'
          : 'rgba(244, 232, 206, 0.96)'
        : isHovered
          ? 'rgba(249, 237, 212, 0.98)'
          : 'rgba(238, 224, 195, 0.95)';
    const borderColor = !isUnlocked
      ? 'rgba(62, 54, 46, 0.55)'
      : isHovered || isFocused
        ? PALETTE.goldLeaf
        : PALETTE.slateAccent;
    const accentColor = !isUnlocked
      ? 'rgba(92, 82, 70, 0.35)'
      : record.completed
        ? '#459664'
        : PALETTE.goldLeaf;

    drawChamferPlaque(ctx, {
      cx: slot.cx,
      cy: slot.cy,
      width: slot.w,
      height: slot.h,
      cut: i === 6 ? 15 : 12,
      fill,
      borderColor,
      accentColor,
    });

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Roman numeral.
    ctx.fillStyle = isUnlocked ? PALETTE.inkDark : 'rgba(58, 43, 29, 0.55)';
    ctx.font =
      i === 6
        ? '700 13.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif'
        : '700 12.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText(`${levelCfg.roman || i + 1} · ${levelCfg.name}`, slot.cx, slot.cy - slot.h * 0.27);

    // Middle row: 3 vector stars or lock emblem.
    if (isUnlocked) {
      const starSpacing = 22;
      for (let s = 0; s < 3; s += 1) {
        drawStarGlyph(
          ctx,
          slot.cx + (s - 1) * starSpacing,
          slot.cy + 1,
          8.5,
          s < record.stars
        );
      }
    } else {
      drawPadlockGlyph(ctx, slot.cx, slot.cy + 1, 1);
    }

    // Footer status strip inside card.
    const footerY = slot.cy + slot.h * 0.29;
    if (!isUnlocked) {
      ctx.fillStyle = 'rgba(58, 43, 29, 0.56)';
      ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText('LOCKED · COMPLETE PRIOR', slot.cx, footerY);
    } else if (record.completed && record.bestTime !== null) {
      ctx.fillStyle = '#265c3b';
      ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText(`BEST ${formatElapsedClock(record.bestTime)}  ·  ${levelCfg.baseBpm} BPM`, slot.cx, footerY);
    } else {
      ctx.fillStyle = '#8b5c1a';
      ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `READY  ·  ${levelCfg.baseBpm} BPM  ·  ${levelCfg.platforms?.length || 1} PLAT`,
        slot.cx,
        footerY
      );
    }
    ctx.restore();
  }

  for (const button of buttons) {
    if (button.visible !== false) {
      drawCanvasButton(ctx, button, button.id === hoveredButtonId);
    }
  }

  drawFooterPlate(ctx, 'CLICK VAULT OR PRESS 1-7 TO ENTER   ·   ARROWS + ENTER   ·   ESC: TITLE');
}

function renderLevelIntroScreen(
  ctx,
  {
    elapsed = 0,
    dpr = 1,
    levelTitle = '',
    levelSubtitle = '',
    progress = 0,
    isRetry = false,
    tutorialDemo = null,
    buttons = [],
    hoveredButtonId = null,
    backgroundRenderer = null,
  }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.14, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;

  if (isRetry || !tutorialDemo) {
    const cy = 345;
    drawChamferPlaque(ctx, { cx, cy, width: 580, height: 264, cut: 18 });

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = PALETTE.terracotta;
    ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('RESETTING DOME SCAFFOLD', cx, cy - 82);

    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText(levelTitle, cx, cy - 40);

    drawOrnamentalDivider(ctx, cx, cy - 10, 175);

    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = '500 16px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText(levelSubtitle, cx, cy + 20);

    const barW = 360;
    const barH = 10;
    const barX = cx - barW * 0.5;
    const barY = cy + 52;
    ctx.fillStyle = 'rgba(37, 45, 57, 0.16)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = PALETTE.goldLeaf;
    ctx.fillRect(barX, barY, barW * Math.min(1, Math.max(0, progress)), barH);
    ctx.strokeStyle = PALETTE.slateAccent;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.restore();

    for (const button of buttons) {
      drawCanvasButton(ctx, button, button.id === hoveredButtonId);
    }
    return;
  }

  // Full per-level Interactive Motion Video Tutorial & Instructions Modal (1064 x 554).
  const modalCy = 348;
  drawChamferPlaque(ctx, { cx, cy: modalCy, width: 1064, height: 554, cut: 18 });

  const briefing = tutorialDemo.getBriefingCopy();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Header band.
  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(briefing.eyebrow, cx, 92);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 28px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(levelTitle, cx, 120);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '500 13.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(levelSubtitle, cx, 146);

  drawOrnamentalDivider(ctx, cx, 160, 460);
  ctx.restore();

  // Left Column: Live Interactive Motion Video Simulator + Demo Controls caption.
  tutorialDemo.render(ctx);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tutorialDemo.mode === 'interactive' ? '#265c3b' : 'rgba(44, 32, 21, 0.72)';
  ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    tutorialDemo.mode === 'interactive'
      ? 'SANDBOX LIVE — DRAG ANY + / - TILE ABOVE OR CLICK WATCH TO RESUME DEMO'
      : 'INTERACTIVE MOTION GUIDE — CLICK OR DRAG ANY TILE ABOVE TO TRY YOURSELF!',
    402,
    502
  );

  // Right Column: Level Objectives, Step-by-Step Instructions, Hazard Watch & Controls Card.
  const panelX = 678;
  const panelW = 454;
  const panelCx = panelX + panelW * 0.5;

  // Stage Specs Card.
  ctx.fillStyle = PALETTE.slateDeep;
  traceChamferRect(ctx, panelCx, 192, panelW, 44, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, panelCx, 192, panelW, 44, 8);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('STAGE CONFIGURATION', panelCx, 181);
  ctx.fillStyle = '#f5ead4';
  ctx.font = '600 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(briefing.objective, panelCx, 202);

  // Step-by-step Instructions Card.
  ctx.fillStyle = 'rgba(37, 45, 57, 0.08)';
  traceChamferRect(ctx, panelCx, 316, panelW, 184, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58, 43, 29, 0.28)';
  ctx.lineWidth = 1.1;
  traceChamferRect(ctx, panelCx, 316, panelW, 184, 10);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('HOW TO PLAY THIS LEVEL', panelX + 16, 240);

  let cursorY = 264;
  for (const stepText of briefing.instructions) {
    const lines = wrapCanvasLines(ctx, stepText, panelW - 36).slice(0, 2);
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '600 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    for (const line of lines) {
      ctx.fillText(line, panelX + 16, cursorY);
      cursorY += 17;
    }
    cursorY += 9;
  }

  // Hazard Callout Card.
  ctx.fillStyle = 'rgba(166, 72, 50, 0.14)';
  traceChamferRect(ctx, panelCx, 446, panelW, 56, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.terracotta;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, panelCx, 446, panelW, 56, 8);
  ctx.stroke();

  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('FAILURE HAZARD WATCH', panelX + 14, 430);

  ctx.fillStyle = '#4c1e14';
  ctx.font = '600 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  const hazardLines = wrapCanvasLines(ctx, briefing.hazard, panelW - 28).slice(0, 2);
  hazardLines.forEach((line, idx) => {
    ctx.fillText(line, panelX + 14, 448 + idx * 15);
  });

  // Controls strip below hazard card.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(briefing.controls, panelCx, 498);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }

  drawFooterPlate(ctx, 'ENTER / SPACE: START LEVEL   ·   DRAG VIDEO TILES TO PRACTICE   ·   H: REPLAY GUIDE IN-GAME');
}

function renderPlayingStage(
  ctx,
  {
    elapsed,
    dpr = 1,
    levelNumber = 1,
    totalLevels = 7,
    levelName = "Apprentice's Arch",
    levelTitle = '',
    playTime,
    buttons,
    hoveredButtonId,
    backgroundRenderer = null,
    metronome = null,
    platforms = [],
    railNetwork = null,
    plasterSystem = null,
    nodes = [],
    chargeHazard = null,
    particles = null,
    tutorialGuide = null,
    stageSyncProgress = null,
  }
) {
  const hazardShake = chargeHazard ? chargeHazard.getShakeOffset() : { x: 0, y: 0 };
  const particleShake = particles ? particles.getShakeOffset() : { x: 0, y: 0 };
  const shakeX = Math.abs(particleShake.x) > Math.abs(hazardShake.x) ? particleShake.x : hazardShake.x;
  const shakeY = Math.abs(particleShake.y) > Math.abs(hazardShake.y) ? particleShake.y : hazardShake.y;

  ctx.save();
  if (shakeX !== 0 || shakeY !== 0) {
    ctx.translate(shakeX, shakeY);
  }

  drawAtelierBackdrop(ctx, elapsed, { dpr, backgroundRenderer });

  if (metronome) {
    metronome.render(ctx);
  }

  if (Array.isArray(platforms) && platforms.length > 0) {
    for (const platform of platforms) {
      platform.render(ctx, metronome);
    }
  }

  if (railNetwork) {
    railNetwork.render(ctx, dpr);
  }

  if (plasterSystem && railNetwork) {
    plasterSystem.render(ctx, railNetwork, elapsed);
  }

  if (tutorialGuide) {
    tutorialGuide.render(ctx, { railNetwork, nodes, platforms, elapsed });
  }

  if (chargeHazard) {
    chargeHazard.renderWarnings(ctx, elapsed);
  }

  if (Array.isArray(nodes) && nodes.length > 0) {
    const orderedNodes = [...nodes].sort((a, b) => {
      const aActive = a.isShortCircuited ? 3 : a.isDragging ? 2 : a.isHovered ? 1 : 0;
      const bActive = b.isShortCircuited ? 3 : b.isDragging ? 2 : b.isHovered ? 1 : 0;
      return aActive - bActive;
    });
    for (const node of orderedNodes) {
      node.render(ctx, elapsed);
    }
  }

  if (chargeHazard) {
    chargeHazard.renderDischarge(ctx, elapsed);
  }

  if (particles) {
    particles.render(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  ctx.restore();

  const resolvedName =
    levelName || String(levelTitle).replace(/^level\s+[ivx0-9]+\s*·\s*/i, '');

  renderWorkshopHud(ctx, {
    levelNumber,
    totalLevels,
    levelName: resolvedName,
    playTime,
    metronome,
    platforms,
    plasterSystem,
    stageSyncProgress,
  });

  drawFooterPlate(
    ctx,
    'DRAG OR WASD / ARROWS: SLIDE   ·   TAB / 1-6: SELECT   ·   M: MUTE   ·   P: PAUSE   ·   R: RESTART'
  );

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

function drawScrimOverlay(ctx, tint = 'rgba(16, 19, 24, 0.62)') {
  ctx.save();
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.restore();
}

function renderPauseOverlay(ctx, { playTime, buttons, hoveredButtonId }) {
  drawScrimOverlay(ctx, 'rgba(16, 20, 27, 0.64)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 365;
  drawChamferPlaque(ctx, { cx, cy, width: 460, height: 392, cut: 18 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('SIMULATION SUSPENDED', cx, cy - 148);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('PAUSED', cx, cy - 110);

  drawOrnamentalDivider(ctx, cx, cy - 78, 130);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 14px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`FROZEN AT ${formatElapsedClock(playTime)}`, cx, cy - 50);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

function wrapCanvasLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    const width = ctx.measureText ? ctx.measureText(candidate).width : candidate.length * 7;
    if (width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawDiagnosticEmblem(ctx, cx, cy, kind) {
  ctx.save();
  ctx.fillStyle = kind === 'shortCircuit' ? 'rgba(232, 182, 76, 0.16)' : 'rgba(166, 72, 50, 0.22)';
  ctx.strokeStyle = kind === 'shortCircuit' ? PALETTE.goldBright : '#e57b63';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (kind === 'shortCircuit') {
    // Stylized spark bolt.
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.moveTo(cx + 3, cy - 13);
    ctx.lineTo(cx - 7, cy + 1);
    ctx.lineTo(cx + 1, cy + 1);
    ctx.lineTo(cx - 3, cy + 13);
    ctx.lineTo(cx + 8, cy - 2);
    ctx.lineTo(cx, cy - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Stylized cracked lime stone hexagon/diamond.
    ctx.fillStyle = '#d4c3a3';
    ctx.strokeStyle = '#5a432b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 13);
    ctx.lineTo(cx + 12, cy - 3);
    ctx.lineTo(cx + 8, cy + 11);
    ctx.lineTo(cx - 8, cy + 11);
    ctx.lineTo(cx - 12, cy - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#732919';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 9);
    ctx.lineTo(cx + 2, cy - 1);
    ctx.lineTo(cx - 2, cy + 4);
    ctx.lineTo(cx + 4, cy + 10);
    ctx.stroke();
  }
  ctx.restore();
}

function renderLevelClearOverlay(
  ctx,
  {
    levelTitle = '',
    playTime = 0,
    clearResult = null,
    buttons = [],
    hoveredButtonId = null,
  }
) {
  drawScrimOverlay(ctx, 'rgba(26, 22, 14, 0.58)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 352;
  drawChamferPlaque(ctx, { cx, cy, width: 560, height: 404, cut: 18 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.goldLeaf;
  ctx.font = '700 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('CADENCE SYNCHRONIZED  ·  STAGE DIAGNOSTIC', cx, cy - 164);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO PRESERVED', cx, cy - 128);

  drawOrnamentalDivider(ctx, cx, cy - 98, 175);

  const earnedStars = clearResult?.earnedStars ?? 3;
  for (let s = 0; s < 3; s += 1) {
    drawStarGlyph(ctx, cx + (s - 1) * 36, cy - 68, 14, s < earnedStars);
  }

  // Engraved slate diagnostic telemetry strip.
  const panelW = 496;
  const panelH = 62;
  const panelCy = cy - 14;
  ctx.fillStyle = PALETTE.slateDeep;
  traceChamferRect(ctx, cx, panelCy, panelW, panelH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, cx, panelCy, panelW, panelH, 10);
  ctx.stroke();

  for (const divX of [cx - 82, cx + 82]) {
    ctx.strokeStyle = 'rgba(201, 152, 63, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(divX, panelCy - 20);
    ctx.lineTo(divX, panelCy + 20);
    ctx.stroke();
  }

  const moisturePct = clearResult?.moisturePreservedPct ?? 100;
  const bestTimeVal = clearResult?.bestTime ?? playTime;
  const finalBpm = clearResult?.finalBpm ?? 80;
  const timeTag = clearResult?.isNewBestTime ? 'NEW RECORD!' : 'CLEAR TIME';

  const cols = [
    {
      x: cx - 164,
      label: timeTag,
      labelColor: clearResult?.isNewBestTime ? '#79db98' : '#b7a88b',
      value: formatElapsedClock(playTime),
      valueColor: '#f5ead4',
    },
    {
      x: cx,
      label: 'LIME MOISTURE',
      labelColor: '#b7a88b',
      value: `${moisturePct}% SAFE`,
      valueColor: moisturePct >= 40 ? '#79db98' : '#f0cb72',
    },
    {
      x: cx + 164,
      label: `BEST  (${finalBpm} BPM)`,
      labelColor: '#b7a88b',
      value: formatElapsedClock(bestTimeVal),
      valueColor: '#f0cb72',
    },
  ];
  for (const col of cols) {
    ctx.fillStyle = col.labelColor;
    ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(col.label, col.x, panelCy - 14);
    ctx.fillStyle = col.valueColor;
    ctx.font = '700 16px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(col.value, col.x, panelCy + 10);
  }

  // Current vault + next destination summary line.
  const nextCaption = clearResult?.nextLevelTitle
    ? `${levelTitle}  ·  NEXT: ${clearResult.nextLevelTitle}`
    : `${levelTitle}  ·  GRAND CUPOLA MASTERED`;
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 13px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(nextCaption, cx, cy + 36);

  ctx.fillStyle = 'rgba(44, 32, 21, 0.66)';
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('ENTER: CONTINUE   ·   R: REPLAY VAULT   ·   M: MUTE', cx, cy + 172);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

function renderGameOverOverlay(
  ctx,
  {
    reason = '',
    diagnostics = null,
    playTime = 0,
    buttons = [],
    hoveredButtonId = null,
  }
) {
  drawScrimOverlay(ctx, 'rgba(28, 16, 15, 0.72)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 352;
  drawChamferPlaque(ctx, {
    cx,
    cy,
    width: 620,
    height: 416,
    cut: 18,
    accentColor: PALETTE.terracotta,
  });

  const diagType =
    diagnostics?.type ||
    (/short-circuit|charge|collid/i.test(reason) ? 'shortCircuit' : 'plasterOverwhelm');
  const diagHeadline =
    diagnostics?.headline ||
    (diagType === 'shortCircuit' ? 'SHORT-CIRCUIT DISCHARGE' : 'LIME PLASTER OVERWHELM');
  const diagCause =
    diagnostics?.cause || reason || 'The lime plaster hardened before cadence stabilized.';
  const diagDetail =
    diagnostics?.detail ||
    (diagType === 'shortCircuit'
      ? 'Two identical polarity mosaic tiles occupied or touched the same brass rail.'
      : 'An untended rail groove dried to 100% stone crust saturation.');
  const diagAdvice =
    diagnostics?.advice ||
    (diagType === 'shortCircuit'
      ? 'Tip: Park same-charge tiles on separate bridges or bays before crossing.'
      : 'Tip: Sweep nearby tiles across drying grooves before moisture hits critical levels.');
  const syncPct = diagnostics?.syncPct ?? 0;
  const peakPlasterPct = diagnostics?.peakPlasterPct ?? 0;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`WORKSHOP FAILURE  ·  ${diagHeadline}`, cx, cy - 170);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO SHATTERED', cx, cy - 134);

  drawOrnamentalDivider(ctx, cx, cy - 104, 195);

  // Dark slate diagnostic cause panel.
  const boxW = 556;
  const boxH = 88;
  const boxCy = cy - 42;
  ctx.fillStyle = PALETTE.slateDeep;
  traceChamferRect(ctx, cx, boxCy, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.terracotta;
  ctx.lineWidth = 1.5;
  traceChamferRect(ctx, cx, boxCy, boxW, boxH, 10);
  ctx.stroke();

  drawDiagnosticEmblem(ctx, cx - 236, boxCy, diagType);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcfb8';
  ctx.font = '700 15.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(diagCause, cx - 196, boxCy - 18);

  ctx.fillStyle = '#ded1b8';
  ctx.font = '500 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  const wrappedDetail = wrapCanvasLines(ctx, diagDetail, 452).slice(0, 2);
  wrappedDetail.forEach((line, idx) => {
    ctx.fillText(line, cx - 196, boxCy + 6 + idx * 17);
  });

  // Coaching advice line.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#733424';
  ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(diagAdvice, cx, cy + 16);

  // Compact 3-column failure telemetry strip.
  const statCy = cy + 48;
  ctx.fillStyle = 'rgba(37, 45, 57, 0.1)';
  traceChamferRect(ctx, cx, statCy, boxW, 38, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58, 43, 29, 0.22)';
  ctx.lineWidth = 1;
  traceChamferRect(ctx, cx, statCy, boxW, 38, 7);
  ctx.stroke();

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`FAILED AT ${formatElapsedClock(playTime)}`, cx - 175, statCy + 0.5);
  ctx.fillText(`SYNC REACHED ${syncPct}%`, cx, statCy + 0.5);
  ctx.fillText(`PEAK STONE ${peakPlasterPct}%`, cx + 175, statCy + 0.5);

  ctx.fillStyle = 'rgba(44, 32, 21, 0.68)';
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('PRESS R OR ENTER TO RETRY INSTANTLY   ·   ESC: DOME MAP', cx, cy + 186);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

    return { PALETTE, formatElapsedClock, traceChamferRect, drawChamferPlaque, drawCanvasButton, drawAtelierBackdrop, renderTitleScreen, drawStarGlyph, DOME_MAP_LAYOUT, renderLevelSelectScreen, renderLevelIntroScreen, renderPlayingStage, renderPauseOverlay, renderLevelClearOverlay, renderGameOverOverlay };
  })();

  __mods['src/main.js'] = (function () {
const { Soundscape } = __mods['src/audio/Soundscape.js'];
const { GameLoop } = __mods['src/core/gameLoop.js'];
const { GAME_STATES, GameStateMachine } = __mods['src/core/stateMachine.js'];
const { CanvasViewport, LOGICAL_WIDTH } = __mods['src/core/viewport.js'];
const { NODE_CHARGE } = __mods['src/entities/Node.js'];
const { areAllPlatformsSynced } = __mods['src/entities/Platform.js'];
const { SlideController } = __mods['src/input/slideController.js'];
const { CAMPAIGN_LEVELS, getLevelConfig, loadLevel, toRomanNumeral } = __mods['src/levels/levelData.js'];
const { BackgroundRenderer } = __mods['src/render/backgroundRenderer.js'];
const { DOME_MAP_LAYOUT, renderGameOverOverlay, renderLevelClearOverlay, renderLevelIntroScreen, renderLevelSelectScreen, renderPauseOverlay, renderPlayingStage, renderTitleScreen } = __mods['src/render/stageRenderer.js'];
const { ChargeHazardSystem } = __mods['src/systems/chargeHazard.js'];
const { Metronome } = __mods['src/systems/Metronome.js'];
const { ParticleSystem } = __mods['src/systems/ParticleSystem.js'];
const { PlasterSystem } = __mods['src/systems/PlasterSystem.js'];
const { ProgressionStore } = __mods['src/systems/ProgressionStore.js'];
const { LevelTutorialDemo } = __mods['src/ui/levelTutorialDemo.js'];
const { TutorialGuide } = __mods['src/ui/tutorialRenderer.js'];

const LEVEL_INTRO_DURATION = 1.8;
const LEVEL_RETRY_INTRO_DURATION = 0.55;

function isPointInsideButton(point, button) {
  return (
    point.inside &&
    point.x >= button.x &&
    point.x <= button.x + button.w &&
    point.y >= button.y &&
    point.y <= button.y + button.h
  );
}

/**
 * Root application controller for G1679: Fresco Metronome.
 * Coordinates the viewport, fixed-timestep loop, state machine, and input routing.
 */
class FrescoMetronomeApp {
  /**
   * @param {Object} elements
   * @param {HTMLCanvasElement} elements.canvas
   * @param {HTMLElement} elements.viewportEl
   * @param {HTMLElement[]} elements.frameEls
   */
  constructor({ canvas, viewportEl, frameEls }) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Unable to acquire 2D rendering context.');
    }

    this.canvas = canvas;
    this.ctx = ctx;

    this.session = {
      levelIndex: 0,
      totalLevels: 7,
      levelName: "Apprentice's Arch",
      levelTitle: "Level I · Apprentice's Arch",
      levelSubtitle: 'Synchronize the scaffold to 80 BPM before the lime plaster sets.',
      requiredSyncDuration: 3.0,
      syncHoldTime: 0,
      playTime: 0,
      failureReason: '',
      failureDiagnostics: null,
      lastClearResult: null,
    };

    this.progression = new ProgressionStore({ totalLevels: CAMPAIGN_LEVELS.length });
    this.tutorialDemo = new LevelTutorialDemo();
    this._selectedMapIndex = this.progression.data.lastPlayedIndex;
    this._introDuration = LEVEL_INTRO_DURATION;
    this._introIsRetry = false;
    this._uiElapsed = 0;
    this._hoveredButtonId = null;
    this._pointer = { x: 0, y: 0, inside: false };
    this._suppressNextClick = false;

    this.viewport = new CanvasViewport({
      canvas,
      viewportEl,
      frameEls,
    });
    this.soundscape = new Soundscape();
    this.particles = new ParticleSystem();
    this.tutorialGuide = new TutorialGuide();
    this.backgroundRenderer = new BackgroundRenderer();
    this.metronome = new Metronome({
      bpm: 80,
      onBeat: (ev) => {
        if (this.stateMachine && this.stateMachine.state === GAME_STATES.PLAYING) {
          this.soundscape.playMetronomeTick(ev.isAccent, ev.bpm);
        }
      },
    });

    this.chargeHazard = new ChargeHazardSystem({
      onShortCircuit: (violation) => {
        if (this.stateMachine.state === GAME_STATES.PLAYING) {
          this.transitionTo(GAME_STATES.GAME_OVER, {
            reason: violation?.reason || 'Short-circuit! Identical charges touched the same rail.',
            diagnostics: violation || null,
          });
        }
      },
    });

    this.plasterSystem = new PlasterSystem({
      baseDryRate: 0.02,
      onOverwhelm: (event) => {
        if (this.stateMachine.state === GAME_STATES.PLAYING) {
          this.transitionTo(GAME_STATES.GAME_OVER, {
            reason:
              event?.reason ||
              'Lime plaster hardened to 100% stone and overwhelmed the scaffold!',
            diagnostics: event || null,
          });
        }
      },
    });

    this._prevNearMissMap = new Map();
    this.railNetwork = null;
    this.nodes = [];
    this.platforms = [];
    this.tutorialCues = [];

    this.slideController = new SlideController({
      canvas,
      viewport: this.viewport,
      railNetwork: null,
      nodes: [],
      isActive: () =>
        this.stateMachine &&
        this.stateMachine.state === GAME_STATES.PLAYING &&
        !this.chargeHazard.isDischarging() &&
        !this.plasterSystem.isOverwhelming(),
      getRailSpeedMultiplier: (railId, node) =>
        this.plasterSystem.getSpeedMultiplier(railId, node),
      onNodeMoved: (node, moveInfo) => {
        const satBefore = this.plasterSystem.getSaturation(moveInfo.toRailId);
        this.plasterSystem.onNodeMoved(node, moveInfo, this.railNetwork);
        this.tutorialGuide.onNodeMoved(node, moveInfo, satBefore);
        this.soundscape.notifySlideMotion(moveInfo.distance, satBefore);

        const dx = moveInfo.toX - moveInfo.fromX;
        const dy = moveInfo.toY - moveInfo.fromY;
        const len = Math.hypot(dx, dy) || 1;
        this.particles.emitPlasterFlecks(
          node.x,
          node.y,
          dx / len,
          dy / len,
          satBefore,
          moveInfo.distance
        );

        this.chargeHazard.recordNodeMove(node, moveInfo, this.railNetwork);
        const violation = this.chargeHazard.evaluate(this.railNetwork, this.nodes);
        if (violation) {
          this.slideController.clearInputState();
          this.soundscape.playShatterFail('shortCircuit');
          this.particles.emitFailureShatter(
            violation.contactX,
            violation.contactY,
            'shortCircuit',
            violation.charge
          );
        }
      },
    });

    this.loadLevelByIndex(this.progression.data.lastPlayedIndex);

    this.stateMachine = new GameStateMachine({
      initialState: GAME_STATES.TITLE,
      context: this,
      handlers: this._buildStateHandlers(),
    });

    this.gameLoop = new GameLoop({
      onFixedUpdate: (dt, simTime) => this._fixedUpdate(dt, simTime),
      onRender: (alpha, frameDt, now) => this._render(alpha, frameDt, now),
    });

    this._boundPointerDown = (e) => this._handlePointerDown(e);
    this._boundPointerMove = (e) => this._handlePointerMove(e);
    this._boundPointerUp = (e) => this._handlePointerUp(e);
    this._boundPointerLeave = () => this._handlePointerLeave();
    this._boundClick = (e) => this._handleCanvasClick(e);
    this._boundKeyDown = (e) => this._handleKeyDown(e);
    this._boundKeyUp = (e) => this._handleKeyUp(e);
    this._boundWindowBlur = () => this.slideController.clearInputState();
    this._boundVisibilityPause = () => this._handleVisibilityAutoPause();

    this.viewport.onResize = () => this._render(0, 0, performance.now());
    this._attachInput();
  }

  /**
   * Starts the fixed-timestep game loop.
   */
  start() {
    this.gameLoop.start();
  }

  /**
   * Transitions the game state machine cleanly.
   * @param {string} nextState
   * @param {Object} [payload]
   * @param {Object} [options]
   * @returns {boolean}
   */
  transitionTo(nextState, payload = {}, options = {}) {
    const changed = this.stateMachine.transition(nextState, payload, options);
    if (changed) {
      this._refreshHoverState();
    }
    return changed;
  }

  /**
   * Stops the game loop and removes all DOM/viewport listeners.
   */
  destroy() {
    this.slideController.clearInputState();
    this.soundscape.destroy();
    this.gameLoop.destroy();
    this.viewport.destroy();
    this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
    this.canvas.removeEventListener('pointermove', this._boundPointerMove);
    this.canvas.removeEventListener('pointerup', this._boundPointerUp);
    this.canvas.removeEventListener('pointercancel', this._boundPointerUp);
    this.canvas.removeEventListener('pointerleave', this._boundPointerLeave);
    this.canvas.removeEventListener('click', this._boundClick);
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundWindowBlur);
    document.removeEventListener('visibilitychange', this._boundVisibilityPause);
  }

  /**
   * Loads and validates a level configuration into active workshop systems.
   * @param {number} levelIndex
   * @param {Object | null} [explicitConfig]
   */
  loadLevelByIndex(levelIndex = 0, explicitConfig = null) {
    const config = explicitConfig || getLevelConfig(levelIndex);
    const bundle = loadLevel(config);

    this.levelBundle = bundle;
    this.railNetwork = bundle.railNetwork;
    this.nodes = bundle.nodes;
    this.platforms = bundle.platforms;
    this.tutorialCues = bundle.tutorialCues;

    this.session.levelIndex = Math.max(0, levelIndex);
    this.session.totalLevels = Math.max(7, CAMPAIGN_LEVELS.length);
    this.session.levelName = bundle.meta.name;
    this.session.levelTitle = bundle.meta.title;
    this.session.levelSubtitle = bundle.meta.subtitle;
    this.session.requiredSyncDuration = bundle.meta.requiredSyncDuration;
    this.session.syncHoldTime = 0;
    this.session.playTime = 0;
    this.session.failureReason = '';
    this.session.failureDiagnostics = null;
    this.session.lastClearResult = null;

    this.metronome.configure(bundle.metronomeConfig);
    this.plasterSystem.configure(this.railNetwork, bundle.plasterConfig);
    this.tutorialGuide.configure(this.tutorialCues);
    this.chargeHazard.reset();
    this.particles.reset();
    this._prevNearMissMap.clear();

    if (this.slideController) {
      this.slideController.setLevelData({
        railNetwork: this.railNetwork,
        nodes: this.nodes,
      });
    }
  }

  _updateNodeResonance() {
    for (const node of this.nodes) {
      let glow = 0;
      for (const platform of this.platforms) {
        const coupled =
          (node.charge === NODE_CHARGE.POSITIVE && platform.freqRailIds.includes(node.railId)) ||
          (node.charge === NODE_CHARGE.NEGATIVE && platform.phaseRailIds.includes(node.railId));
        if (!coupled) continue;
        if (platform.isLockedInSync) {
          glow = Math.max(glow, 1);
        } else if (platform.isFreqMatched) {
          glow = Math.max(glow, 0.55);
        }
      }
      node.resonanceGlow = glow;
    }
  }

  /**
   * Immediately restarts the current level into a crisp reset intro.
   */
  restartCurrentLevel() {
    return this.transitionTo(GAME_STATES.LEVEL_INTRO, {
      levelIndex: this.session.levelIndex,
      isRetry: true,
    });
  }

  _buildStateHandlers() {
    return {
      [GAME_STATES.TITLE]: {
        onEnter: () => {
          this.session.playTime = 0;
          this.session.failureReason = '';
          this.session.failureDiagnostics = null;
        },
        onRender: (ctx) => {
          renderTitleScreen(ctx, {
            elapsed: this._uiElapsed,
            dpr: this.viewport.dpr,
            buttons: this._getButtonsForState(GAME_STATES.TITLE),
            hoveredButtonId: this._hoveredButtonId,
            backgroundRenderer: this.backgroundRenderer,
            campaignSummary: this.progression.getCampaignSummary(CAMPAIGN_LEVELS),
          });
        },
      },
      [GAME_STATES.LEVEL_SELECT]: {
        onEnter: () => {
          const maxIdx = Math.max(0, CAMPAIGN_LEVELS.length - 1);
          this._selectedMapIndex = Math.min(maxIdx, Math.max(0, this.progression.data.lastPlayedIndex));
        },
        onRender: (ctx) => {
          renderLevelSelectScreen(ctx, {
            elapsed: this._uiElapsed,
            dpr: this.viewport.dpr,
            levels: CAMPAIGN_LEVELS,
            progression: this.progression,
            summary: this.progression.getCampaignSummary(CAMPAIGN_LEVELS),
            focusedIndex: this._selectedMapIndex,
            buttons: this._getButtonsForState(GAME_STATES.LEVEL_SELECT),
            hoveredButtonId: this._hoveredButtonId,
            backgroundRenderer: this.backgroundRenderer,
          });
        },
      },
      [GAME_STATES.LEVEL_INTRO]: {
        onEnter: ({ payload }) => {
          this._introIsRetry = Boolean(payload && payload.isRetry);
          this._introDuration = this._introIsRetry
            ? LEVEL_RETRY_INTRO_DURATION
            : LEVEL_INTRO_DURATION;
          const requestedIndex =
            payload && typeof payload.levelIndex === 'number'
              ? payload.levelIndex
              : this.session.levelIndex;

          if (requestedIndex !== this.session.levelIndex || (payload && payload.reload)) {
            this.loadLevelByIndex(requestedIndex);
          } else {
            this.session.playTime = 0;
            this.session.syncHoldTime = 0;
            this.session.failureReason = '';
            this.session.failureDiagnostics = null;
            this.session.lastClearResult = null;
            if (this.metronome) {
              this.metronome.reset();
            }
            if (this.chargeHazard) {
              this.chargeHazard.reset();
            }
            if (this.plasterSystem) {
              this.plasterSystem.reset(this.railNetwork);
            }
            if (this.particles) {
              this.particles.reset();
            }
            if (this.tutorialGuide) {
              this.tutorialGuide.reset();
            }
            if (this._prevNearMissMap) {
              this._prevNearMissMap.clear();
            }
            for (const node of this.nodes) {
              node.resetToHome(this.railNetwork);
            }
            for (const platform of this.platforms) {
              platform.reset();
            }
            if (this.slideController) {
              this.slideController.setLevelData({
                railNetwork: this.railNetwork,
                nodes: this.nodes,
              });
            }
          }

          if (payload && payload.levelName) {
            this.session.levelName = payload.levelName;
          }
          if (payload && payload.levelTitle) {
            this.session.levelTitle = payload.levelTitle;
          }
          if (payload && payload.levelSubtitle) {
            this.session.levelSubtitle = payload.levelSubtitle;
          }

          if (this.tutorialDemo) {
            this.tutorialDemo.configure(
              this.levelBundle?.meta?.number || this.session.levelIndex + 1
            );
          }
        },
        onUpdate: (dt, { stateElapsed }) => {
          if (this._introIsRetry) {
            if (stateElapsed >= this._introDuration) {
              this.transitionTo(GAME_STATES.PLAYING);
            }
          } else if (this.tutorialDemo) {
            this.tutorialDemo.update(dt);
          }
        },
        onRender: (ctx, { stateElapsed }) => {
          renderLevelIntroScreen(ctx, {
            elapsed: this._uiElapsed,
            dpr: this.viewport.dpr,
            levelTitle: this.session.levelTitle,
            levelSubtitle: this.session.levelSubtitle,
            progress: this._introDuration > 0 ? stateElapsed / this._introDuration : 1,
            isRetry: this._introIsRetry,
            tutorialDemo: this.tutorialDemo,
            buttons: this._getButtonsForState(GAME_STATES.LEVEL_INTRO),
            hoveredButtonId: this._hoveredButtonId,
            backgroundRenderer: this.backgroundRenderer,
          });
        },
      },
      [GAME_STATES.PLAYING]: {
        onEnter: ({ from }) => {
          if (from !== GAME_STATES.PAUSED) {
            this.session.playTime = 0;
            this.session.syncHoldTime = 0;
            this.session.lastClearResult = null;
            this.chargeHazard.reset();
            this.plasterSystem.reset(this.railNetwork);
            this.particles.reset();
            this.tutorialGuide.reset();
            this._prevNearMissMap.clear();
            this.chargeHazard.evaluate(this.railNetwork, this.nodes);
            if (this.progression && this.levelBundle) {
              this.progression.setLastPlayed(this.session.levelIndex);
              this.progression.recordAttempt(this.levelBundle.meta.id);
            }
          }
        },
        onExit: () => {
          this.slideController.clearInputState();
          this.soundscape.silenceContinuous();
        },
        onUpdate: (dt) => {
          if (!this.chargeHazard.isDischarging() && !this.plasterSystem.isOverwhelming()) {
            this.session.playTime += dt;
            this.metronome.update(dt);
            this.slideController.update(dt);

            const prevLocked = this.platforms.map((p) => p.isLockedInSync);
            const prevMatched = this.platforms.map((p) => p.isFreqMatched);
            for (const platform of this.platforms) {
              platform.update(dt, this.nodes, this.metronome);
            }
            this._updateNodeResonance();
            this._emitPlatformFeedback(prevLocked, prevMatched);

            const wasOverwhelmed = this.plasterSystem.isOverwhelmed();
            this.plasterSystem.update(dt, this.railNetwork, this.nodes);
            if (!wasOverwhelmed && this.plasterSystem.isOverwhelmed()) {
              this.slideController.clearInputState();
              this.soundscape.playShatterFail('plasterOverwhelm');
              const ov = this.plasterSystem.overwhelmState;
              this.particles.emitFailureShatter(ov.x, ov.y, 'plasterOverwhelm');
            }

            this.tutorialGuide.update({
              platforms: this.platforms,
              plasterSystem: this.plasterSystem,
            });

            if (!this.plasterSystem.isOverwhelmed() && areAllPlatformsSynced(this.platforms)) {
              this.session.syncHoldTime = Math.min(
                this.session.requiredSyncDuration,
                this.session.syncHoldTime + dt
              );
              if (this.session.syncHoldTime >= this.session.requiredSyncDuration) {
                this.transitionTo(GAME_STATES.LEVEL_CLEAR);
                return;
              }
            } else {
              this.session.syncHoldTime = Math.max(0, this.session.syncHoldTime - dt * 1.5);
            }
          } else if (this.plasterSystem.isOverwhelming()) {
            this.plasterSystem.update(dt, this.railNetwork, this.nodes);
          }

          const wasDischarging = this.chargeHazard.isDischarging();
          this.chargeHazard.update(dt, this.railNetwork, this.nodes);
          if (!wasDischarging && this.chargeHazard.isDischarging()) {
            this.soundscape.playShatterFail('shortCircuit');
            const v = this.chargeHazard.lastViolation;
            if (v) {
              this.particles.emitFailureShatter(
                v.contactX,
                v.contactY,
                'shortCircuit',
                v.charge
              );
            }
          }

          this._emitNearMissFeedback(dt);
          this.particles.update(dt);
        },
        onRender: (ctx) => {
          renderPlayingStage(ctx, this._buildStageRenderProps(true));
        },
      },
      [GAME_STATES.PAUSED]: {
        onRender: (ctx) => {
          renderPlayingStage(ctx, this._buildStageRenderProps(false));
          renderPauseOverlay(ctx, {
            playTime: this.session.playTime,
            buttons: this._getButtonsForState(GAME_STATES.PAUSED),
            hoveredButtonId: this._hoveredButtonId,
          });
        },
      },
      [GAME_STATES.LEVEL_CLEAR]: {
        onEnter: () => {
          const peakPlaster = this.plasterSystem ? this.plasterSystem.getPeakSaturation() : 0;
          const recordSummary = this.progression.recordLevelClear({
            levelIndex: this.session.levelIndex,
            levelId: this.levelBundle.meta.id,
            levelNumber: this.levelBundle.meta.number,
            playTime: this.session.playTime,
            peakPlaster,
          });
          const nextIdx = this.session.levelIndex + 1;
          const nextCfg = nextIdx < CAMPAIGN_LEVELS.length ? CAMPAIGN_LEVELS[nextIdx] : null;
          this.session.lastClearResult = {
            ...recordSummary,
            moisturePreservedPct: Math.round(Math.max(0, 1 - peakPlaster) * 100),
            finalBpm: this.metronome ? this.metronome.getBpm() : 80,
            hasNextLevel: Boolean(nextCfg),
            nextLevelTitle: nextCfg
              ? `${nextCfg.roman || nextIdx + 1} · ${nextCfg.name}`
              : null,
          };
          this.soundscape.playLevelClear();
          for (const p of this.platforms) {
            this.particles.emitGoldLeafBurst(p.x, p.y, 26);
          }
          this.particles.triggerFlash('255, 232, 148', 0.2, 0.35);
        },
        onUpdate: (dt) => {
          this.particles.update(dt);
        },
        onRender: (ctx) => {
          renderPlayingStage(ctx, this._buildStageRenderProps(false));
          renderLevelClearOverlay(ctx, {
            levelTitle: this.session.levelTitle,
            playTime: this.session.playTime,
            clearResult: this.session.lastClearResult,
            buttons: this._getButtonsForState(GAME_STATES.LEVEL_CLEAR),
            hoveredButtonId: this._hoveredButtonId,
          });
        },
      },
      [GAME_STATES.GAME_OVER]: {
        onEnter: ({ payload }) => {
          const reason =
            (payload && payload.reason) ||
            this.session.failureReason ||
            'The lime plaster hardened before cadence stabilized.';
          this.session.failureReason = reason;
          const diag = payload && payload.diagnostics ? payload.diagnostics : {};
          const stageProps = this._buildStageRenderProps(false);
          const peakPlaster = this.plasterSystem ? this.plasterSystem.getPeakSaturation() : 0;
          const inferredShort =
            diag.type === 'shortCircuit' || /short-circuit|charge|collid|touch/i.test(reason);

          this.session.failureDiagnostics = {
            type: diag.type || (inferredShort ? 'shortCircuit' : 'plasterOverwhelm'),
            headline:
              diag.headline ||
              (inferredShort ? 'SHORT-CIRCUIT DISCHARGE' : 'LIME PLASTER OVERWHELM'),
            cause: diag.cause || reason,
            detail:
              diag.detail ||
              (inferredShort
                ? 'Two identically charged mosaic tiles occupied or crossed onto the same rail.'
                : 'A scaffold rail groove reached 100% stone crust saturation.'),
            advice:
              diag.advice ||
              (inferredShort
                ? 'Tip: Park one matching polarity tile on an empty bridge or spur before transferring.'
                : 'Tip: Monitor high saturation alerts in the Plaster Gauge and trowel drying grooves.'),
            railId: diag.railId || null,
            railLabel: diag.railLabel || null,
            syncPct: Math.round((stageProps.stageSyncProgress || 0) * 100),
            peakPlasterPct: Math.round(peakPlaster * 100),
          };
        },
        onUpdate: (dt) => {
          this.particles.update(dt);
        },
        onRender: (ctx) => {
          renderPlayingStage(ctx, this._buildStageRenderProps(false));
          renderGameOverOverlay(ctx, {
            reason: this.session.failureReason,
            diagnostics: this.session.failureDiagnostics,
            playTime: this.session.playTime,
            buttons: this._getButtonsForState(GAME_STATES.GAME_OVER),
            hoveredButtonId: this._hoveredButtonId,
          });
        },
      },
    };
  }

  _buildStageRenderProps(interactive) {
    const totalPlats = this.platforms.length;
    const avgPlatSync =
      totalPlats > 0
        ? this.platforms.reduce((sum, p) => sum + p.syncProgress, 0) / totalPlats
        : 0;
    const holdRatio =
      this.session.requiredSyncDuration > 0
        ? this.session.syncHoldTime / this.session.requiredSyncDuration
        : 0;
    const stageSyncProgress = areAllPlatformsSynced(this.platforms)
      ? 0.45 + 0.55 * holdRatio
      : avgPlatSync * 0.45;

    return {
      elapsed: this._uiElapsed,
      dpr: this.viewport.dpr,
      levelNumber: this.session.levelIndex + 1,
      totalLevels: this.session.totalLevels,
      levelName: this.session.levelName,
      levelTitle: this.session.levelTitle,
      playTime: this.session.playTime,
      buttons: interactive ? this._getButtonsForState(GAME_STATES.PLAYING) : [],
      hoveredButtonId: interactive ? this._hoveredButtonId : null,
      backgroundRenderer: this.backgroundRenderer,
      metronome: this.metronome,
      platforms: this.platforms,
      railNetwork: this.railNetwork,
      plasterSystem: this.plasterSystem,
      nodes: this.nodes,
      chargeHazard: this.chargeHazard,
      particles: this.particles,
      tutorialGuide: this.tutorialGuide,
      stageSyncProgress,
    };
  }

  _emitPlatformFeedback(prevLocked, prevMatched) {
    let newlyLocked = false;
    let newlyMatched = false;
    let lockedCount = 0;

    for (let i = 0; i < this.platforms.length; i += 1) {
      const p = this.platforms[i];
      if (p.isLockedInSync) lockedCount += 1;
      if (!prevLocked[i] && p.isLockedInSync) {
        newlyLocked = true;
        this.particles.emitGoldLeafBurst(p.x, p.y, 24);
      }
      if (!prevMatched[i] && p.isFreqMatched) {
        newlyMatched = true;
      }
    }

    if (newlyLocked) {
      this.soundscape.playPlatformLockChime(lockedCount, this.platforms.length);
      if (lockedCount === this.platforms.length && this.platforms.length > 0) {
        this.particles.triggerFlash('255, 226, 130', 0.16, 0.28);
      }
    } else if (newlyMatched) {
      this.soundscape.playFreqMatchChime();
    }
  }

  _emitNearMissFeedback(dt) {
    let maxWarn = 0;
    const currentKeys = new Map();

    for (const arc of this.chargeHazard.warningArcs) {
      if (arc.severity > maxWarn) maxWarn = arc.severity;
      const key = `${arc.nodeA.id}:${arc.nodeB.id}`;
      const originX = arc.junctionPoint
        ? arc.junctionPoint.x
        : (arc.nodeA.x + arc.nodeB.x) * 0.5;
      const originY = arc.junctionPoint
        ? arc.junctionPoint.y
        : (arc.nodeA.y + arc.nodeB.y) * 0.5;
      currentKeys.set(key, { x: originX, y: originY, charge: arc.charge, severity: arc.severity });
    }

    // Emit an electric repulsion spark burst when escaping a high-severity near-miss safely.
    if (!this.chargeHazard.isDischarging()) {
      for (const [key, prev] of this._prevNearMissMap.entries()) {
        if (prev.severity >= 0.55 && !currentKeys.has(key)) {
          this.particles.emitRepulsionSparks(prev.x, prev.y, prev.charge, prev.severity, 10);
        }
      }
    }
    this._prevNearMissMap = currentKeys;

    this.particles.emitWarningArcSparks(dt, this.chargeHazard.warningArcs);
    this.soundscape.update(dt, maxWarn);
  }

  /**
   * Builds the shared top-right audio mute button for non-HUD screens.
   */
  _createCornerMuteButton() {
    return {
      id: 'toggle-sound',
      x: 1126,
      y: 26,
      w: 112,
      h: 32,
      label: this.soundscape.muted ? 'MUTED (M)' : 'SFX ON (M)',
      variant: 'secondary',
      onClick: () => this.soundscape.toggleMute(),
    };
  }

  _getButtonsForState(state) {
    const cx = LOGICAL_WIDTH * 0.5;
    switch (state) {
      case GAME_STATES.TITLE: {
        const summary = this.progression.getCampaignSummary(CAMPAIGN_LEVELS);
        const resumeIdx = this.progression.isLevelUnlocked(summary.lastPlayedIndex)
          ? summary.lastPlayedIndex
          : 0;
        const hasProgress = summary.completedCount > 0 || summary.highestUnlockedIndex > 0;
        return [
          {
            id: 'start-game',
            x: cx - 145,
            y: 462,
            w: 290,
            h: 46,
            label: hasProgress
              ? `CONTINUE · LEVEL ${toRomanNumeral(resumeIdx + 1)}`
              : 'BEGIN APPRENTICESHIP',
            variant: 'primary',
            onClick: () =>
              this.transitionTo(GAME_STATES.LEVEL_INTRO, {
                levelIndex: resumeIdx,
                reload: true,
              }),
          },
          {
            id: 'open-level-select',
            x: cx - 145,
            y: 518,
            w: 290,
            h: 40,
            label: 'DOME MAP · 7 LEVELS',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.LEVEL_SELECT),
          },
          this._createCornerMuteButton(),
        ];
      }
      case GAME_STATES.LEVEL_SELECT: {
        const buttons = [];
        for (let i = 0; i < DOME_MAP_LAYOUT.length; i += 1) {
          if (!this.progression.isLevelUnlocked(i)) continue;
          const slot = DOME_MAP_LAYOUT[i];
          buttons.push({
            id: `select-level-${i + 1}`,
            x: slot.cx - slot.w * 0.5,
            y: slot.cy - slot.h * 0.5,
            w: slot.w,
            h: slot.h,
            label: '',
            visible: false,
            onClick: () => {
              this._selectedMapIndex = i;
              this.transitionTo(GAME_STATES.LEVEL_INTRO, {
                levelIndex: i,
                reload: true,
              });
            },
          });
        }

        const summary = this.progression.getCampaignSummary(CAMPAIGN_LEVELS);
        const allOpen =
          summary.allUnlockedOverride || summary.highestUnlockedIndex >= CAMPAIGN_LEVELS.length - 1;
        buttons.push(
          {
            id: 'back-to-title',
            x: cx - 325,
            y: 582,
            w: 200,
            h: 40,
            label: 'BACK TO TITLE',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.TITLE),
          },
          {
            id: 'enter-selected-level',
            x: cx - 105,
            y: 582,
            w: 210,
            h: 40,
            label: `ENTER LEVEL ${toRomanNumeral(this._selectedMapIndex + 1)}`,
            variant: 'primary',
            onClick: () => {
              if (this.progression.isLevelUnlocked(this._selectedMapIndex)) {
                this.transitionTo(GAME_STATES.LEVEL_INTRO, {
                  levelIndex: this._selectedMapIndex,
                  reload: true,
                });
              }
            },
          },
          {
            id: 'toggle-unlock-save',
            x: cx + 125,
            y: 582,
            w: 200,
            h: 40,
            label: allOpen ? 'RESET PROGRESS' : 'UNLOCK ALL VAULTS',
            variant: allOpen ? 'danger' : 'secondary',
            onClick: () => {
              if (allOpen) {
                this.progression.reset();
                this._selectedMapIndex = 0;
              } else {
                this.progression.unlockAll();
              }
            },
          }
        );
        buttons.push(this._createCornerMuteButton());
        return buttons;
      }
      case GAME_STATES.LEVEL_INTRO: {
        if (this._introIsRetry) {
          return [
            {
              id: 'skip-intro',
              x: cx - 105,
              y: 422,
              w: 210,
              h: 40,
              label: 'ENTER NOW',
              variant: 'primary',
              onClick: () => this.transitionTo(GAME_STATES.PLAYING),
            },
            this._createCornerMuteButton(),
          ];
        }

        const briefing = this.tutorialDemo.getBriefingCopy();
        const tabLabels = briefing.chapterTabLabels;
        return [
          {
            id: 'demo-step-1',
            x: 148,
            y: 446,
            w: 158,
            h: 32,
            label: tabLabels[0] || '1. Overview',
            variant: this.tutorialDemo.chapterIndex === 0 ? 'primary' : 'secondary',
            onClick: () => this.tutorialDemo.selectChapter(0),
          },
          {
            id: 'demo-step-2',
            x: 312,
            y: 446,
            w: 158,
            h: 32,
            label: tabLabels[1] || '2. Mastery',
            variant: this.tutorialDemo.chapterIndex === 1 ? 'primary' : 'secondary',
            onClick: () => this.tutorialDemo.selectChapter(1),
          },
          {
            id: 'demo-play-pause',
            x: 476,
            y: 446,
            w: 78,
            h: 32,
            label: this.tutorialDemo.paused ? 'PLAY' : 'PAUSE',
            variant: 'secondary',
            onClick: () => this.tutorialDemo.togglePlayPause(),
          },
          {
            id: 'demo-mode-toggle',
            x: 560,
            y: 446,
            w: 96,
            h: 32,
            label: this.tutorialDemo.mode === 'interactive' ? 'WATCH' : 'TRY IT',
            variant: this.tutorialDemo.mode === 'interactive' ? 'primary' : 'secondary',
            onClick: () => this.tutorialDemo.toggleInteractiveMode(),
          },
          {
            id: 'back-to-map-intro',
            x: cx - 320,
            y: 548,
            w: 156,
            h: 40,
            label: 'DOME MAP',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.LEVEL_SELECT),
          },
          {
            id: 'skip-intro',
            x: cx - 140,
            y: 546,
            w: 280,
            h: 44,
            label: 'START LEVEL (ENTER)',
            variant: 'primary',
            onClick: () => this.transitionTo(GAME_STATES.PLAYING),
          },
          {
            id: 'back-to-title-intro',
            x: cx + 164,
            y: 548,
            w: 156,
            h: 40,
            label: 'TITLE',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.TITLE),
          },
          this._createCornerMuteButton(),
        ];
      }
      case GAME_STATES.PLAYING:
        return [
          {
            id: 'toggle-sound',
            x: 878,
            y: 44,
            w: 78,
            h: 36,
            label: this.soundscape.muted ? 'MUTED' : 'SFX ON',
            variant: 'secondary',
            onClick: () => this.soundscape.toggleMute(),
          },
          {
            id: 'restart-playing',
            x: 966,
            y: 44,
            w: 112,
            h: 36,
            label: 'RESTART (R)',
            variant: 'secondary',
            onClick: () => this.restartCurrentLevel(),
          },
          {
            id: 'pause-playing',
            x: 1090,
            y: 44,
            w: 112,
            h: 36,
            label: 'PAUSE (P)',
            variant: 'primary',
            onClick: () => this.transitionTo(GAME_STATES.PAUSED),
          },
        ];
      case GAME_STATES.PAUSED:
        return [
          {
            id: 'resume-game',
            x: cx - 125,
            y: 344,
            w: 250,
            h: 42,
            label: 'RESUME',
            variant: 'primary',
            onClick: () => this.transitionTo(GAME_STATES.PLAYING),
          },
          {
            id: 'restart-from-pause',
            x: cx - 125,
            y: 396,
            w: 250,
            h: 40,
            label: 'RESTART LEVEL',
            variant: 'secondary',
            onClick: () => this.restartCurrentLevel(),
          },
          {
            id: 'guide-from-pause',
            x: cx - 125,
            y: 446,
            w: 250,
            h: 38,
            label: 'MOTION GUIDE (H)',
            variant: 'secondary',
            onClick: () =>
              this.transitionTo(GAME_STATES.LEVEL_INTRO, {
                levelIndex: this.session.levelIndex,
                isRetry: false,
              }),
          },
          {
            id: 'map-from-pause',
            x: cx - 125,
            y: 494,
            w: 120,
            h: 38,
            label: 'DOME MAP',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.LEVEL_SELECT),
          },
          {
            id: 'title-from-pause',
            x: cx + 5,
            y: 494,
            w: 120,
            h: 38,
            label: 'TITLE',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.TITLE),
          },
        ];
      case GAME_STATES.LEVEL_CLEAR: {
        const hasNextLevel = this.session.levelIndex + 1 < CAMPAIGN_LEVELS.length;
        return [
          {
            id: 'next-level',
            x: cx - 150,
            y: 408,
            w: 300,
            h: 42,
            label: hasNextLevel ? 'NEXT LEVEL' : 'REPLAY LEVEL',
            variant: 'primary',
            onClick: () =>
              this.transitionTo(GAME_STATES.LEVEL_INTRO, {
                levelIndex: hasNextLevel ? this.session.levelIndex + 1 : this.session.levelIndex,
                reload: true,
              }),
          },
          {
            id: 'retry-from-clear',
            x: cx - 150,
            y: 460,
            w: 94,
            h: 36,
            label: 'RETRY (R)',
            variant: 'secondary',
            onClick: () => this.restartCurrentLevel(),
          },
          {
            id: 'map-from-clear',
            x: cx - 48,
            y: 460,
            w: 96,
            h: 36,
            label: 'DOME MAP',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.LEVEL_SELECT),
          },
          {
            id: 'title-from-clear',
            x: cx + 56,
            y: 460,
            w: 94,
            h: 36,
            label: 'TITLE',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.TITLE),
          },
        ];
      }
      case GAME_STATES.GAME_OVER:
        return [
          {
            id: 'retry-level',
            x: cx - 150,
            y: 434,
            w: 300,
            h: 42,
            label: 'RETRY LEVEL (R)',
            variant: 'danger',
            onClick: () => this.restartCurrentLevel(),
          },
          {
            id: 'map-from-gameover',
            x: cx - 150,
            y: 486,
            w: 145,
            h: 36,
            label: 'DOME MAP',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.LEVEL_SELECT),
          },
          {
            id: 'title-from-gameover',
            x: cx + 5,
            y: 486,
            w: 145,
            h: 36,
            label: 'TITLE SCREEN',
            variant: 'secondary',
            onClick: () => this.transitionTo(GAME_STATES.TITLE),
          },
        ];
      default:
        return [];
    }
  }

  _fixedUpdate(dt, simTime) {
    this._uiElapsed += dt;
    this.stateMachine.update(dt, simTime);
  }

  _render(alpha, frameDt, now) {
    if (!this.viewport) {
      return;
    }
    try {
      this.viewport.applyTransform(this.ctx);
      this.stateMachine.render(this.ctx, { alpha, frameDt, now });
    } catch (err) {
      renderCanvasFatalError(this.canvas, this.ctx, err);
    }
  }

  _attachInput() {
    this.canvas.addEventListener('pointerdown', this._boundPointerDown);
    this.canvas.addEventListener('pointermove', this._boundPointerMove);
    this.canvas.addEventListener('pointerup', this._boundPointerUp);
    this.canvas.addEventListener('pointercancel', this._boundPointerUp);
    this.canvas.addEventListener('pointerleave', this._boundPointerLeave);
    this.canvas.addEventListener('click', this._boundClick);
    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundWindowBlur);
    document.addEventListener('visibilitychange', this._boundVisibilityPause);
  }

  _handlePointerDown(event) {
    this.soundscape.unlock();
    this._pointer = this.viewport.screenToLogical(event.clientX, event.clientY);
    if (
      this.stateMachine.state === GAME_STATES.LEVEL_INTRO &&
      !this._introIsRetry &&
      this.tutorialDemo &&
      this.tutorialDemo.handlePointerDown(this._pointer.x, this._pointer.y)
    ) {
      this._suppressNextClick = true;
      this._refreshHoverState();
      return;
    }
    const grabbedNode = this.slideController.handlePointerDown(event);
    this._suppressNextClick = grabbedNode;
    if (grabbedNode) {
      this._refreshHoverState();
    }
  }

  _handlePointerMove(event) {
    this._pointer = this.viewport.screenToLogical(event.clientX, event.clientY);
    if (
      this.stateMachine.state === GAME_STATES.LEVEL_INTRO &&
      !this._introIsRetry &&
      this.tutorialDemo
    ) {
      this.tutorialDemo.handlePointerMove(this._pointer.x, this._pointer.y);
    }
    this.slideController.handlePointerMove(event);
    this._refreshHoverState();
  }

  _handlePointerUp(event) {
    if (
      this.stateMachine.state === GAME_STATES.LEVEL_INTRO &&
      !this._introIsRetry &&
      this.tutorialDemo
    ) {
      this.tutorialDemo.handlePointerUp();
    }
    this.slideController.handlePointerUp(event);
    this._refreshHoverState();
  }

  _handlePointerLeave() {
    this._pointer = { x: 0, y: 0, inside: false };
    this._hoveredButtonId = null;
    for (const node of this.nodes) {
      node.isHovered = false;
    }
    this.canvas.style.cursor = this.slideController.isDragging() ? 'grabbing' : 'default';
  }

  _refreshHoverState() {
    const state = this.stateMachine.state;
    const buttons = this._getButtonsForState(state);
    const match = this.slideController.isDragging()
      ? null
      : buttons.find((button) => isPointInsideButton(this._pointer, button));
    this._hoveredButtonId = match ? match.id : null;

    let hoveredNode = null;
    if (state === GAME_STATES.PLAYING && !match && this._pointer.inside) {
      for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
        const node = this.nodes[i];
        if (!hoveredNode && node.containsPoint(this._pointer.x, this._pointer.y)) {
          node.isHovered = true;
          hoveredNode = node;
        } else {
          node.isHovered = false;
        }
      }
    } else {
      for (const node of this.nodes) {
        node.isHovered = false;
      }
    }

    if (this.slideController.isDragging() || (state === GAME_STATES.LEVEL_INTRO && this.tutorialDemo?.dragNode)) {
      this.canvas.style.cursor = 'grabbing';
    } else if (match) {
      this.canvas.style.cursor = 'pointer';
    } else if (hoveredNode || (state === GAME_STATES.LEVEL_INTRO && this.tutorialDemo?.hoveredNode)) {
      this.canvas.style.cursor = hoveredNode?.isLocked ? 'not-allowed' : 'grab';
    } else {
      this.canvas.style.cursor = 'default';
    }
  }

  _handleCanvasClick(event) {
    if (this._suppressNextClick) {
      this._suppressNextClick = false;
      return;
    }
    const point = this.viewport.screenToLogical(event.clientX, event.clientY);
    const buttons = this._getButtonsForState(this.stateMachine.state);
    const match = buttons.find((button) => isPointInsideButton(point, button));
    if (match && typeof match.onClick === 'function') {
      match.onClick();
    }
  }

  _handleKeyDown(event) {
    this.soundscape.unlock();
    const state = this.stateMachine.state;

    if (!event.repeat && event.code === 'KeyM') {
      event.preventDefault();
      this.soundscape.toggleMute();
      return;
    }

    if (state === GAME_STATES.PLAYING && this.slideController.handleKeyDown(event)) {
      return;
    }

    if (event.repeat) {
      return;
    }
    const { code } = event;

    if (state === GAME_STATES.TITLE) {
      if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        const resumeIdx = this.progression.isLevelUnlocked(this.progression.data.lastPlayedIndex)
          ? this.progression.data.lastPlayedIndex
          : 0;
        this.transitionTo(GAME_STATES.LEVEL_INTRO, {
          levelIndex: resumeIdx,
          reload: resumeIdx !== this.session.levelIndex,
        });
      } else if (code === 'KeyD' || code === 'KeyL') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
      return;
    }

    if (state === GAME_STATES.LEVEL_SELECT) {
      const digitMatch = /^(?:Digit|Numpad)([1-7])$/.exec(code);
      if (digitMatch) {
        const idx = Number(digitMatch[1]) - 1;
        if (this.progression.isLevelUnlocked(idx)) {
          event.preventDefault();
          this._selectedMapIndex = idx;
          this.transitionTo(GAME_STATES.LEVEL_INTRO, { levelIndex: idx, reload: true });
        }
        return;
      }

      if (code === 'ArrowRight' || code === 'ArrowUp' || code === 'KeyD' || code === 'KeyW') {
        event.preventDefault();
        for (let step = 1; step <= CAMPAIGN_LEVELS.length; step += 1) {
          const cand = (this._selectedMapIndex + step) % CAMPAIGN_LEVELS.length;
          if (this.progression.isLevelUnlocked(cand)) {
            this._selectedMapIndex = cand;
            break;
          }
        }
      } else if (code === 'ArrowLeft' || code === 'ArrowDown' || code === 'KeyA' || code === 'KeyS') {
        event.preventDefault();
        for (let step = 1; step <= CAMPAIGN_LEVELS.length; step += 1) {
          const cand =
            (this._selectedMapIndex - step + CAMPAIGN_LEVELS.length) % CAMPAIGN_LEVELS.length;
          if (this.progression.isLevelUnlocked(cand)) {
            this._selectedMapIndex = cand;
            break;
          }
        }
      } else if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        if (this.progression.isLevelUnlocked(this._selectedMapIndex)) {
          this.transitionTo(GAME_STATES.LEVEL_INTRO, {
            levelIndex: this._selectedMapIndex,
            reload: true,
          });
        }
      } else if (code === 'Escape') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.TITLE);
      }
      return;
    }

    if (state === GAME_STATES.LEVEL_INTRO) {
      if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.PLAYING);
      } else if (code === 'Digit1' || code === 'Numpad1') {
        event.preventDefault();
        this.tutorialDemo.selectChapter(0);
      } else if (code === 'Digit2' || code === 'Numpad2') {
        event.preventDefault();
        this.tutorialDemo.selectChapter(1);
      } else if (code === 'KeyT') {
        event.preventDefault();
        this.tutorialDemo.toggleInteractiveMode();
      } else if (code === 'Escape') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
      return;
    }

    if (state === GAME_STATES.PLAYING) {
      if (code === 'KeyP' || code === 'Escape') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.PAUSED);
      } else if (code === 'KeyR') {
        event.preventDefault();
        this.restartCurrentLevel();
      } else if (code === 'KeyH') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.LEVEL_INTRO, {
          levelIndex: this.session.levelIndex,
          isRetry: false,
        });
      }
      return;
    }

    if (state === GAME_STATES.PAUSED) {
      if (code === 'KeyP' || code === 'Escape' || code === 'Space' || code === 'Enter') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.PLAYING);
      } else if (code === 'KeyR') {
        event.preventDefault();
        this.restartCurrentLevel();
      } else if (code === 'KeyH') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.LEVEL_INTRO, {
          levelIndex: this.session.levelIndex,
          isRetry: false,
        });
      }
      return;
    }

    if (state === GAME_STATES.LEVEL_CLEAR) {
      if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        const hasNextLevel = this.session.levelIndex + 1 < CAMPAIGN_LEVELS.length;
        this.transitionTo(GAME_STATES.LEVEL_INTRO, {
          levelIndex: hasNextLevel ? this.session.levelIndex + 1 : this.session.levelIndex,
          reload: true,
        });
      } else if (code === 'KeyR') {
        event.preventDefault();
        this.restartCurrentLevel();
      } else if (code === 'Escape') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
      return;
    }

    if (state === GAME_STATES.GAME_OVER) {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') {
        event.preventDefault();
        this.restartCurrentLevel();
      } else if (code === 'Escape') {
        event.preventDefault();
        this.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
    }
  }

  _handleKeyUp(event) {
    this.slideController.handleKeyUp(event);
  }

  _handleVisibilityAutoPause() {
    if (document.hidden && this.stateMachine.state === GAME_STATES.PLAYING) {
      this.transitionTo(GAME_STATES.PAUSED);
    }
  }
}

function renderCanvasFatalError(canvas, ctx, error) {
  if (!canvas || !ctx) return;
  try {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#f3e7cf';
    ctx.fillRect(0, 0, canvas.width || 1280, canvas.height || 720);
    ctx.fillStyle = '#a64832';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'Fresco Metronome — Render Error',
      (canvas.width || 1280) * 0.5,
      (canvas.height || 720) * 0.44
    );
    ctx.fillStyle = '#2a1f15';
    ctx.font = '500 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      String(error?.message || error || 'Unknown error'),
      (canvas.width || 1280) * 0.5,
      (canvas.height || 720) * 0.52
    );
  } catch {
    // Ignore secondary paint errors.
  }
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const viewportEl = document.getElementById('atelier-viewport');
  const frameEl = document.getElementById('fresco-frame');
  const matEl = document.getElementById('parchment-mat');
  const stageEl = document.getElementById('canvas-stage');

  if (!canvas || !viewportEl) {
    throw new Error('Required viewport DOM elements are missing.');
  }

  try {
    const app = new FrescoMetronomeApp({
      canvas,
      viewportEl,
      frameEls: [frameEl, matEl, stageEl],
    });
    app.viewport.resize();
    app.start();

    window.__FRESCO_APP__ = app;
  } catch (err) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    renderCanvasFatalError(canvas, ctx, err);
    throw err;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}

    return {  };
  })();

})();
