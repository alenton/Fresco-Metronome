export const GAME_STATES = Object.freeze({
  TITLE: 'TITLE',
  LEVEL_SELECT: 'LEVEL_SELECT',
  LEVEL_INTRO: 'LEVEL_INTRO',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_CLEAR: 'LEVEL_CLEAR',
  GAME_OVER: 'GAME_OVER',
});

export const ALLOWED_TRANSITIONS = Object.freeze({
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
export class GameStateMachine {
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
