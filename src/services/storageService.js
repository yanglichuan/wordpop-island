const STORAGE_KEY = 'wordpop_island_progress_v1';

/**
 * Safely persists and loads learner progress using localStorage with schema validation.
 */
export class StorageService {
  /**
   * @param {Storage | null} backingStore - Injectable Storage implementation for unit testing.
   */
  constructor(backingStore = typeof window !== 'undefined' ? window.localStorage : null) {
    this.backingStore = backingStore;
  }

  /**
   * Read persisted JSON payload or return null when absent.
   * @returns {Record<string, unknown> | null}
   */
  loadState() {
    if (!this.backingStore) {
      return null;
    }
    try {
      const serialized = this.backingStore.getItem(STORAGE_KEY);
      if (!serialized) {
        return null;
      }
      const parsed = JSON.parse(serialized);
      return this.isPlainObject(parsed) ? parsed : null;
    } catch (error) {
      console.error('[StorageService] Failed to parse saved learning state:', error);
      return null;
    }
  }

  /**
   * Persist state object cleanly.
   * @param {Record<string, unknown>} snapshot
   * @returns {boolean}
   */
  saveState(snapshot) {
    if (!this.backingStore || !this.isPlainObject(snapshot)) {
      return false;
    }
    try {
      this.backingStore.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      return true;
    } catch (error) {
      console.error('[StorageService] Failed to write learning state:', error);
      return false;
    }
  }

  /**
   * Validate an imported JSON string before hydrating store.
   * @param {string} jsonText
   * @returns {Record<string, unknown>}
   */
  parseImportPayload(jsonText) {
    if (typeof jsonText !== 'string' || !jsonText.trim()) {
      throw new Error('导入内容不能为空');
    }
    const parsed = JSON.parse(jsonText);
    if (!this.isPlainObject(parsed) || !Array.isArray(parsed.masteredIds)) {
      throw new Error('学习档案格式无效，缺少 masteredIds 列表');
    }
    return parsed;
  }

  /** @param {unknown} candidate */
  isPlainObject(candidate) {
    return typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate);
  }
}
