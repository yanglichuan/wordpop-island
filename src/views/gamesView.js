import { ISLAND_CATEGORIES } from '../data/categories.js';
import { createMascotElement } from '../components/mascotSvg.js';
import { shuffleArray, pickDistractors, createBlankedSentence } from '../utils/wordFilters.js';
import { createElement, showToast, launchConfetti } from '../utils/domHelpers.js';

const GAME_MODES = Object.freeze([
  { id: 'bubble', emoji: '🎈', title: '听音戳泡泡', desc: '听纯正发音或看中文，快速戳中对应的英文泡泡！', bg: '#FFF0F0', btnClass: 'toy-btn-coral' },
  { id: 'spelling', emoji: '🚂', title: '拼写小火车', desc: '按顺序点击彩色字母车厢，拼出正确的单词！', bg: '#FFF7DF', btnClass: 'toy-btn-honey' },
  { id: 'memory', emoji: '🃏', title: '萌趣连连看', desc: '把英文单词和它的中文意思配对消除，挑战最快通关！', bg: '#E9FAF8', btnClass: 'toy-btn-mint' },
  { id: 'fillin', emoji: '📖', title: '例句填空屋', desc: '从 3000 句真实例句中选词填空，把小故事补完整！', bg: '#F2EFFF', btnClass: 'toy-btn-berry' },
]);

const ROUND_QUESTION_COUNT = 8;
const MEMORY_PAIR_COUNT = 6;

/**
 * Interactive Games Hub hosting 4 kid-friendly vocabulary mini-games.
 */
export class GamesViewController {
  /**
   * @param {{ store: object, vocabulary: ReadonlyArray<object>, speech: object, sound: object, onBadgeUnlock: (stickers: object[]) => void }} deps
   */
  constructor(deps) {
    this.store = deps.store;
    this.vocabulary = deps.vocabulary;
    this.speech = deps.speech;
    this.sound = deps.sound;
    this.onBadgeUnlock = deps.onBadgeUnlock;

    this.selectedCategory = 'all';
    this.activeGame = null;
    this.session = null;
    this.container = null;
  }

  mount(hostElement) {
    this.container = hostElement;
    this.activeGame = null;
    this.session = null;
    this.render();
  }

  /** @param {string} modeId */
  startQuickGame(modeId = 'bubble') {
    this.startGame(modeId);
  }

  getActivePool() {
    if (this.selectedCategory === 'all') {
      return this.vocabulary;
    }
    const subset = this.vocabulary.filter((entry) => entry.cat === this.selectedCategory);
    return subset.length >= 8 ? subset : this.vocabulary;
  }

  render() {
    if (!this.container) {
      return;
    }
    this.container.innerHTML = '';
    if (!this.activeGame) {
      this.container.append(this.buildHubView());
      return;
    }
    if (this.session?.isFinished) {
      this.container.append(this.buildResultView());
      return;
    }
    this.container.append(this.buildActiveGameView());
  }

  buildHubView() {
    const scopeSelect = createElement(
      'select',
      {
        className: 'toy-select',
        onChange: (event) => {
          this.selectedCategory = event.target.value;
        },
      },
      [
        createElement('option', { value: 'all', textContent: '🌍 全岛 1500 词随机出题', selected: this.selectedCategory === 'all' }),
        ...ISLAND_CATEGORIES.map((island) =>
          createElement('option', {
            value: island.id,
            textContent: `${island.emoji} 只考「${island.title}」`,
            selected: this.selectedCategory === island.id,
          }),
        ),
      ],
    );

    const grid = createElement('div', { className: 'games-hub-grid' });
    for (const mode of GAME_MODES) {
      grid.append(
        createElement('article', { className: 'game-mode-card', style: { backgroundColor: mode.bg } }, [
          createElement('span', { className: 'game-mode-emoji', textContent: mode.emoji }),
          createElement('h3', { textContent: mode.title }),
          createElement('p', { className: 'island-subtitle', textContent: mode.desc }),
          createElement('button', {
            className: `toy-btn ${mode.btnClass}`,
            type: 'button',
            style: { marginTop: 'auto' },
            textContent: '🚀 开始挑战',
            onClick: () => this.startGame(mode.id),
          }),
        ]),
      );
    }

    return createElement('div', { className: 'view-enter' }, [
      createElement('div', { className: 'section-head' }, [
        createElement('div', {}, [
          createElement('h2', { textContent: '🎮 泡泡岛游乐场' }),
          createElement('p', { textContent: '边玩边记 1500 词，连击越高赚的星星币越多！' }),
        ]),
        scopeSelect,
      ]),
      grid,
    ]);
  }

  startGame(modeId) {
    this.sound.playPop();
    this.activeGame = modeId;
    const pool = this.getActivePool();
    const candidates = modeId === 'spelling'
      ? pool.filter((item) => /^[a-zA-Z]{2,11}$/.test(item.w))
      : pool;
    const picked = shuffleArray(candidates).slice(0, modeId === 'memory' ? MEMORY_PAIR_COUNT : ROUND_QUESTION_COUNT);

    this.session = {
      questions: picked,
      index: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      correctIds: [],
      isLocked: false,
      isFinished: false,
      spellingTyped: [],
      spellingTiles: [],
      memoryCards: modeId === 'memory' ? this.buildMemoryDeck(picked) : [],
      memorySelected: [],
      memoryMatchedIds: new Set(),
      memoryMistakes: 0,
    };

    if (modeId === 'spelling') {
      this.prepareSpellingRound();
    }
    this.render();
    if (modeId === 'bubble' && picked[0]) {
      this.speech.speak(picked[0].w);
    }
  }

  buildMemoryDeck(entries) {
    const cards = [];
    for (const entry of entries) {
      cards.push({ uid: `${entry.id}-en`, pairId: entry.id, kind: 'en', label: entry.w, sub: entry.p, emoji: entry.e });
      cards.push({ uid: `${entry.id}-zh`, pairId: entry.id, kind: 'zh', label: entry.zh, sub: entry.pos, emoji: '✨' });
    }
    return shuffleArray(cards);
  }

  prepareSpellingRound() {
    const wordEntry = this.session.questions[this.session.index];
    if (!wordEntry) {
      return;
    }
    const letters = wordEntry.w.toLowerCase().split('');
    this.session.spellingTyped = [];
    this.session.spellingTiles = shuffleArray(letters.map((char, idx) => ({ id: `${idx}-${char}`, char, isUsed: false })));
  }

  buildActiveGameView() {
    const modeMeta = GAME_MODES.find((item) => item.id === this.activeGame);
    const hud = createElement('div', { className: 'game-hud-bar' }, [
      createElement('button', {
        className: 'toy-btn toy-btn-sm',
        type: 'button',
        textContent: '⬅️ 返回游乐场',
        onClick: () => {
          this.activeGame = null;
          this.render();
        },
      }),
      createElement('span', { textContent: `${modeMeta.emoji} ${modeMeta.title}` }),
      createElement('span', { textContent: `⭐ 得分：${this.session.score} · 🔥 连击：${this.session.combo}` }),
    ]);

    const body = this.renderGameBody();
    return createElement('div', { className: 'game-arena view-enter' }, [hud, body]);
  }

  renderGameBody() {
    if (this.activeGame === 'bubble') {
      return this.buildBubbleRound();
    }
    if (this.activeGame === 'spelling') {
      return this.buildSpellingRound();
    }
    if (this.activeGame === 'memory') {
      return this.buildMemoryBoard();
    }
    return this.buildFillInRound();
  }

  buildBubbleRound() {
    const target = this.session.questions[this.session.index];
    const distractors = pickDistractors(this.getActivePool(), target, 3);
    const options = shuffleArray([target, ...distractors]);

    const prompt = createElement('div', { className: 'game-prompt-box' }, [
      createElement('span', { className: 'tag-pill', textContent: `第 ${this.session.index + 1} / ${this.session.questions.length} 题` }),
      createElement('div', { style: { fontSize: '52px', margin: '8px 0' }, textContent: target.e }),
      createElement('h2', { textContent: `${target.zh}（${target.pos}）` }),
      createElement('div', { className: 'audio-controls-row' }, [
        createElement('button', {
          className: 'toy-btn toy-btn-sm toy-btn-mint',
          type: 'button',
          textContent: '🔊 再听一遍发音',
          onClick: () => this.speech.speak(target.w),
        }),
      ]),
    ]);

    const choices = createElement('div', { className: 'bubbles-arena' });
    for (const option of options) {
      const btn = createElement('button', {
        className: 'bubble-choice',
        type: 'button',
        onClick: () => this.handleMultipleChoiceAnswer(btn, option.id === target.id, target),
      }, [
        createElement('span', { textContent: option.w }),
        createElement('small', { className: 'dict-word-sub', textContent: option.p }),
      ]);
      choices.append(btn);
    }
    return createElement('div', {}, [prompt, choices]);
  }

  buildFillInRound() {
    const target = this.session.questions[this.session.index];
    const [englishExample, chineseExample] = target.ex[this.session.index % 2];
    const { maskedSentence, hasBlank } = createBlankedSentence(englishExample, target.w);
    const displaySentence = hasBlank ? maskedSentence : `_____ — (${target.zh})`;
    const distractors = pickDistractors(this.getActivePool(), target, 3);
    const options = shuffleArray([target, ...distractors]);

    const prompt = createElement('div', { className: 'game-prompt-box' }, [
      createElement('span', { className: 'tag-pill', textContent: `例句填空 ${this.session.index + 1} / ${this.session.questions.length}` }),
      createElement('div', { className: 'fill-sentence-text', textContent: displaySentence }),
      createElement('p', { className: 'dict-word-sub', style: { fontSize: '16px' }, textContent: `💡 中文提示：${chineseExample}` }),
    ]);

    const optionsGrid = createElement('div', { className: 'fill-options-grid' });
    for (const option of options) {
      const btn = createElement('button', {
        className: 'bubble-choice',
        type: 'button',
        onClick: () => this.handleMultipleChoiceAnswer(btn, option.id === target.id, target),
      }, [
        createElement('span', { textContent: `${option.e} ${option.w}` }),
        createElement('small', { className: 'dict-word-sub', textContent: option.pos }),
      ]);
      optionsGrid.append(btn);
    }
    return createElement('div', {}, [prompt, optionsGrid]);
  }

  handleMultipleChoiceAnswer(buttonEl, isCorrect, target) {
    if (this.session.isLocked) {
      return;
    }
    if (isCorrect) {
      this.session.isLocked = true;
      buttonEl.classList.add('is-correct');
      this.registerCorrectAnswer(target.id);
      this.speech.speak(target.w);
      window.setTimeout(() => this.advanceRound(), 680);
    } else {
      buttonEl.classList.add('is-wrong');
      buttonEl.disabled = true;
      this.session.combo = 0;
      this.sound.playWrong();
      showToast('差一点点，再听听试试看！💪', 'warn');
    }
  }

  buildSpellingRound() {
    const target = this.session.questions[this.session.index];
    const targetChars = target.w.toLowerCase().split('');
    const slots = createElement('div', { className: 'train-slots' });
    targetChars.forEach((_, idx) => {
      const filled = this.session.spellingTyped[idx];
      slots.append(
        createElement('div', {
          className: `train-slot ${filled ? 'is-filled' : ''}`,
          textContent: filled ? filled.char : '',
        }),
      );
    });

    const bank = createElement('div', { className: 'letter-bank' });
    for (const tile of this.session.spellingTiles) {
      bank.append(
        createElement('button', {
          className: 'letter-tile',
          type: 'button',
          disabled: tile.isUsed,
          textContent: tile.char,
          onClick: () => this.pickSpellingTile(tile, target),
        }),
      );
    }

    return createElement('div', { className: 'game-prompt-box' }, [
      createElement('span', { className: 'tag-pill', textContent: `拼写火车 ${this.session.index + 1} / ${this.session.questions.length}` }),
      createElement('div', { style: { fontSize: '46px', margin: '6px 0' }, textContent: target.e }),
      createElement('h2', { textContent: `${target.zh}（${target.pos}）` }),
      createElement('p', { className: 'dict-word-sub', style: { marginTop: '6px' }, textContent: `💬 例句线索：${target.ex[0][1]}` }),
      slots,
      bank,
      createElement('div', { className: 'audio-controls-row' }, [
        createElement('button', {
          className: 'toy-btn toy-btn-sm toy-btn-mint',
          type: 'button',
          textContent: '🔊 听读音',
          onClick: () => this.speech.speak(target.w),
        }),
        createElement('button', {
          className: 'toy-btn toy-btn-sm',
          type: 'button',
          textContent: '↩️ 退一格',
          onClick: () => this.undoSpellingTile(),
        }),
        createElement('button', {
          className: 'toy-btn toy-btn-sm toy-btn-honey',
          type: 'button',
          textContent: '💡 提示一个字母',
          onClick: () => this.hintSpellingLetter(target),
        }),
      ]),
    ]);
  }

  pickSpellingTile(tile, target) {
    if (tile.isUsed || this.session.isLocked) {
      return;
    }
    this.sound.playPop();
    tile.isUsed = true;
    this.session.spellingTyped.push(tile);
    const expected = target.w.toLowerCase();

    if (this.session.spellingTyped.length < expected.length) {
      this.render();
      return;
    }

    const attempt = this.session.spellingTyped.map((item) => item.char).join('');
    if (attempt === expected) {
      this.session.isLocked = true;
      this.registerCorrectAnswer(target.id);
      this.speech.speak(target.w);
      this.render();
      window.setTimeout(() => this.advanceRound(), 720);
    } else {
      this.sound.playWrong();
      this.session.combo = 0;
      showToast('顺序不太对哦，小火车重新排一下！🚂', 'warn');
      this.prepareSpellingRound();
      this.render();
    }
  }

  undoSpellingTile() {
    const last = this.session.spellingTyped.pop();
    if (last) {
      last.isUsed = false;
      this.sound.playPop();
      this.render();
    }
  }

  hintSpellingLetter(target) {
    const nextIdx = this.session.spellingTyped.length;
    const neededChar = target.w.toLowerCase()[nextIdx];
    const matchingTile = this.session.spellingTiles.find((tile) => !tile.isUsed && tile.char === neededChar);
    if (matchingTile) {
      this.pickSpellingTile(matchingTile, target);
    }
  }

  buildMemoryBoard() {
    const grid = createElement('div', { className: 'memory-grid' });
    const selectedUids = new Set(this.session.memorySelected.map((card) => card.uid));

    for (const card of this.session.memoryCards) {
      const isMatched = this.session.memoryMatchedIds.has(card.pairId);
      const isSelected = selectedUids.has(card.uid);
      grid.append(
        createElement('button', {
          className: `memory-tile type-${card.kind} ${isSelected ? 'is-selected' : ''} ${isMatched ? 'is-matched' : ''}`,
          type: 'button',
          onClick: () => this.selectMemoryCard(card),
        }, [
          createElement('span', { style: { fontSize: '22px' }, textContent: card.emoji }),
          createElement('span', { textContent: card.label }),
          createElement('small', { className: 'dict-word-sub', textContent: card.sub }),
        ]),
      );
    }

    return createElement('div', { className: 'story-panel' }, [
      createElement('p', {
        className: 'dict-word-sub',
        style: { textAlign: 'center', marginBottom: '14px', fontSize: '14px' },
        textContent: `🎯 已配对 ${this.session.memoryMatchedIds.size} / ${MEMORY_PAIR_COUNT} 组 · 点击英文卡片和对应的中文卡片消除！`,
      }),
      grid,
    ]);
  }

  selectMemoryCard(card) {
    if (this.session.isLocked || this.session.memoryMatchedIds.has(card.pairId)) {
      return;
    }
    if (this.session.memorySelected.some((item) => item.uid === card.uid)) {
      return;
    }
    this.sound.playPop();
    if (card.kind === 'en') {
      this.speech.speak(card.label);
    }
    this.session.memorySelected.push(card);
    if (this.session.memorySelected.length < 2) {
      this.render();
      return;
    }

    const [first, second] = this.session.memorySelected;
    if (first.pairId === second.pairId && first.kind !== second.kind) {
      this.session.memoryMatchedIds.add(first.pairId);
      this.session.memorySelected = [];
      this.registerCorrectAnswer(first.pairId);
      if (this.session.memoryMatchedIds.size >= MEMORY_PAIR_COUNT) {
        this.finishGame();
        return;
      }
      this.render();
      return;
    }

    this.session.isLocked = true;
    this.session.combo = 0;
    this.session.memoryMistakes += 1;
    this.sound.playWrong();
    this.render();
    window.setTimeout(() => {
      this.session.memorySelected = [];
      this.session.isLocked = false;
      this.render();
    }, 520);
  }

  registerCorrectAnswer(wordId) {
    this.session.combo += 1;
    this.session.maxCombo = Math.max(this.session.maxCombo, this.session.combo);
    this.session.score += 10 + this.session.combo * 2;
    this.session.correctIds.push(wordId);
    this.sound.playSuccess();
    launchConfetti(14);
  }

  advanceRound() {
    this.session.index += 1;
    this.session.isLocked = false;
    if (this.session.index >= this.session.questions.length) {
      this.finishGame();
      return;
    }
    if (this.activeGame === 'spelling') {
      this.prepareSpellingRound();
    }
    this.render();
    if (this.activeGame === 'bubble') {
      this.speech.speak(this.session.questions[this.session.index].w);
    }
  }

  finishGame() {
    this.session.isFinished = true;
    const earnedCoins = 12 + Math.floor(this.session.score / 5);
    const earnedXp = 20 + Math.floor(this.session.score / 3);
    this.session.earnedCoins = earnedCoins;
    this.session.earnedXp = earnedXp;

    const { newStickers } = this.store.recordGameResult({
      earnedCoins,
      earnedXp,
      maxCombo: this.session.maxCombo,
      learnedIds: this.session.correctIds,
    });
    this.sound.playFanfare();
    launchConfetti(55);
    if (newStickers.length) {
      this.onBadgeUnlock(newStickers);
    }
    this.render();
  }

  buildResultView() {
    const metrics = this.store.getSummaryMetrics();
    return createElement('div', { className: 'game-arena view-enter' }, [
      createElement('div', { className: 'story-panel game-result-panel' }, [
        createMascotElement({ mood: 'cheer', accessory: metrics.petStage.accessory, size: 144 }),
        createElement('h2', { textContent: '🎉 闯关大成功！你真是个单词小天才！' }),
        createElement('div', { className: 'toolbar-group', style: { justifyContent: 'center' } }, [
          createElement('span', { className: 'tag-pill', textContent: `⭐ 本局得分：${this.session.score}` }),
          createElement('span', { className: 'tag-pill', textContent: `🔥 最高连击：${this.session.maxCombo}` }),
          createElement('span', { className: 'tag-pill', textContent: `🪙 奖励 +${this.session.earnedCoins} 星星币` }),
        ]),
        createElement('div', { className: 'hero-actions' }, [
          createElement('button', {
            className: 'toy-btn toy-btn-coral',
            type: 'button',
            textContent: '🔁 再玩一局',
            onClick: () => this.startGame(this.activeGame),
          }),
          createElement('button', {
            className: 'toy-btn toy-btn-mint',
            type: 'button',
            textContent: '🎮 换个小游戏',
            onClick: () => {
              this.activeGame = null;
              this.render();
            },
          }),
        ]),
      ]),
    ]);
  }
}
