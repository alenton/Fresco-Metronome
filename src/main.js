import { Soundscape } from './audio/Soundscape.js';
import { GameLoop } from './core/gameLoop.js';
import { GAME_STATES, GameStateMachine } from './core/stateMachine.js';
import { CanvasViewport, LOGICAL_WIDTH } from './core/viewport.js';
import { NODE_CHARGE } from './entities/Node.js';
import { areAllPlatformsSynced } from './entities/Platform.js';
import { SlideController } from './input/slideController.js';
import { CAMPAIGN_LEVELS, getLevelConfig, loadLevel, toRomanNumeral } from './levels/levelData.js';
import { BackgroundRenderer } from './render/backgroundRenderer.js';
import {
  DOME_MAP_LAYOUT,
  renderGameOverOverlay,
  renderLevelClearOverlay,
  renderLevelIntroScreen,
  renderLevelSelectScreen,
  renderPauseOverlay,
  renderPlayingStage,
  renderTitleScreen,
} from './render/stageRenderer.js';
import { ChargeHazardSystem } from './systems/chargeHazard.js';
import { Metronome } from './systems/Metronome.js';
import { ParticleSystem } from './systems/ParticleSystem.js';
import { PlasterSystem } from './systems/PlasterSystem.js';
import { ProgressionStore } from './systems/ProgressionStore.js';
import { LevelTutorialDemo } from './ui/levelTutorialDemo.js';
import { TutorialGuide } from './ui/tutorialRenderer.js';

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
