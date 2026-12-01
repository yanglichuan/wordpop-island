import { ISLAND_CATEGORIES, CATEGORY_MAP, GRADE_LABELS } from '../data/categories.js';
import { filterVocabulary, shuffleArray } from '../utils/wordFilters.js';
import { createElement, buildHighlightedSentenceNode, showToast, launchConfetti } from '../utils/domHelpers.js';

/**
 * Interactive 3D flip flashcard study studio with spoken words + 2 spoken highlighted examples.
 */
export class FlashcardViewController {
  /**
   * @param {{ store: object, vocabulary: ReadonlyArray<object>, speech: object, sound: object, onBadgeUnlock: (stickers: object[]) => void }} deps
   */
  constructor(deps) {
    this.store = deps.store;
    this.vocabulary = deps.vocabulary;
    this.speech = deps.speech;
    this.sound = deps.sound;
    this.onBadgeUnlock = deps.onBadgeUnlock;

    this.selectedCategory = 'food';
    this.selectedGrade = 'all';
    this.selectedStatus = 'all';
    this.deck = [];
    this.currentIndex = 0;
    this.isFlipped = false;
    this.isShowingChineseOnFront = true;
    this.container = null;
    this.handleKeyDown = this.onKeyDown.bind(this);
  }

  /** @param {string} categoryId */
  openCategory(categoryId) {
    this.selectedCategory = categoryId;
    this.selectedGrade = 'all';
    this.selectedStatus = 'all';
    this.rebuildDeck(false);
  }

  rebuildDeck(shouldShuffle = false) {
    const filtered = filterVocabulary(
      this.vocabulary,
      { categoryId: this.selectedCategory, grade: this.selectedGrade, status: this.selectedStatus },
      this.store.state,
    );
    this.deck = shouldShuffle ? shuffleArray(filtered) : filtered;
    this.currentIndex = 0;
    this.isFlipped = false;
  }

  mount(hostElement) {
    this.container = hostElement;
    if (!this.deck.length) {
      this.rebuildDeck(false);
    }
    window.addEventListener('keydown', this.handleKeyDown);
    this.render();
  }

  unmount() {
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  render() {
    if (!this.container) {
      return;
    }
    this.container.innerHTML = '';
    const wrapper = createElement('div', { className: 'view-enter' });
    wrapper.append(this.buildToolbar());

    if (!this.deck.length) {
      wrapper.append(this.buildEmptyState());
      this.container.append(wrapper);
      return;
    }

    const currentWord = this.deck[this.currentIndex];
    wrapper.append(this.buildStage(currentWord));
    this.container.append(wrapper);
  }

  buildToolbar() {
    const categorySelect = createElement(
      'select',
      {
        className: 'toy-select',
        'aria-label': '选择主题岛屿',
        onChange: (event) => {
          this.selectedCategory = event.target.value;
          this.rebuildDeck(false);
          this.render();
        },
      },
      [
        createElement('option', { value: 'all', textContent: '🌍 全部 1500 词', selected: this.selectedCategory === 'all' }),
        ...ISLAND_CATEGORIES.map((island) =>
          createElement('option', {
            value: island.id,
            textContent: `${island.emoji} ${island.title}`,
            selected: this.selectedCategory === island.id,
          }),
        ),
      ],
    );

    const gradeSelect = createElement(
      'select',
      {
        className: 'toy-select',
        'aria-label': '选择年级',
        onChange: (event) => {
          this.selectedGrade = event.target.value;
          this.rebuildDeck(false);
          this.render();
        },
      },
      [
        createElement('option', { value: 'all', textContent: '🎓 全部年级', selected: this.selectedGrade === 'all' }),
        ...Object.entries(GRADE_LABELS).map(([gradeNum, label]) =>
          createElement('option', {
            value: gradeNum,
            textContent: `📘 ${label}`,
            selected: String(this.selectedGrade) === gradeNum,
          }),
        ),
      ],
    );

    const statusSelect = createElement(
      'select',
      {
        className: 'toy-select',
        'aria-label': '筛选学习状态',
        onChange: (event) => {
          this.selectedStatus = event.target.value;
          this.rebuildDeck(false);
          this.render();
        },
      },
      [
        createElement('option', { value: 'all', textContent: '📚 全部单词', selected: this.selectedStatus === 'all' }),
        createElement('option', { value: 'unmastered', textContent: '🌱 未掌握', selected: this.selectedStatus === 'unmastered' }),
        createElement('option', { value: 'mastered', textContent: '⭐ 已掌握', selected: this.selectedStatus === 'mastered' }),
        createElement('option', { value: 'bookmarked', textContent: '📌 我的生词本', selected: this.selectedStatus === 'bookmarked' }),
      ],
    );

    return createElement('div', { className: 'flashcard-toolbar' }, [
      createElement('div', { className: 'toolbar-group' }, [categorySelect, gradeSelect, statusSelect]),
      createElement('div', { className: 'toolbar-group' }, [
        createElement('button', {
          className: 'toy-btn toy-btn-sm',
          type: 'button',
          textContent: this.isShowingChineseOnFront ? '👀 隐藏正面中文' : '👀 显示正面中文',
          onClick: () => {
            this.isShowingChineseOnFront = !this.isShowingChineseOnFront;
            this.render();
          },
        }),
        createElement('button', {
          className: 'toy-btn toy-btn-sm toy-btn-honey',
          type: 'button',
          textContent: '🔀 随机打乱',
          onClick: () => {
            this.sound.playPop();
            this.rebuildDeck(true);
            this.render();
          },
        }),
      ]),
    ]);
  }

  buildStage(wordEntry) {
    const isMastered = this.store.isMastered(wordEntry.id);
    const isBookmarked = this.store.isBookmarked(wordEntry.id);
    const island = CATEGORY_MAP[wordEntry.cat];

    const flipCard = createElement('div', {
      className: `flip-card ${this.isFlipped ? 'is-flipped' : ''}`,
      id: 'active-flashcard',
    }, [
      this.buildFrontFace(wordEntry, island, isMastered),
      this.buildBackFace(wordEntry, island),
    ]);

    return createElement('div', { className: 'flashcard-stage' }, [
      createElement('div', { className: 'flashcard-counter-bar' }, [
        createElement('span', { textContent: `第 ${this.currentIndex + 1} / ${this.deck.length} 个单词` }),
        createElement('span', { textContent: isMastered ? '✅ 已掌握' : '✨ 点击卡片翻转看 2 句例句' }),
      ]),
      createElement('div', { className: 'flip-scene' }, [flipCard]),
      this.buildActionRow(wordEntry, isMastered, isBookmarked),
      createElement('p', {
        className: 'shortcut-hint',
        textContent: '⌨️ 快捷键：空格翻面 · ←/→ 切换单词 · R 读单词 · 1/2 读例句',
      }),
    ]);
  }

  buildFrontFace(wordEntry, island, isMastered) {
    const face = createElement('div', {
      className: 'flip-face flip-face-front',
      onClick: (event) => {
        if (!event.target.closest('button')) {
          this.flipCard();
        }
      },
    });

    const header = createElement('div', { className: 'card-meta-row' }, [
      createElement('span', {
        className: 'tag-pill',
        style: { backgroundColor: island?.softBg || '#FFF6DF' },
        textContent: `${island?.emoji || '✨'} ${island?.title || wordEntry.cat}`,
      }),
      createElement('span', {
        className: 'tag-pill',
        textContent: `${GRADE_LABELS[wordEntry.grade] || `${wordEntry.grade}年级`} ${isMastered ? '· ⭐已会' : ''}`,
      }),
    ]);

    const center = createElement('div', { className: 'card-center-word' }, [
      createElement('div', { className: 'word-big-emoji', textContent: wordEntry.e }),
      createElement('div', { className: 'word-big-text', textContent: wordEntry.w }),
      createElement('div', { className: 'word-phonetic-row' }, [
        createElement('span', { className: 'pos-badge', textContent: wordEntry.pos }),
        createElement('span', { textContent: wordEntry.p }),
      ]),
      this.isShowingChineseOnFront
        ? createElement('div', { className: 'word-zh-big', textContent: wordEntry.zh })
        : createElement('div', { className: 'dict-word-sub', style: { marginTop: '12px' }, textContent: '（已隐藏中文，翻面查看释义和例句~）' }),
    ]);

    const audioRow = createElement('div', { className: 'audio-controls-row' }, [
      createElement('button', {
        className: 'toy-btn toy-btn-mint toy-btn-sm',
        type: 'button',
        textContent: '🔊 正常朗读',
        onClick: () => this.speakText(wordEntry.w, false),
      }),
      createElement('button', {
        className: 'toy-btn toy-btn-honey toy-btn-sm',
        type: 'button',
        textContent: '🐌 慢速跟读',
        onClick: () => this.speakText(wordEntry.w, true),
      }),
      createElement('button', {
        className: 'toy-btn toy-btn-berry toy-btn-sm',
        type: 'button',
        textContent: '🔄 翻看 2 句例句',
        onClick: () => this.flipCard(),
      }),
    ]);

    face.append(header, center, audioRow);
    return face;
  }

  buildBackFace(wordEntry, island) {
    const face = createElement('div', {
      className: 'flip-face flip-face-back',
      onClick: (event) => {
        if (!event.target.closest('button')) {
          this.flipCard();
        }
      },
    });

    const header = createElement('div', { className: 'card-meta-row' }, [
      createElement('strong', {
        className: 'display-font',
        style: { fontSize: '22px' },
        textContent: `${wordEntry.e} ${wordEntry.w} · ${wordEntry.zh}`,
      }),
      createElement('span', { className: 'tag-pill', textContent: `${island?.emoji || ''} ${wordEntry.pos} ${wordEntry.p}` }),
    ]);

    const examplesBox = createElement('div', { className: 'examples-box' }, [
      this.buildExampleRow(1, wordEntry.ex[0], wordEntry.w),
      this.buildExampleRow(2, wordEntry.ex[1], wordEntry.w),
    ]);

    const footer = createElement('div', { className: 'audio-controls-row' }, [
      createElement('button', {
        className: 'toy-btn toy-btn-mint toy-btn-sm',
        type: 'button',
        textContent: '🔊 读单词',
        onClick: () => this.speakText(wordEntry.w, false),
      }),
      createElement('button', {
        className: 'toy-btn toy-btn-sm',
        type: 'button',
        textContent: '🔄 翻回正面',
        onClick: () => this.flipCard(),
      }),
    ]);

    face.append(header, examplesBox, footer);
    return face;
  }

  buildExampleRow(orderNumber, examplePair, targetWord) {
    const [englishSentence, chineseSentence] = examplePair;
    return createElement('div', { className: 'example-item' }, [
      createElement('span', { className: 'example-num', textContent: String(orderNumber) }),
      createElement('div', { className: 'example-body' }, [
        buildHighlightedSentenceNode(englishSentence, targetWord),
        createElement('span', { className: 'example-zh-text', textContent: chineseSentence }),
      ]),
      createElement('button', {
        className: 'toy-btn toy-btn-sm toy-btn-honey',
        type: 'button',
        title: `朗读例句 ${orderNumber}`,
        textContent: '🔊',
        onClick: () => this.speakText(englishSentence, false),
      }),
    ]);
  }

  buildActionRow(wordEntry, isMastered, isBookmarked) {
    return createElement('div', { className: 'flashcard-actions' }, [
      createElement('button', {
        className: 'toy-btn',
        type: 'button',
        textContent: '⬅️ 上一个',
        onClick: () => this.stepCard(-1),
      }),
      createElement('button', {
        className: `toy-btn ${isMastered ? 'toy-btn-apple' : 'toy-btn-coral'}`,
        type: 'button',
        textContent: isMastered ? '⭐ 已掌握（点击取消）' : '⭐ 我学会啦 (+5币)',
        onClick: () => this.handleToggleMastered(wordEntry),
      }),
      createElement('button', {
        className: `toy-btn ${isBookmarked ? 'toy-btn-honey' : ''}`,
        type: 'button',
        textContent: isBookmarked ? '📌 已在生词本' : '📌 加入生词本',
        onClick: () => this.handleToggleBookmark(wordEntry),
      }),
      createElement('button', {
        className: 'toy-btn toy-btn-mint',
        type: 'button',
        textContent: '下一个 ➡️',
        onClick: () => this.stepCard(1),
      }),
    ]);
  }

  buildEmptyState() {
    return createElement('div', { className: 'story-panel game-result-panel' }, [
      createElement('div', { style: { fontSize: '52px' }, textContent: '🔍' }),
      createElement('h2', { textContent: '当前筛选条件下没有单词哦~' }),
      createElement('p', { textContent: '试试切换其他主题岛屿，或者把状态改回“全部单词”吧！' }),
      createElement('button', {
        className: 'toy-btn toy-btn-coral',
        type: 'button',
        textContent: '查看全部 1500 词',
        onClick: () => {
          this.selectedCategory = 'all';
          this.selectedGrade = 'all';
          this.selectedStatus = 'all';
          this.rebuildDeck(false);
          this.render();
        },
      }),
    ]);
  }

  flipCard() {
    this.isFlipped = !this.isFlipped;
    this.sound.playFlip();
    const cardEl = document.getElementById('active-flashcard');
    if (cardEl) {
      cardEl.classList.toggle('is-flipped', this.isFlipped);
    }
  }

  stepCard(delta) {
    if (!this.deck.length) {
      return;
    }
    this.sound.playPop();
    this.currentIndex = (this.currentIndex + delta + this.deck.length) % this.deck.length;
    this.isFlipped = false;
    this.render();
  }

  speakText(text, isSlow) {
    this.speech.speak(text, { isSlow });
    const { newStickers } = this.store.recordListen();
    if (newStickers.length) {
      this.onBadgeUnlock(newStickers);
    }
  }

  handleToggleMastered(wordEntry) {
    const { isNowMastered, newStickers } = this.store.toggleMastered(wordEntry.id);
    if (isNowMastered) {
      this.sound.playSuccess();
      launchConfetti(20);
      showToast(`太棒了！学会了 "${wordEntry.w}"，获得 +5 星星币 🪙`, 'success');
    } else {
      this.sound.playPop();
    }
    if (newStickers.length) {
      this.onBadgeUnlock(newStickers);
    }
    this.render();
  }

  handleToggleBookmark(wordEntry) {
    const { isNowBookmarked, newStickers } = this.store.toggleBookmark(wordEntry.id);
    this.sound.playPop();
    showToast(isNowBookmarked ? `已将 "${wordEntry.w}" 收入生词本 📌` : `已移出生词本`, 'info');
    if (newStickers.length) {
      this.onBadgeUnlock(newStickers);
    }
    this.render();
  }

  onKeyDown(event) {
    if (event.target.matches('input, select, textarea') || !this.deck.length) {
      return;
    }
    const wordEntry = this.deck[this.currentIndex];
    if (event.code === 'Space') {
      event.preventDefault();
      this.flipCard();
    } else if (event.key === 'ArrowRight') {
      this.stepCard(1);
    } else if (event.key === 'ArrowLeft') {
      this.stepCard(-1);
    } else if (event.key.toLowerCase() === 'r') {
      this.speakText(wordEntry.w, false);
    } else if (event.key === '1') {
      this.speakText(wordEntry.ex[0][0], false);
    } else if (event.key === '2') {
      this.speakText(wordEntry.ex[1][0], false);
    }
  }
}
