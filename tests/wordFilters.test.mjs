import test from 'node:test';
import assert from 'node:assert/strict';
import { VOCABULARY_ENTRIES } from '../src/data/vocabulary.js';
import {
  filterVocabulary,
  pickDistractors,
  segmentSentenceByWord,
  createBlankedSentence,
} from '../src/utils/wordFilters.js';

test('filterVocabulary filters accurately by category, grade, status, and query', () => {
  const sampleProgress = { masteredIds: [VOCABULARY_ENTRIES[0].id], bookmarkedIds: [VOCABULARY_ENTRIES[1].id] };

  const foodWords = filterVocabulary(VOCABULARY_ENTRIES, { categoryId: 'food' }, sampleProgress);
  assert.equal(foodWords.length, 100);

  const masteredOnly = filterVocabulary(VOCABULARY_ENTRIES, { status: 'mastered' }, sampleProgress);
  assert.equal(masteredOnly.length, 1);

  const bookmarkedOnly = filterVocabulary(VOCABULARY_ENTRIES, { status: 'bookmarked' }, sampleProgress);
  assert.equal(bookmarkedOnly.length, 1);

  const searchApple = filterVocabulary(VOCABULARY_ENTRIES, { query: 'apple' }, sampleProgress);
  assert.ok(searchApple.some((item) => item.w.toLowerCase() === 'apple'));
});

test('pickDistractors never includes target word and returns requested count', () => {
  const target = VOCABULARY_ENTRIES[0];
  const distractors = pickDistractors(VOCABULARY_ENTRIES, target, 3, () => 0.42);
  assert.equal(distractors.length, 3);
  assert.equal(distractors.some((item) => item.id === target.id), false);
});

test('segmentSentenceByWord and createBlankedSentence highlight and mask inflected words cleanly', () => {
  const segments = segmentSentenceByWord('There are five apples in the basket.', 'apple');
  assert.ok(segments.some((seg) => seg.isHighlight && seg.text.toLowerCase() === 'apples'));

  const blanked = createBlankedSentence('I eat a red apple every day.', 'apple');
  assert.equal(blanked.hasBlank, true);
  assert.equal(blanked.maskedSentence, 'I eat a red _____ every day.');
});
