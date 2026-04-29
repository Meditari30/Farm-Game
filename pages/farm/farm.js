const { CROPS, TOOLS } = require("../../utils/catalog");
const { getXpToNext, interactPlot, nextDay, sellCrop, saveState } = require("../../utils/game");

const app = getApp();

Page({
  data: {
    game: null,
    plots: [],
    cropList: [],
    tools: TOOLS,
    xpPercent: 0,
    timeTone: "morning"
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const game = app.globalData.game;
    const cropList = Object.keys(CROPS).map((id) => ({
      ...CROPS[id],
      seedCount: game.seeds[id] || 0,
      bagCount: game.bag[id] || 0
    }));
    const plots = game.plots.map((plot) => ({
      ...plot,
      emoji: plot.cropId ? CROPS[plot.cropId].emoji : ""
    }));
    const hour = Number(game.clock.split(":")[0]);
    this.setData({
      game,
      plots,
      cropList,
      xpPercent: Math.min(100, Math.floor((game.xp / getXpToNext(game.level)) * 100)),
      timeTone: hour >= 18 ? "evening" : "morning"
    });
  },

  persist() {
    app.saveGame();
    this.refresh();
  },

  selectTool(event) {
    app.globalData.game.selectedTool = event.currentTarget.dataset.id;
    this.persist();
  },

  selectSeed(event) {
    app.globalData.game.selectedSeed = event.currentTarget.dataset.id;
    app.globalData.game.selectedTool = "seed";
    this.persist();
  },

  onPlotTap(event) {
    const plotId = Number(event.currentTarget.dataset.id);
    interactPlot(app.globalData.game, plotId);
    this.persist();
    setTimeout(() => {
      const game = app.globalData.game;
      if (game.plots[plotId]) game.plots[plotId].bounce = false;
      saveState(game);
      this.refresh();
    }, 420);
  },

  sleep() {
    wx.showModal({
      title: "结束今天？",
      content: "睡觉会进入下一天，作物在雨天或浇水后会继续生长。",
      confirmText: "睡觉",
      success: (res) => {
        if (res.confirm) {
          nextDay(app.globalData.game);
          this.persist();
        }
      }
    });
  },

  sellOne() {
    const seed = app.globalData.game.selectedSeed;
    sellCrop(app.globalData.game, seed, 1);
    this.persist();
  }
});
