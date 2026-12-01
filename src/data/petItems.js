/**
 * Mochi Pet evolution stages, snack shop items, and 24 collectible milestone stickers.
 */

export const PET_EVOLUTION_STAGES = Object.freeze([
  { level: 1, minXp: 0, title: '云朵蛋宝宝', emoji: '🥚', desc: '快背几个单词把我孵出来吧！', accessory: 'egg' },
  { level: 2, minXp: 60, title: '小团子熊', emoji: '🐻‍❄️', desc: '呜哇~ 我最爱听你读英语啦！', accessory: 'sprout' },
  { level: 3, minXp: 200, title: '探险家团子', emoji: '🧭', desc: '戴上探险帽，去征服15座单词岛！', accessory: 'hat' },
  { level: 4, minXp: 500, title: '星星魔法师', emoji: '🧙', desc: '我的魔法棒能把单词变成烟花！', accessory: 'wizard' },
  { level: 5, minXp: 1200, title: '泡泡岛单词王', emoji: '👑', desc: '1500词小达人，你是最棒的伙伴！', accessory: 'crown' },
]);

export const PET_SNACKS = Object.freeze([
  { id: 'milk', name: '暖暖热牛奶', emoji: '🥛', cost: 15, moodBoost: 15, xpBoost: 12, reaction: '咕噜咕噜~ 奶香十足！' },
  { id: 'strawberry_cake', name: '草莓奶油蛋糕', emoji: '🍰', cost: 30, moodBoost: 28, xpBoost: 25, reaction: '哇！草莓味超级甜蜜！' },
  { id: 'donut', name: '彩虹甜甜圈', emoji: '🍩', cost: 45, moodBoost: 38, xpBoost: 40, reaction: '咬一口嘎吱脆，元气满满！' },
  { id: 'honey_jar', name: '魔法蜂蜜罐', emoji: '🍯', cost: 70, moodBoost: 55, xpBoost: 68, reaction: '闪闪发光的蜂蜜，感觉聪明了一百倍！' },
  { id: 'star_parfait', name: '星空圣代杯', emoji: '🍨', cost: 110, moodBoost: 80, xpBoost: 120, reaction: '天哪！满嘴都是星星的味道！' },
]);

export const COLLECTIBLE_STICKERS = Object.freeze([
  { id: 'first_word', emoji: '🌱', title: '第一颗种子', desc: '掌握第 1 个单词', rule: (s) => s.masteredCount >= 1 },
  { id: 'words_10', emoji: '🌼', title: '小小芽儿', desc: '累计掌握 10 个单词', rule: (s) => s.masteredCount >= 10 },
  { id: 'words_30', emoji: '🌻', title: '向日葵优等生', desc: '累计掌握 30 个单词', rule: (s) => s.masteredCount >= 30 },
  { id: 'words_100', emoji: '💯', title: '百词小达人', desc: '累计掌握 100 个单词', rule: (s) => s.masteredCount >= 100 },
  { id: 'words_300', emoji: '🚀', title: '单词小火箭', desc: '累计掌握 300 个单词', rule: (s) => s.masteredCount >= 300 },
  { id: 'words_600', emoji: '🦄', title: '独角兽学者', desc: '累计掌握 600 个单词', rule: (s) => s.masteredCount >= 600 },
  { id: 'words_1000', emoji: '🏆', title: '千词大冒险家', desc: '累计掌握 1000 个单词', rule: (s) => s.masteredCount >= 1000 },
  { id: 'words_1500', emoji: '👑', title: '1500词满级王者', desc: '掌握全部 1500 个单词', rule: (s) => s.masteredCount >= 1500 },
  { id: 'bookmark_5', emoji: '📌', title: '认真记笔记', desc: '收藏 5 个生词到生词本', rule: (s) => s.bookmarkCount >= 5 },
  { id: 'bookmark_20', emoji: '📒', title: '勤奋手账王', desc: '收藏 20 个生词到生词本', rule: (s) => s.bookmarkCount >= 20 },
  { id: 'first_game', emoji: '🎮', title: '游戏初体验', desc: '完成任意 1 局小游戏', rule: (s) => s.gamesPlayed >= 1 },
  { id: 'games_5', emoji: '🕹️', title: '泡泡岛玩家', desc: '累计完成 5 局小游戏', rule: (s) => s.gamesPlayed >= 5 },
  { id: 'games_20', emoji: '🎪', title: '游乐场之星', desc: '累计完成 20 局小游戏', rule: (s) => s.gamesPlayed >= 20 },
  { id: 'combo_5', emoji: '🔥', title: '五连击火花', desc: '游戏中达成 5 连击', rule: (s) => s.bestCombo >= 5 },
  { id: 'combo_10', emoji: '⚡', title: '十连击闪电', desc: '游戏中达成 10 连击', rule: (s) => s.bestCombo >= 10 },
  { id: 'feed_1', emoji: '🍰', title: '暖心投喂官', desc: '给小团子喂食 1 次', rule: (s) => s.feedCount >= 1 },
  { id: 'feed_10', emoji: '👨‍🍳', title: '五星甜点师', desc: '给小团子喂食 10 次', rule: (s) => s.feedCount >= 10 },
  { id: 'pet_lv3', emoji: '🧭', title: '探险好拍档', desc: '小团子进化到 Lv.3', rule: (s) => s.petLevel >= 3 },
  { id: 'pet_lv5', emoji: '🌟', title: '灵魂羁绊', desc: '小团子进化到满级 Lv.5', rule: (s) => s.petLevel >= 5 },
  { id: 'streak_3', emoji: '📅', title: '三天好习惯', desc: '连续学习打卡 3 天', rule: (s) => s.streakDays >= 3 },
  { id: 'streak_7', emoji: '🌈', title: '彩虹全勤王', desc: '连续学习打卡 7 天', rule: (s) => s.streakDays >= 7 },
  { id: 'coins_200', emoji: '🪙', title: '小小存钱罐', desc: '累计获得 200 星星币', rule: (s) => s.totalCoinsEarned >= 200 },
  { id: 'island_clear', emoji: '🏝️', title: '岛屿征服者', desc: '完整掌握任意 1 座岛屿', rule: (s) => s.completedIslands >= 1 },
  { id: 'listen_20', emoji: '🎧', title: '磨耳朵达人', desc: '听单词或例句朗读 20 次', rule: (s) => s.listenCount >= 20 },
]);
