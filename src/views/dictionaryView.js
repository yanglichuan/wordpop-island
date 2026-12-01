import { ISLAND_CATEGORIES, CATEGORY_MAP, GRADE_LABELS } from '../data/categories.js';
import { filterVocabulary } from '../utils/wordFilters.js';
import { createElement } from '../utils/domHelpers.js';

const PAGE_SIZE = 36;

/**
 * Searchable, filterable 1,500-word interactive dictionary and personal notebook.
 */
export class DictionaryViewController {
  /**
   * @param {{ store: object, vocabulary: ReadonlyArray<object>, speech: object, sound: object, onOpenWordModal: (entry: object) => void }} deps
   */
  constructor(deps) {
    this.store = deps.store;
    this.vocabulary = deps.vocabulary;
    this.speech = deps.speech;
    this.sound = deps.sound;
    this.onOpenWordModal = deps.onOpenWordModal;

    this.query = '';
    this.categoryId = 'all';
    this.grade = 'all';
    this.status = 'all';
    this.page = 1;
    this.container = null;
    this.currentFilteredEntries = [];
  }

  mount(hostElement) {
    this.container = hostElement;
    this.render();
  }

  render() {
    if (!this.container) {
      return;
    }
    const filtered = filterVocabulary(
      this.vocabulary,
      { query: this.query, categoryId: this.categoryId, grade: this.grade, status: this.status },
      this.store.state,
    );
    this.currentFilteredEntries = filtered;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    this.page = Math.min(this.page, totalPages);
    const startIdx = (this.page - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

    this.container.innerHTML = '';
    const wrapper = createElement('div', { className: 'view-enter' }, [
      this.buildHeader(filtered.length),
      this.buildFilterBar(),
      pageItems.length ? this.buildGrid(pageItems) : this.buildEmptyResult(),
      totalPages > 1 ? this.buildPagination(totalPages) : null,
    ]);
    this.container.append(wrapper);
  }

  buildHeader(matchCount) {
    return createElement('div', { className: 'section-head' }, [
      createElement('div', {}, [
        createElement('h2', { textContent: '📖 1500 小学核心单词全景词典' }),
        createElement('p', { textContent: '点击任意单词卡片可查看完整音标、2 句情景例句并点读发音！' }),
      ]),
      createElement('span', { className: 'tag-pill', textContent: `共找到 ${matchCount} 个单词` }),
    ]);
  }

  buildFilterBar() {
    const searchInput = createElement('input', {
      className: 'toy-input',
      type: 'search',
      placeholder: '🔍 搜英文、中文或例句关键词（如 apple / 苹果）...',
      value: this.query,
      onInput: (event) => {
        this.query = event.target.value;
        this.page = 1;
        this.renderGridOnly();
      },
    });

    const catSelect = createElement(
      'select',
      {
        className: 'toy-select',
        onChange: (event) => {
          this.categoryId = event.target.value;
          this.page = 1;
          this.render();
        },
      },
      [
        createElement('option', { value: 'all', textContent: '🏝️ 全部岛屿', selected: this.categoryId === 'all' }),
        ...ISLAND_CATEGORIES.map((island) =>
          createElement('option', {
            value: island.id,
            textContent: `${island.emoji} ${island.title}`,
            selected: this.categoryId === island.id,
          }),
        ),
      ],
    );

    const gradeSelect = createElement(
      'select',
      {
        className: 'toy-select',
        onChange: (event) => {
          this.grade = event.target.value;
          this.page = 1;
          this.render();
        },
      },
      [
        createElement('option', { value: 'all', textContent: '🎓 全部年级', selected: this.grade === 'all' }),
        ...Object.entries(GRADE_LABELS).map(([gradeNum, label]) =>
          createElement('option', { value: gradeNum, textContent: label, selected: String(this.grade) === gradeNum }),
        ),
      ],
    );

    const statusSelect = createElement(
      'select',
      {
        className: 'toy-select',
        onChange: (event) => {
          this.status = event.target.value;
          this.page = 1;
          this.render();
        },
      },
      [
        createElement('option', { value: 'all', textContent: '📚 全部状态', selected: this.status === 'all' }),
        createElement('option', { value: 'bookmarked', textContent: '📌 生词本', selected: this.status === 'bookmarked' }),
        createElement('option', { value: 'mastered', textContent: '⭐ 已掌握', selected: this.status === 'mastered' }),
        createElement('option', { value: 'unmastered', textContent: '🌱 未掌握', selected: this.status === 'unmastered' }),
      ],
    );

    return createElement('div', { className: 'dict-filters' }, [searchInput, catSelect, gradeSelect, statusSelect]);
  }

  renderGridOnly() {
    const existingGrid = this.container?.querySelector('.dict-grid, .empty-dict-box');
    const existingPager = this.container?.querySelector('.pagination-bar');
    const countPill = this.container?.querySelector('.section-head .tag-pill');
    const filtered = filterVocabulary(
      this.vocabulary,
      { query: this.query, categoryId: this.categoryId, grade: this.grade, status: this.status },
      this.store.state,
    );
    this.currentFilteredEntries = filtered;
    if (countPill) {
      countPill.textContent = `共找到 ${filtered.length} 个单词`;
    }
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const pageItems = filtered.slice(0, PAGE_SIZE);
    const nextGrid = pageItems.length ? this.buildGrid(pageItems) : this.buildEmptyResult();
    existingGrid?.replaceWith(nextGrid);
    existingPager?.remove();
    if (totalPages > 1) {
      this.container.firstChild?.append(this.buildPagination(totalPages));
    }
  }

  buildGrid(entries) {
    const grid = createElement('div', { className: 'dict-grid' });
    for (const entry of entries) {
      grid.append(this.buildWordCard(entry));
    }
    return grid;
  }

  buildWordCard(entry) {
    const isMastered = this.store.isMastered(entry.id);
    const isBookmarked = this.store.isBookmarked(entry.id);
    const island = CATEGORY_MAP[entry.cat];

    return createElement(
      'article',
      {
        className: `dict-word-card ${isMastered ? 'is-mastered' : ''}`,
        onClick: (event) => {
          if (!event.target.closest('button')) {
            this.sound.playPop();
            this.onOpenWordModal(entry, this.currentFilteredEntries);
          }
        },
      },
      [
        createElement('div', { className: 'dict-card-head' }, [
          createElement('div', { className: 'dict-word-main' }, [
            createElement('span', { className: 'dict-word-emoji', textContent: entry.e }),
            createElement('div', {}, [
              createElement('div', { className: 'dict-word-title', textContent: entry.w }),
              createElement('div', { className: 'dict-word-sub', textContent: `${entry.pos} ${entry.zh} · ${entry.p}` }),
            ]),
          ]),
          createElement('button', {
            className: 'toy-btn toy-btn-sm toy-btn-honey',
            type: 'button',
            title: '朗读单词',
            textContent: '🔊',
            onClick: () => {
              this.speech.speak(entry.w);
              this.store.recordListen();
            },
          }),
        ]),
        createElement('div', { className: 'dict-example-preview', textContent: `💬 ${entry.ex[0][0]}` }),
        createElement('div', { className: 'card-meta-row' }, [
          createElement('span', { className: 'dict-word-sub', textContent: `${island?.emoji || ''} ${GRADE_LABELS[entry.grade]}` }),
          createElement('span', { className: 'dict-word-sub', textContent: `${isMastered ? '⭐已会 ' : ''}${isBookmarked ? '📌收藏' : '点击看2句例句 →'}` }),
        ]),
      ],
    );
  }

  buildEmptyResult() {
    return createElement('div', { className: 'story-panel game-result-panel empty-dict-box' }, [
      createElement('div', { style: { fontSize: '46px' }, textContent: '🐣' }),
      createElement('h3', { textContent: '没有找到匹配的单词' }),
      createElement('p', { textContent: '换个关键词或清空筛选条件试试吧！' }),
    ]);
  }

  buildPagination(totalPages) {
    return createElement('div', { className: 'pagination-bar' }, [
      createElement('button', {
        className: 'toy-btn toy-btn-sm',
        type: 'button',
        disabled: this.page <= 1,
        textContent: '⬅️ 上一页',
        onClick: () => {
          this.page -= 1;
          this.render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      }),
      createElement('span', { className: 'tag-pill', textContent: `第 ${this.page} / ${totalPages} 页` }),
      createElement('button', {
        className: 'toy-btn toy-btn-sm toy-btn-mint',
        type: 'button',
        disabled: this.page >= totalPages,
        textContent: '下一页 ➡️',
        onClick: () => {
          this.page += 1;
          this.render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      }),
    ]);
  }
}
