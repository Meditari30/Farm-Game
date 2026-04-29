const { CROPS, ORDERS } = require("../../utils/catalog");
const { completeOrder } = require("../../utils/game");

const app = getApp();

Page({
  data: {
    game: null,
    orders: [],
    inventory: []
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const game = app.globalData.game;
    const orders = ORDERS.map((order) => ({
      ...order,
      completed: game.completedOrders.includes(order.id),
      requireList: Object.keys(order.require).map((cropId) => ({
        id: cropId,
        name: CROPS[cropId].name,
        emoji: CROPS[cropId].emoji,
        need: order.require[cropId],
        have: game.bag[cropId] || 0,
        enough: (game.bag[cropId] || 0) >= order.require[cropId]
      }))
    }));
    const inventory = Object.keys(CROPS).map((id) => ({
      id,
      emoji: CROPS[id].emoji,
      count: game.bag[id] || 0
    }));
    this.setData({ game, orders, inventory });
  },

  completeOrder(event) {
    completeOrder(app.globalData.game, event.currentTarget.dataset.id);
    app.saveGame();
    this.refresh();
  }
});
