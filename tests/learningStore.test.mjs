import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageService } from '../src/services/storageService.js';
import { LearningStore, resolvePetStage, formatDateKey } from '../src/state/learningStore.js';
import { VOCABULARY_ENTRIES } from '../src/data/vocabulary.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
  };
}

test('LearningStore awards coins, XP, stickers, and persists mastery state', () => {
  const memoryStorage = createMemoryStorage();
  const store = new LearningStore(new StorageService(memoryStorage), VOCABULARY_ENTRIES);

  assert.equal(store.state.coins, 30);
  const firstResult = store.toggleMastered(VOCABULARY_ENTRIES[0].id);
  assert.equal(firstResult.isNowMastered, true);
  assert.equal(store.state.coins, 35);
  assert.equal(store.state.todayCount, 1);
  assert.ok(firstResult.newStickers.some((s) => s.id === 'first_word'));

  const reloaded = new LearningStore(new StorageService(memoryStorage), VOCABULARY_ENTRIES);
  assert.equal(reloaded.isMastered(VOCABULARY_ENTRIES[0].id), true);
  assert.equal(reloaded.state.coins, 35);
});

test('LearningStore handles pet feeding, affordability checks, and evolution', () => {
  const store = new LearningStore(new StorageService(createMemoryStorage()), VOCABULARY_ENTRIES);

  const tooExpensive = store.feedPet('star_parfait');
  assert.equal(tooExpensive.isFed, false);

  store.recordGameResult({ earnedCoins: 100, earnedXp: 50, maxCombo: 6, learnedIds: [1, 2] });
  assert.equal(store.state.bestCombo, 6);

  const feedOutcome = store.feedPet('honey_jar');
  assert.equal(feedOutcome.isFed, true);
  assert.ok(resolvePetStage(store.state.petXp).level >= 2);

  assert.throws(() => store.feedPet('unknown_snack_id'), /未知零食编号/);
});

test('LearningStore validates import payloads and updates consecutive streaks', () => {
  const store = new LearningStore(new StorageService(createMemoryStorage()), VOCABULARY_ENTRIES);
  assert.throws(() => store.importSnapshotJson('not-json'), SyntaxError);
  assert.throws(() => store.importSnapshotJson('{}'), /学习档案格式无效/);

  const exported = store.exportSnapshotJson();
  store.importSnapshotJson(exported);

  const yesterday = new Date('2026-11-30T10:00:00');
  const today = new Date('2026-12-01T10:00:00');
  store.state.lastStudyDate = formatDateKey(yesterday);
  store.state.streakDays = 2;
  store.refreshDailyStreak(today);
  assert.equal(store.state.streakDays, 3);
});
