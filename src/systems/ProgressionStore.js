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
export function computeStarRating({ levelNumber = 1, playTime = 0, peakPlaster = 0 } = {}) {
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
export class ProgressionStore {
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
