const { CROPS } = require("../../utils/catalog");
const { buySeed, sellCrop } = require("../../utils/game");

const app = getApp();

Page({
  data: {
    game: null,
    cropList: []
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
    this.setData({ game, cropList });
  },

  persist() {
    app.saveGame();
    this.refresh();
  },

  buySeed(event) {
    const { id, count } = event.currentTarget.dataset;
    buySeed(app.globalData.game, id, Number(count));
    this.persist();
  },

  sellCrop(event) {
    const id = event.currentTarget.dataset.id;
    sellCrop(app.globalData.game, id, 1);
    this.persist();
  }
});
