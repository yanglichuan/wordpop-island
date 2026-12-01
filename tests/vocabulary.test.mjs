import test from 'node:test';
import assert from 'node:assert/strict';
import { VOCABULARY_ENTRIES, TOTAL_VOCABULARY_COUNT } from '../src/data/vocabulary.js';
import { ISLAND_CATEGORIES } from '../src/data/categories.js';

test('vocabulary dataset contains exactly 1,500 unique primary-school words', () => {
  assert.equal(TOTAL_VOCABULARY_COUNT, 1500);
  assert.equal(VOCABULARY_ENTRIES.length, 1500);

  const seenWords = new Set();
  for (const entry of VOCABULARY_ENTRIES) {
    const lower = entry.w.toLowerCase();
    assert.equal(seenWords.has(lower), false, `Duplicate word found: ${entry.w}`);
    seenWords.add(lower);
  }
});

test('all 15 thematic islands have 100 words each with valid schema and 2 bilingual examples', () => {
  const countsByCategory = new Map();

  for (const entry of VOCABULARY_ENTRIES) {
    assert.equal(typeof entry.id, 'number');
    assert.ok(entry.w.length > 0, 'word must not be empty');
    assert.ok(entry.p.startsWith('/') && entry.p.endsWith('/'), `invalid IPA for ${entry.w}: ${entry.p}`);
    assert.ok(entry.pos.length > 0, `missing pos for ${entry.w}`);
    assert.ok(entry.zh.length > 0, `missing zh for ${entry.w}`);
    assert.ok(entry.e.length > 0, `missing emoji for ${entry.w}`);
    assert.ok(Number.isInteger(entry.grade) && entry.grade >= 1 && entry.grade <= 6, `invalid grade for ${entry.w}`);

    assert.ok(Array.isArray(entry.ex) && entry.ex.length === 2, `${entry.w} must have 2 examples`);
    for (const [enSentence, zhSentence] of entry.ex) {
      assert.ok(typeof enSentence === 'string' && enSentence.trim().length >= 5, `invalid en example for ${entry.w}`);
      assert.ok(typeof zhSentence === 'string' && zhSentence.trim().length >= 2, `invalid zh example for ${entry.w}`);
    }
    countsByCategory.set(entry.cat, (countsByCategory.get(entry.cat) || 0) + 1);
  }

  assert.equal(ISLAND_CATEGORIES.length, 15);
  for (const island of ISLAND_CATEGORIES) {
    assert.equal(countsByCategory.get(island.id), 100, `Island ${island.id} should have 100 words`);
  }
});
