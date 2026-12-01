import { ISLAND_CATEGORIES } from '../data/categories.js';
import { createMascotElement } from '../components/mascotSvg.js';
import { createElement } from '../utils/domHelpers.js';

/**
 * Render the home Adventure Islands map with daily progress and 15 themed islands.
 * @param {{ store: object, onOpenIsland: (catId: string) => void, onOpenView: (view: string) => void, onQuickGame: () => void }} ctx
 */
export function renderIslandsView(ctx) {
  const { store, onOpenIsland, onOpenView, onQuickGame } = ctx;
  const root = createElement('div', { className: 'view-enter' });
  root.append(
    buildHeroBanner(store, onOpenView, onQuickGame),
    buildIslandsHeader(store),
    buildIslandsGrid(store, onOpenIsland),
  );
  return root;
}

function buildHeroBanner(store, onOpenView, onQuickGame) {
  const metrics = store.getSummaryMetrics();
  const { todayCount, dailyGoal } = store.state;
  const dailyPercent = Math.min(100, Math.round((todayCount / dailyGoal) * 100));
  const greeting = pickMascotGreeting(todayCount, dailyGoal, metrics.masteredCount);

  const leftCol = createElement('div', {}, [
    createElement('span', { className: 'hero-tag', textContent: '✨ 新课标小学 1-6 年级 · 1500 核心词 · 3000 句情景例句' }),
    createElement('h1', { className: 'hero-title', textContent: '欢迎来到单词泡泡岛！' }),
    createElement('p', {
      className: 'hero-subtitle',
      textContent: '点一点听纯正发音，翻一翻看 2 句趣味例句，闯关小游戏赚星星币喂养你的小团子熊吧！',
    }),
    createElement('div', { className: 'hero-actions' }, [
      createElement('button', {
        className: 'toy-btn toy-btn-coral',
        type: 'button',
        textContent: '🃏 开始翻卡学习',
        onClick: () => onOpenView('flashcards'),
      }),
      createElement('button', {
        className: 'toy-btn toy-btn-mint',
        type: 'button',
        textContent: '🎮 来一局趣味游戏',
        onClick: onQuickGame,
      }),
      createElement('button', {
        className: 'toy-btn toy-btn-honey',
        type: 'button',
        textContent: '📖 逛逛 1500 词典',
        onClick: () => onOpenView('dictionary'),
      }),
    ]),
  ]);

  const rightCol = createElement('div', { className: 'hero-mascot-card' }, [
    createElement('div', { className: 'speech-bubble', textContent: greeting }),
    createMascotElement({
      mood: dailyPercent >= 100 ? 'cheer' : 'happy',
      accessory: metrics.petStage.accessory,
      size: 126,
    }),
    createElement('strong', { textContent: `${metrics.petStage.title} · Lv.${metrics.petLevel}` }),
    buildDailyProgressBar(todayCount, dailyGoal, dailyPercent),
  ]);

  return createElement('section', { className: 'story-panel hero-banner' }, [leftCol, rightCol]);
}

function buildDailyProgressBar(todayCount, dailyGoal, dailyPercent) {
  return createElement('div', { className: 'daily-bar-wrap' }, [
    createElement('div', { className: 'daily-bar-label' }, [
      createElement('span', { textContent: '🎯 今日小目标' }),
      createElement('span', { textContent: `${todayCount} / ${dailyGoal} 词` }),
    ]),
    createElement('div', { className: 'progress-track' }, [
      createElement('div', { className: 'progress-fill', style: { width: `${dailyPercent}%` } }),
    ]),
  ]);
}

function buildIslandsHeader(store) {
  const mastered = store.state.masteredIds.length;
  return createElement('div', { className: 'section-head' }, [
    createElement('div', {}, [
      createElement('h2', { textContent: '🗺️ 15 座主题冒险岛' }),
      createElement('p', { textContent: '每座岛屿精选 100 个小学核心词，点开任意岛屿立刻启程！' }),
    ]),
    createElement('span', { className: 'tag-pill', textContent: `🏝️ 总探索进度：${mastered} / 1500` }),
  ]);
}

function buildIslandsGrid(store, onOpenIsland) {
  const grid = createElement('section', { className: 'islands-grid' });
  for (const island of ISLAND_CATEGORIES) {
    grid.append(buildSingleIslandCard(island, store.getCategoryProgress(island.id), onOpenIsland));
  }
  return grid;
}

function buildSingleIslandCard(island, progress, onOpenIsland) {
  const card = createElement(
    'button',
    {
      className: 'island-card',
      type: 'button',
      style: { backgroundColor: island.softBg },
      onClick: () => onOpenIsland(island.id),
    },
    [
      createElement('div', { className: 'island-card-top' }, [
        createElement('span', { className: 'island-icon', textContent: island.emoji }),
        createElement('span', {
          className: 'island-badge',
          style: { backgroundColor: island.accent },
          textContent: progress.percent === 100 ? '👑 已通关' : island.badgeText,
        }),
      ]),
      createElement('h3', { textContent: island.title }),
      createElement('p', { className: 'island-subtitle', textContent: island.subtitle }),
      createElement('div', { className: 'island-footer' }, [
        createElement('div', { className: 'island-stats' }, [
          createElement('span', { textContent: `已掌握 ${progress.mastered}/${progress.total}` }),
          createElement('span', { textContent: `${progress.percent}%` }),
        ]),
        createElement('div', { className: 'progress-track' }, [
          createElement('div', {
            className: 'progress-fill',
            style: { width: `${progress.percent}%`, background: island.accent },
          }),
        ]),
      ]),
    ],
  );
  return card;
}

function pickMascotGreeting(todayCount, dailyGoal, masteredCount) {
  if (todayCount >= dailyGoal) {
    return '太棒啦！今日目标已完成，奖励你大大的拥抱！🎉';
  }
  if (masteredCount === 0) {
    return '你好呀！选一座喜欢的小岛，和我一起学第 1 个单词吧~ 🌟';
  }
  return `今天已学会 ${todayCount} 个词，再学 ${dailyGoal - todayCount} 个就达标啦！💪`;
}
