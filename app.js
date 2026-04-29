const { createDefaultState, loadState, saveState, tickOfflineGrowth } = require("./utils/game");

App({
  globalData: {
    game: null
  },

  onLaunch() {
    const saved = loadState();
    const game = saved || createDefaultState();
    this.globalData.game = tickOfflineGrowth(game);
    saveState(this.globalData.game);
  },

  saveGame() {
    saveState(this.globalData.game);
  },

  resetGame() {
    this.globalData.game = createDefaultState();
    saveState(this.globalData.game);
  }
});
