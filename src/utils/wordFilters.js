/**
 * Pure filtering, sampling, and sentence-highlighting helpers for the 1,500-word bank.
 */

/**
 * Escape special RegExp characters in a target word.
 * @param {string} literalText
 */
function escapeRegExp(literalText) {
  return literalText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Filter vocabulary entries by category, grade, search query, and mastery status.
 * @param {ReadonlyArray<object>} vocabularyList
 * @param {{ categoryId?: string, grade?: number | 'all', query?: string, status?: string }} criteria
 * @param {{ masteredIds: number[], bookmarkedIds: number[] }} progress
 */
export function filterVocabulary(vocabularyList, criteria, progress) {
  const normalizedQuery = (criteria.query || '').trim().toLowerCase();
  const masteredSet = new Set(progress.masteredIds);
  const bookmarkedSet = new Set(progress.bookmarkedIds);

  return vocabularyList.filter((entry) => {
    if (criteria.categoryId && criteria.categoryId !== 'all' && entry.cat !== criteria.categoryId) {
      return false;
    }
    if (criteria.grade && criteria.grade !== 'all' && entry.grade !== Number(criteria.grade)) {
      return false;
    }
    if (!matchesStatusFilter(entry.id, criteria.status, masteredSet, bookmarkedSet)) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      entry.w.toLowerCase().includes(normalizedQuery) ||
      entry.zh.toLowerCase().includes(normalizedQuery) ||
      entry.ex[0][0].toLowerCase().includes(normalizedQuery)
    );
  });
}

function matchesStatusFilter(wordId, status, masteredSet, bookmarkedSet) {
  if (!status || status === 'all') {
    return true;
  }
  if (status === 'mastered') {
    return masteredSet.has(wordId);
  }
  if (status === 'unmastered') {
    return !masteredSet.has(wordId);
  }
  if (status === 'bookmarked') {
    return bookmarkedSet.has(wordId);
  }
  return true;
}

/**
 * Fisher-Yates shuffle returning a new array without mutating input.
 * @template T
 * @param {ReadonlyArray<T>} sourceList
 * @param {() => number} randomFn
 * @returns {T[]}
 */
export function shuffleArray(sourceList, randomFn = Math.random) {
  const copy = [...sourceList];
  for (let idx = copy.length - 1; idx > 0; idx -= 1) {
    const swapIdx = Math.floor(randomFn() * (idx + 1));
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
  }
  return copy;
}

/**
 * Pick `count` random distinct distractors excluding `targetEntry`.
 * @param {ReadonlyArray<object>} pool
 * @param {object} targetEntry
 * @param {number} count
 * @param {() => number} randomFn
 */
export function pickDistractors(pool, targetEntry, count, randomFn = Math.random) {
  const sameCategory = pool.filter((item) => item.id !== targetEntry.id && item.cat === targetEntry.cat);
  const candidates = sameCategory.length >= count
    ? sameCategory
    : pool.filter((item) => item.id !== targetEntry.id);
  return shuffleArray(candidates, randomFn).slice(0, count);
}

/**
 * Split an English sentence into plain and highlighted segments for XSS-safe rendering.
 * Matches base word plus common primary-school inflections (-s, -es, -ed, -ing, -er, -est).
 * @param {string} sentence
 * @param {string} targetWord
 * @returns {Array<{ text: string, isHighlight: boolean }>}
 */
export function segmentSentenceByWord(sentence, targetWord) {
  const stem = buildMatchStem(targetWord);
  const pattern = new RegExp(`(\\b${escapeRegExp(stem)}[a-z]*\\b)`, 'gi');
  const rawParts = sentence.split(pattern);
  const segments = [];

  for (const part of rawParts) {
    if (!part) {
      continue;
    }
    const isHighlight = new RegExp(`^${escapeRegExp(stem)}[a-z]*$`, 'i').test(part)
      && part.length <= targetWord.length + 4;
    segments.push({ text: part, isHighlight });
  }
  return segments;
}

/**
 * Replace the target word inside an example sentence with a visual blank `_____`.
 * @param {string} sentence
 * @param {string} targetWord
 * @returns {{ maskedSentence: string, hasBlank: boolean }}
 */
export function createBlankedSentence(sentence, targetWord) {
  const segments = segmentSentenceByWord(sentence, targetWord);
  let hasReplaced = false;
  const maskedSentence = segments
    .map((segment) => {
      if (segment.isHighlight && !hasReplaced) {
        hasReplaced = true;
        return '_____';
      }
      return segment.text;
    })
    .join('');

  return { maskedSentence, hasBlank: hasReplaced };
}

/**
 * Build a forgiving stem for matching inflected forms (e.g. happy -> happ, make -> mak).
 * @param {string} word
 */
function buildMatchStem(word) {
  const trimmed = word.trim();
  if (trimmed.length >= 4 && (trimmed.endsWith('e') || trimmed.endsWith('y'))) {
    return trimmed.slice(0, -1);
  }
  return trimmed;
}
