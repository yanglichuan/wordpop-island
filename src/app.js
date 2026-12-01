import { VOCABULARY_ENTRIES, TOTAL_VOCABULARY_COUNT } from './data/vocabulary.js';
import { CATEGORY_MAP, GRADE_LABELS } from './data/categories.js';
import { StorageService } from './services/storageService.js';
import { SpeechService } from './services/speechService.js';
import { SoundService } from './services/soundService.js';
import { LearningStore } from './state/learningStore.js';
import { renderIslandsView } from './views/islandsView.js';
import { FlashcardViewController } from './views/flashcardView.js';
import { DictionaryViewController } from './views/dictionaryView.js';
import { GamesViewController } from './views/gamesView.js';
import { PetHouseViewController } from './views/petHouseView.js';
import { createElement, buildHighlightedSentenceNode, showToast, launchConfetti } from './utils/domHelpers.js';

/**
 * Top-level WordPop Island application controller.
 */
class WordPopApp {
  constructor() {
    this.storage = new StorageService();
    this.speech = new SpeechService();
    this.sound = new SoundService();
    this.store = new LearningStore(this.storage, VOCABULARY_ENTRIES);

    this.currentView = 'islands';
    this.viewRoot = document.getElementById('view-root');
    this.modalRoot = document.getElementById('word-modal-root');
    this.isModalOpen = false;
    this.modalWordList = VOCABULARY_ENTRIES;
    this.modalWordIndex = 0;

    const sharedDeps = {
      store: this.store,
      vocabulary: VOCABULARY_ENTRIES,
      speech: this.speech,
      sound: this.sound,
      onBadgeUnlock: (stickers) => this.announceStickers(stickers),
    };

    this.flashcardView = new FlashcardViewController(sharedDeps);
    this.dictionaryView = new DictionaryViewController({
      ...sharedDeps,
      onOpenWordModal: (entry, wordList) => this.openWordDetailModal(entry, wordList),
    });
    this.gamesView = new GamesViewController(sharedDeps);
    this.petHouseView = new PetHouseViewController(sharedDeps);
  }

  init() {
    this.bindHeaderControls();
    this.store.subscribe(() => this.syncTopHud());
    this.syncTopHud();
    this.navigateTo('islands');
  }

  bindHeaderControls() {
    document.getElementById('brand-home-btn')?.addEventListener('click', () => this.navigateTo('islands'));

    document.querySelectorAll('.nav-pill').forEach((button) => {
      button.addEventListener('click', () => {
        this.sound.playPop();
        this.navigateTo(button.dataset.view);
      });
    });

    const accentBtn = document.getElementById('accent-toggle-btn');
    accentBtn?.addEventListener('click', () => {
      const nextAccent = this.speech.accent === 'us' ? 'uk' : 'us';
      this.speech.setAccent(nextAccent);
      accentBtn.textContent = nextAccent === 'us' ? '🇺🇸 美音' : '🇬🇧 英音';
      this.sound.playPop();
      showToast(`已切换为${nextAccent === 'us' ? '美式发音 🇺🇸' : '英式发音 🇬🇧'}`, 'info');
    });

    const soundBtn = document.getElementById('sound-toggle-btn');
    soundBtn?.addEventListener('click', () => {
      this.sound.setMuted(!this.sound.isMuted);
      soundBtn.textContent = this.sound.isMuted ? '🔇' : '🔊';
      showToast(this.sound.isMuted ? '音效已关闭' : '音效已开启 🎵', 'info');
    });

    this.modalRoot?.addEventListener('click', (event) => {
      if (event.target === this.modalRoot) {
        this.closeWordModal();
      }
    });

    window.addEventListener('keydown', (event) => this.handleModalKeyDown(event));
  }

  syncTopHud() {
    const streakEl = document.getElementById('hud-streak-val');
    const coinsEl = document.getElementById('hud-coins-val');
    const masteredEl = document.getElementById('hud-mastered-val');

    if (streakEl) {
      streakEl.textContent = `${this.store.state.streakDays}天`;
    }
    if (coinsEl) {
      coinsEl.textContent = String(this.store.state.coins);
    }
    if (masteredEl) {
      masteredEl.textContent = `${this.store.state.masteredIds.length} / ${TOTAL_VOCABULARY_COUNT}`;
    }
  }

  navigateTo(viewName) {
    this.flashcardView.unmount();
    this.currentView = viewName;

    document.querySelectorAll('.nav-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });

    if (viewName === 'islands') {
      this.viewRoot.innerHTML = '';
      this.viewRoot.append(
        renderIslandsView({
          store: this.store,
          onOpenIsland: (catId) => {
            this.sound.playPop();
            this.flashcardView.openCategory(catId);
            this.navigateTo('flashcards');
          },
          onOpenView: (target) => this.navigateTo(target),
          onQuickGame: () => {
            this.navigateTo('games');
            this.gamesView.startQuickGame('bubble');
          },
        }),
      );
    } else if (viewName === 'flashcards') {
      this.flashcardView.mount(this.viewRoot);
    } else if (viewName === 'games') {
      this.gamesView.mount(this.viewRoot);
    } else if (viewName === 'dictionary') {
      this.dictionaryView.mount(this.viewRoot);
    } else if (viewName === 'pet') {
      this.petHouseView.mount(this.viewRoot);
    }
  }

  openWordDetailModal(entry, wordList = null) {
    if (Array.isArray(wordList) && wordList.length > 0) {
      this.modalWordList = wordList;
    }
    const foundIndex = this.modalWordList.findIndex((item) => item.id === entry.id);
    if (foundIndex >= 0) {
      this.modalWordIndex = foundIndex;
    } else {
      this.modalWordList = VOCABULARY_ENTRIES;
      this.modalWordIndex = Math.max(0, VOCABULARY_ENTRIES.findIndex((item) => item.id === entry.id));
    }

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.isModalOpen = true;
    this.renderWordDetailModal(this.modalWordList[this.modalWordIndex]);
  }

  stepModalWord(delta) {
    if (!this.isModalOpen || !this.modalWordList.length) {
      return;
    }
    this.sound.playPop();
    const total = this.modalWordList.length;
    this.modalWordIndex = (this.modalWordIndex + delta + total) % total;
    this.renderWordDetailModal(this.modalWordList[this.modalWordIndex]);
  }

  handleModalKeyDown(event) {
    if (!this.isModalOpen) {
      return;
    }
    const currentEntry = this.modalWordList[this.modalWordIndex];
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.stepModalWord(-1);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.stepModalWord(1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.closeWordModal();
    } else if (currentEntry && event.key.toLowerCase() === 'r') {
      this.speech.speak(currentEntry.w);
      this.store.recordListen();
    } else if (currentEntry && event.key === '1') {
      this.speech.speak(currentEntry.ex[0][0]);
      this.store.recordListen();
    } else if (currentEntry && event.key === '2') {
      this.speech.speak(currentEntry.ex[1][0]);
      this.store.recordListen();
    }
  }

  renderWordDetailModal(entry) {
    const island = CATEGORY_MAP[entry.cat];
    const isMastered = this.store.isMastered(entry.id);
    const isBookmarked = this.store.isBookmarked(entry.id);
    const positionLabel = `${this.modalWordIndex + 1} / ${this.modalWordList.length}`;

    const card = createElement('div', { className: 'modal-card' }, [
      createElement('div', { className: 'card-meta-row' }, [
        createElement('span', { className: 'tag-pill', textContent: `${island?.emoji || ''} ${island?.title || entry.cat} · ${GRADE_LABELS[entry.grade]} (${positionLabel})` }),
        createElement('button', {
          className: 'toy-btn toy-btn-sm',
          type: 'button',
          textContent: '✖ 关闭',
          onClick: () => this.closeWordModal(),
        }),
      ]),
      createElement('div', { className: 'card-center-word' }, [
        createElement('div', { className: 'word-big-emoji', textContent: entry.e }),
        createElement('div', { className: 'word-big-text', textContent: entry.w }),
        createElement('div', { className: 'word-phonetic-row' }, [
          createElement('span', { className: 'pos-badge', textContent: entry.pos }),
          createElement('span', { textContent: entry.p }),
        ]),
        createElement('div', { className: 'word-zh-big', textContent: entry.zh }),
        createElement('div', { className: 'audio-controls-row' }, [
          createElement('button', {
            className: 'toy-btn toy-btn-mint toy-btn-sm',
            type: 'button',
            textContent: '🔊 正常读',
            onClick: () => this.speech.speak(entry.w, { isSlow: false }),
          }),
          createElement('button', {
            className: 'toy-btn toy-btn-honey toy-btn-sm',
            type: 'button',
            textContent: '🐌 慢速读',
            onClick: () => this.speech.speak(entry.w, { isSlow: true }),
          }),
        ]),
      ]),
      createElement('div', { className: 'examples-box' }, [
        this.buildModalExampleItem(1, entry.ex[0], entry.w),
        this.buildModalExampleItem(2, entry.ex[1], entry.w),
      ]),
      this.buildModalActionRow(entry, isMastered, isBookmarked),
      createElement('p', {
        className: 'shortcut-hint',
        textContent: '⌨️ 方向键 ←/→/↑/↓ 切换单词 · R 读单词 · 1/2 读例句 · Esc 关闭',
      }),
    ]);

    this.modalRoot.innerHTML = '';
    this.modalRoot.append(card);
    this.modalRoot.classList.remove('is-hidden');
    this.modalRoot.setAttribute('aria-hidden', 'false');
  }

  buildModalActionRow(entry, isMastered, isBookmarked) {
    return createElement('div', { className: 'flashcard-actions', style: { marginTop: '14px' } }, [
      createElement('button', {
        className: 'toy-btn toy-btn-sm',
        type: 'button',
        textContent: '⬅️ 上一个',
        onClick: () => this.stepModalWord(-1),
      }),
      createElement('button', {
        className: `toy-btn toy-btn-sm ${isMastered ? 'toy-btn-apple' : 'toy-btn-coral'}`,
        type: 'button',
        textContent: isMastered ? '⭐ 已掌握' : '⭐ 标记已掌握 (+5币)',
        onClick: () => {
          const { isNowMastered, newStickers } = this.store.toggleMastered(entry.id);
          if (isNowMastered) {
            this.sound.playSuccess();
            launchConfetti(18);
          }
          if (newStickers.length) {
            this.announceStickers(newStickers);
          }
          this.renderWordDetailModal(entry);
          if (this.currentView === 'dictionary') {
            this.dictionaryView.render();
          }
        },
      }),
      createElement('button', {
        className: `toy-btn toy-btn-sm ${isBookmarked ? 'toy-btn-honey' : ''}`,
        type: 'button',
        textContent: isBookmarked ? '📌 已收藏' : '📌 生词本',
        onClick: () => {
          this.store.toggleBookmark(entry.id);
          this.sound.playPop();
          this.renderWordDetailModal(entry);
          if (this.currentView === 'dictionary') {
            this.dictionaryView.render();
          }
        },
      }),
      createElement('button', {
        className: 'toy-btn toy-btn-sm toy-btn-mint',
        type: 'button',
        textContent: '下一个 ➡️',
        onClick: () => this.stepModalWord(1),
      }),
    ]);
  }

  buildModalExampleItem(num, pair, targetWord) {
    return createElement('div', { className: 'example-item' }, [
      createElement('span', { className: 'example-num', textContent: String(num) }),
      createElement('div', { className: 'example-body' }, [
        buildHighlightedSentenceNode(pair[0], targetWord),
        createElement('span', { className: 'example-zh-text', textContent: pair[1] }),
      ]),
      createElement('button', {
        className: 'toy-btn toy-btn-sm toy-btn-honey',
        type: 'button',
        textContent: '🔊',
        onClick: () => {
          this.speech.speak(pair[0]);
          this.store.recordListen();
        },
      }),
    ]);
  }

  closeWordModal() {
    this.isModalOpen = false;
    this.modalRoot.classList.add('is-hidden');
    this.modalRoot.setAttribute('aria-hidden', 'true');
  }

  announceStickers(stickers) {
    this.sound.playFanfare();
    launchConfetti(42);
    for (const sticker of stickers) {
      showToast(`🏅 解锁新贴纸：${sticker.emoji} ${sticker.title}！`, 'success');
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new WordPopApp();
  app.init();
});
