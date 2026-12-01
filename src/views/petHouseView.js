import { PET_EVOLUTION_STAGES, PET_SNACKS, COLLECTIBLE_STICKERS } from '../data/petItems.js';
import { createMascotElement } from '../components/mascotSvg.js';
import { createElement, showToast, launchConfetti } from '../utils/domHelpers.js';

/**
 * Renders Mochi Pet House, snack shop, evolution path, 24-sticker album, and backup controls.
 */
export class PetHouseViewController {
  /**
   * @param {{ store: object, sound: object, onBadgeUnlock: (stickers: object[]) => void }} deps
   */
  constructor(deps) {
    this.store = deps.store;
    this.sound = deps.sound;
    this.onBadgeUnlock = deps.onBadgeUnlock;
    this.petMoodVisual = 'happy';
    this.petSpeech = '';
    this.container = null;
  }

  mount(hostElement) {
    this.container = hostElement;
    this.petMoodVisual = 'happy';
    this.petSpeech = '';
    this.render();
  }

  render() {
    if (!this.container) {
      return;
    }
    this.container.innerHTML = '';
    const wrapper = createElement('div', { className: 'view-enter' }, [
      createElement('div', { className: 'pet-layout' }, [
        this.buildPetStageCard(),
        this.buildSnackShopCard(),
      ]),
      this.buildStickerAlbum(),
      this.buildBackupPanel(),
    ]);
    this.container.append(wrapper);
  }

  buildPetStageCard() {
    const metrics = this.store.getSummaryMetrics();
    const currentStage = metrics.petStage;
    const nextStage = PET_EVOLUTION_STAGES.find((stage) => stage.level === currentStage.level + 1);
    const nextMinXp = nextStage ? nextStage.minXp : currentStage.minXp;
    const progressPercent = nextStage
      ? Math.min(100, Math.round(((this.store.state.petXp - currentStage.minXp) / (nextMinXp - currentStage.minXp)) * 100))
      : 100;

    return createElement('section', { className: 'story-panel pet-stage-box' }, [
      createElement('span', { className: 'tag-pill', textContent: `🐾 成长等级 Lv.${currentStage.level} · ${currentStage.title}` }),
      createElement('div', { className: 'speech-bubble', style: { marginTop: '12px' }, textContent: this.petSpeech || currentStage.desc }),
      createMascotElement({ mood: this.petMoodVisual, accessory: currentStage.accessory, size: 170 }),
      createElement('div', { className: 'daily-bar-wrap' }, [
        createElement('div', { className: 'daily-bar-label' }, [
          createElement('span', { textContent: `✨ 成长值 ${this.store.state.petXp} XP` }),
          createElement('span', { textContent: nextStage ? `下一形态：${nextStage.title} (${nextMinXp} XP)` : '👑 已达最高形态！' }),
        ]),
        createElement('div', { className: 'progress-track' }, [
          createElement('div', { className: 'progress-fill', style: { width: `${progressPercent}%` } }),
        ]),
      ]),
      createElement('div', { className: 'toolbar-group', style: { marginTop: '14px', justifyContent: 'center' } }, [
        createElement('span', { className: 'tag-pill', textContent: `💖 开心值 ${this.store.state.petMood}%` }),
        createElement('span', { className: 'tag-pill', textContent: `🍰 累计投喂 ${this.store.state.feedCount} 次` }),
      ]),
    ]);
  }

  buildSnackShopCard() {
    const grid = createElement('div', { className: 'snacks-grid' });
    for (const snack of PET_SNACKS) {
      const canAfford = this.store.state.coins >= snack.cost;
      grid.append(
        createElement('div', { className: 'snack-card' }, [
          createElement('span', { className: 'snack-emoji', textContent: snack.emoji }),
          createElement('strong', { textContent: snack.name }),
          createElement('span', { className: 'dict-word-sub', textContent: `+${snack.xpBoost} XP · +${snack.moodBoost} 开心` }),
          createElement('button', {
            className: `toy-btn toy-btn-sm ${canAfford ? 'toy-btn-coral' : ''}`,
            type: 'button',
            disabled: !canAfford,
            textContent: `🪙 ${snack.cost} 投喂`,
            onClick: () => this.handleFeed(snack.id),
          }),
        ]),
      );
    }

    return createElement('section', { className: 'story-panel' }, [
      createElement('div', { className: 'section-head' }, [
        createElement('div', {}, [
          createElement('h2', { textContent: '🧁 小团子甜品屋' }),
          createElement('p', { textContent: '用背单词和小游戏赚到的星星币买零食，帮小团子进化！' }),
        ]),
        createElement('span', { className: 'tag-pill', textContent: `🪙 当前余额：${this.store.state.coins}` }),
      ]),
      grid,
    ]);
  }

  handleFeed(snackId) {
    const result = this.store.feedPet(snackId);
    if (!result.isFed) {
      this.sound.playWrong();
      showToast(result.reason, 'warn');
      return;
    }
    this.petMoodVisual = result.didLevelUp ? 'cheer' : 'eat';
    this.petSpeech = result.didLevelUp
      ? `哇！！我进化成【${result.petStage.title}】啦！太谢谢你啦！🎉`
      : result.snack.reaction;
    if (result.didLevelUp) {
      this.sound.playFanfare();
      launchConfetti(55);
      showToast(`🎉 进化成功！小团子变成【${result.petStage.title}】啦！`, 'success');
    } else {
      this.sound.playSuccess();
      launchConfetti(18);
    }
    if (result.newStickers.length) {
      this.onBadgeUnlock(result.newStickers);
    }
    this.render();
  }

  buildStickerAlbum() {
    const unlockedSet = new Set(this.store.state.unlockedStickerIds);
    const grid = createElement('div', { className: 'stickers-grid' });
    for (const sticker of COLLECTIBLE_STICKERS) {
      const isUnlocked = unlockedSet.has(sticker.id);
      grid.append(
        createElement('div', { className: `sticker-tile ${isUnlocked ? '' : 'is-locked'}` }, [
          createElement('span', { className: 'sticker-icon', textContent: isUnlocked ? sticker.emoji : '🔒' }),
          createElement('strong', { style: { fontSize: '14px' }, textContent: sticker.title }),
          createElement('span', { className: 'dict-word-sub', textContent: sticker.desc }),
        ]),
      );
    }

    return createElement('section', { className: 'story-panel', style: { marginBottom: '22px' } }, [
      createElement('div', { className: 'section-head' }, [
        createElement('div', {}, [
          createElement('h2', { textContent: '🏅 贴纸收藏册' }),
          createElement('p', { textContent: '完成学习与游戏挑战，集齐 24 枚限量闪亮贴纸！' }),
        ]),
        createElement('span', { className: 'tag-pill', textContent: `已点亮 ${unlockedSet.size} / ${COLLECTIBLE_STICKERS.length}` }),
      ]),
      grid,
    ]);
  }

  buildBackupPanel() {
    const fileInput = createElement('input', {
      type: 'file',
      accept: 'application/json',
      className: 'is-hidden',
      onChange: (event) => this.handleImportFile(event),
    });

    return createElement('section', { className: 'story-panel' }, [
      createElement('div', { className: 'section-head', style: { marginBottom: '0' } }, [
        createElement('div', {}, [
          createElement('h3', { textContent: '💾 学习进度备份' }),
          createElement('p', { textContent: '进度会自动保存在本地浏览器，也可以导出存档换设备继续学习。' }),
        ]),
        createElement('div', { className: 'toolbar-group' }, [
          createElement('button', {
            className: 'toy-btn toy-btn-sm toy-btn-mint',
            type: 'button',
            textContent: '📤 导出学习档案',
            onClick: () => this.handleExport(),
          }),
          createElement('button', {
            className: 'toy-btn toy-btn-sm',
            type: 'button',
            textContent: '📥 导入学习档案',
            onClick: () => fileInput.click(),
          }),
          fileInput,
        ]),
      ]),
    ]);
  }

  handleExport() {
    const blob = new Blob([this.store.exportSnapshotJson()], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(blob);
    const anchor = createElement('a', { href: downloadUrl, download: 'wordpop-island-backup.json' });
    anchor.click();
    URL.revokeObjectURL(downloadUrl);
    showToast('学习档案已导出 📤', 'success');
  }

  async handleImportFile(event) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) {
      return;
    }
    try {
      const content = await selectedFile.text();
      this.store.importSnapshotJson(content);
      this.sound.playSuccess();
      showToast('学习档案导入成功 🎉', 'success');
      this.render();
    } catch (error) {
      this.sound.playWrong();
      showToast(`导入失败：${error.message}`, 'warn');
    }
  }
}
