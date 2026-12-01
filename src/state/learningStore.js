import { PET_EVOLUTION_STAGES, PET_SNACKS, COLLECTIBLE_STICKERS } from '../data/petItems.js';
import { ISLAND_CATEGORIES } from '../data/categories.js';

const DAILY_GOAL_DEFAULT = 15;
const MASTER_WORD_COIN_REWARD = 5;
const MASTER_WORD_XP_REWARD = 10;

/**
 * Compute YYYY-MM-DD local date key for streak tracking.
 * @param {Date} date
 * @returns {string}
 */
export function formatDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Determine current pet evolution stage from accumulated pet XP.
 * @param {number} petXp
 */
export function resolvePetStage(petXp) {
  let matched = PET_EVOLUTION_STAGES[0];
  for (const stage of PET_EVOLUTION_STAGES) {
    if (petXp >= stage.minXp) {
      matched = stage;
    }
  }
  return matched;
}

/**
 * Centralized observable learning state store with persistence and gamification rules.
 */
export class LearningStore {
  /**
   * @param {import('../services/storageService.js').StorageService} storageService
   * @param {ReadonlyArray<object>} vocabularyList
   */
  constructor(storageService, vocabularyList) {
    this.storageService = storageService;
    this.vocabularyList = vocabularyList;
    this.listeners = new Set();
    this.state = this.createInitialState();
    this.hydrateFromStorage();
  }

  createInitialState() {
    const todayKey = formatDateKey();
    return {
      masteredIds: [],
      bookmarkedIds: [],
      coins: 30,
      totalCoinsEarned: 30,
      xp: 0,
      petXp: 0,
      petMood: 85,
      feedCount: 0,
      gamesPlayed: 0,
      bestCombo: 0,
      listenCount: 0,
      streakDays: 1,
      lastStudyDate: todayKey,
      todayCount: 0,
      dailyGoal: DAILY_GOAL_DEFAULT,
      unlockedStickerIds: [],
    };
  }

  hydrateFromStorage() {
    const saved = this.storageService.loadState();
    if (!saved) {
      this.syncStickers();
      return;
    }
    this.applySavedSnapshot(saved);
    this.refreshDailyStreak();
    this.syncStickers();
  }

  /** @param {Record<string, unknown>} snapshot */
  applySavedSnapshot(snapshot) {
    const defaults = this.createInitialState();
    this.state = {
      ...defaults,
      masteredIds: this.sanitizeIdList(snapshot.masteredIds),
      bookmarkedIds: this.sanitizeIdList(snapshot.bookmarkedIds),
      coins: this.sanitizeNonNegInt(snapshot.coins, defaults.coins),
      totalCoinsEarned: this.sanitizeNonNegInt(snapshot.totalCoinsEarned, defaults.totalCoinsEarned),
      xp: this.sanitizeNonNegInt(snapshot.xp, 0),
      petXp: this.sanitizeNonNegInt(snapshot.petXp, 0),
      petMood: Math.min(100, this.sanitizeNonNegInt(snapshot.petMood, 85)),
      feedCount: this.sanitizeNonNegInt(snapshot.feedCount, 0),
      gamesPlayed: this.sanitizeNonNegInt(snapshot.gamesPlayed, 0),
      bestCombo: this.sanitizeNonNegInt(snapshot.bestCombo, 0),
      listenCount: this.sanitizeNonNegInt(snapshot.listenCount, 0),
      streakDays: Math.max(1, this.sanitizeNonNegInt(snapshot.streakDays, 1)),
      lastStudyDate: typeof snapshot.lastStudyDate === 'string' ? snapshot.lastStudyDate : defaults.lastStudyDate,
      todayCount: this.sanitizeNonNegInt(snapshot.todayCount, 0),
      dailyGoal: Math.max(5, this.sanitizeNonNegInt(snapshot.dailyGoal, DAILY_GOAL_DEFAULT)),
      unlockedStickerIds: Array.isArray(snapshot.unlockedStickerIds)
        ? snapshot.unlockedStickerIds.filter((id) => typeof id === 'string')
        : [],
    };
  }

  /** @param {unknown} rawList */
  sanitizeIdList(rawList) {
    if (!Array.isArray(rawList)) {
      return [];
    }
    return [...new Set(rawList.filter((id) => Number.isInteger(id) && id > 0))];
  }

  /** @param {unknown} rawValue @param {number} fallback */
  sanitizeNonNegInt(rawValue, fallback) {
    return Number.isFinite(Number(rawValue)) && Number(rawValue) >= 0 ? Math.floor(Number(rawValue)) : fallback;
  }

  refreshDailyStreak(now = new Date()) {
    const todayKey = formatDateKey(now);
    if (this.state.lastStudyDate === todayKey) {
      return;
    }
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isConsecutive = this.state.lastStudyDate === formatDateKey(yesterday);
    this.state.streakDays = isConsecutive ? this.state.streakDays + 1 : 1;
    this.state.todayCount = 0;
    this.state.lastStudyDate = todayKey;
    this.persist();
  }

  /** @param {() => void} callback */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    this.persist();
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  persist() {
    this.storageService.saveState(this.state);
  }

  /** @param {number} wordId */
  isMastered(wordId) {
    return this.state.masteredIds.includes(wordId);
  }

  /** @param {number} wordId */
  isBookmarked(wordId) {
    return this.state.bookmarkedIds.includes(wordId);
  }

  /**
   * Toggle mastered state for a word. Grants coins & XP when newly mastered.
   * @param {number} wordId
   * @returns {{ isNowMastered: boolean, newStickers: Array<object> }}
   */
  toggleMastered(wordId) {
    const isAlready = this.isMastered(wordId);
    if (isAlready) {
      this.state.masteredIds = this.state.masteredIds.filter((id) => id !== wordId);
    } else {
      this.state.masteredIds = [...this.state.masteredIds, wordId];
      this.state.todayCount += 1;
      this.awardCoinsAndXp(MASTER_WORD_COIN_REWARD, MASTER_WORD_XP_REWARD);
    }
    const newStickers = this.syncStickers();
    this.notify();
    return { isNowMastered: !isAlready, newStickers };
  }

  /** @param {number} wordId */
  toggleBookmark(wordId) {
    const isAlready = this.isBookmarked(wordId);
    this.state.bookmarkedIds = isAlready
      ? this.state.bookmarkedIds.filter((id) => id !== wordId)
      : [...this.state.bookmarkedIds, wordId];
    const newStickers = this.syncStickers();
    this.notify();
    return { isNowBookmarked: !isAlready, newStickers };
  }

  /**
   * Record completion of a mini-game round and reward coins/XP.
   * @param {{ earnedCoins: number, earnedXp: number, maxCombo: number, learnedIds?: number[] }} result
   */
  recordGameResult({ earnedCoins, earnedXp, maxCombo, learnedIds = [] }) {
    this.state.gamesPlayed += 1;
    this.state.bestCombo = Math.max(this.state.bestCombo, maxCombo);
    this.awardCoinsAndXp(earnedCoins, earnedXp);

    for (const wordId of learnedIds) {
      if (!this.isMastered(wordId)) {
        this.state.masteredIds.push(wordId);
        this.state.todayCount += 1;
      }
    }
    const newStickers = this.syncStickers();
    this.notify();
    return { newStickers };
  }

  recordListen() {
    this.state.listenCount += 1;
    const newStickers = this.syncStickers();
    this.notify();
    return { newStickers };
  }

  /**
   * Purchase a snack and feed Mochi pet.
   * @param {string} snackId
   */
  feedPet(snackId) {
    const snack = PET_SNACKS.find((item) => item.id === snackId);
    if (!snack) {
      throw new Error(`未知零食编号: ${snackId}`);
    }
    if (this.state.coins < snack.cost) {
      return { isFed: false, reason: '星星币还不够哦，快去背单词或玩小游戏赚取吧！', newStickers: [] };
    }
    const prevLevel = resolvePetStage(this.state.petXp).level;
    this.state.coins -= snack.cost;
    this.state.petMood = Math.min(100, this.state.petMood + snack.moodBoost);
    this.state.petXp += snack.xpBoost;
    this.state.feedCount += 1;
    const nextStage = resolvePetStage(this.state.petXp);
    const newStickers = this.syncStickers();
    this.notify();
    return {
      isFed: true,
      snack,
      didLevelUp: nextStage.level > prevLevel,
      petStage: nextStage,
      newStickers,
    };
  }

  awardCoinsAndXp(coinsDelta, xpDelta) {
    const safeCoins = Math.max(0, Math.floor(coinsDelta));
    const safeXp = Math.max(0, Math.floor(xpDelta));
    this.state.coins += safeCoins;
    this.state.totalCoinsEarned += safeCoins;
    this.state.xp += safeXp;
    this.state.petXp += Math.ceil(safeXp * 0.6);
  }

  /** @param {string} categoryId */
  getCategoryProgress(categoryId) {
    const masteredSet = new Set(this.state.masteredIds);
    let total = 0;
    let mastered = 0;
    for (const entry of this.vocabularyList) {
      if (entry.cat === categoryId) {
        total += 1;
        if (masteredSet.has(entry.id)) {
          mastered += 1;
        }
      }
    }
    return { total, mastered, percent: total ? Math.round((mastered / total) * 100) : 0 };
  }

  countCompletedIslands() {
    return ISLAND_CATEGORIES.filter((island) => {
      const progress = this.getCategoryProgress(island.id);
      return progress.total > 0 && progress.mastered >= progress.total;
    }).length;
  }

  getSummaryMetrics() {
    const petStage = resolvePetStage(this.state.petXp);
    return {
      masteredCount: this.state.masteredIds.length,
      bookmarkCount: this.state.bookmarkedIds.length,
      gamesPlayed: this.state.gamesPlayed,
      bestCombo: this.state.bestCombo,
      feedCount: this.state.feedCount,
      petLevel: petStage.level,
      petStage,
      streakDays: this.state.streakDays,
      totalCoinsEarned: this.state.totalCoinsEarned,
      completedIslands: this.countCompletedIslands(),
      listenCount: this.state.listenCount,
    };
  }

  syncStickers() {
    const metrics = this.getSummaryMetrics();
    const newlyUnlocked = [];
    for (const sticker of COLLECTIBLE_STICKERS) {
      const hasAlready = this.state.unlockedStickerIds.includes(sticker.id);
      if (!hasAlready && sticker.rule(metrics)) {
        this.state.unlockedStickerIds.push(sticker.id);
        newlyUnlocked.push(sticker);
      }
    }
    return newlyUnlocked;
  }

  exportSnapshotJson() {
    return JSON.stringify(this.state, null, 2);
  }

  /** @param {string} jsonText */
  importSnapshotJson(jsonText) {
    const parsed = this.storageService.parseImportPayload(jsonText);
    this.applySavedSnapshot(parsed);
    this.syncStickers();
    this.notify();
  }
}
