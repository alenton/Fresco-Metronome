export const DEFAULT_FIXED_DT = 1 / 60;
export const DEFAULT_MAX_FRAME_DT = 0.05;
export const DEFAULT_MAX_STEPS_PER_FRAME = 5;

/**
 * Fixed-timestep requestAnimationFrame loop with delta-time clamping
 * and spiral-of-death step limiting.
 */
export class GameLoop {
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
