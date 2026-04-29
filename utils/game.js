const { CROPS, ORDERS } = require("./catalog");

const STORAGE_KEY = "cozy_farm_save_v1";
const PLOT_COUNT = 12;

function createPlot(index) {
  return {
    id: index,
    cropId: "",
    stage: 0,
    watered: false,
    waterCount: 0,
    ready: false,
    bounce: false
  };
}

function createDefaultState() {
  return {
    day: 1,
    clock: "06:20",
    season: "春",
    weather: "晴",
    gold: 120,
    energy: 28,
    maxEnergy: 28,
    level: 1,
    xp: 0,
    selectedTool: "seed",
    selectedSeed: "turnip",
    plots: Array.from({ length: PLOT_COUNT }, (_, index) => createPlot(index)),
    seeds: {
      turnip: 6,
      berry: 2,
      corn: 0,
      pumpkin: 0
    },
    bag: {
      turnip: 0,
      berry: 0,
      corn: 0,
      pumpkin: 0
    },
    completedOrders: [],
    lastSavedAt: Date.now(),
    toast: "新的一天开始了，先给地块播种吧。"
  };
}

function loadState() {
  try {
    return wx.getStorageSync(STORAGE_KEY) || null;
  } catch (error) {
    return null;
  }
}

function saveState(state) {
  state.lastSavedAt = Date.now();
  wx.setStorageSync(STORAGE_KEY, state);
}

function getXpToNext(level) {
  return 45 + (level - 1) * 24;
}

function addXp(state, amount) {
  state.xp += amount;
  let needed = getXpToNext(state.level);
  while (state.xp >= needed) {
    state.xp -= needed;
    state.level += 1;
    state.maxEnergy += 4;
    state.energy = state.maxEnergy;
    state.toast = `农场等级提升到 Lv.${state.level}，体力上限增加了。`;
    needed = getXpToNext(state.level);
  }
}

function advanceClock(state, minutes) {
  const [hh, mm] = state.clock.split(":").map(Number);
  let total = hh * 60 + mm + minutes;
  if (total >= 22 * 60) {
    nextDay(state);
    return;
  }
  const nextH = Math.floor(total / 60).toString().padStart(2, "0");
  const nextM = (total % 60).toString().padStart(2, "0");
  state.clock = `${nextH}:${nextM}`;
}

function nextDay(state) {
  state.day += 1;
  state.clock = "06:20";
  state.energy = state.maxEnergy;
  state.weather = state.day % 5 === 0 ? "雨" : state.day % 3 === 0 ? "多云" : "晴";
  state.season = state.day > 20 ? "秋" : state.day > 10 ? "夏" : "春";
  state.plots.forEach((plot) => {
    plot.watered = state.weather === "雨";
    if (plot.cropId && plot.watered && !plot.ready) {
      growPlot(plot);
    }
  });
  state.toast = state.weather === "雨" ? "今天下雨，所有作物自动浇水。" : "清晨的农场恢复了体力。";
}

function growPlot(plot) {
  const crop = CROPS[plot.cropId];
  if (!crop) return;
  plot.waterCount += 1;
  plot.stage = Math.min(3, Math.floor((plot.waterCount / crop.waterNeed) * 3));
  plot.ready = plot.waterCount >= crop.waterNeed;
}

function spendEnergy(state, amount) {
  if (state.energy < amount) {
    state.toast = "体力不足，回家睡一觉恢复。";
    return false;
  }
  state.energy -= amount;
  return true;
}

function plantSeed(state, plotId) {
  const plot = state.plots[plotId];
  const seed = state.selectedSeed;
  if (!plot || plot.cropId) {
    state.toast = "这块地已经有作物了。";
    return false;
  }
  if ((state.seeds[seed] || 0) <= 0) {
    state.toast = "种子不够，去商店补货。";
    return false;
  }
  if (!spendEnergy(state, 2)) return false;
  state.seeds[seed] -= 1;
  Object.assign(plot, {
    cropId: seed,
    stage: 0,
    watered: false,
    waterCount: 0,
    ready: false,
    bounce: true
  });
  advanceClock(state, 12);
  state.toast = `种下了${CROPS[seed].seedName}。`;
  return true;
}

function waterPlot(state, plotId) {
  const plot = state.plots[plotId];
  if (!plot || !plot.cropId) {
    state.toast = "空地不用浇水。";
    return false;
  }
  if (plot.ready) {
    state.toast = "作物已经成熟，可以收获了。";
    return false;
  }
  if (plot.watered) {
    state.toast = "今天已经浇过水了。";
    return false;
  }
  if (!spendEnergy(state, 1)) return false;
  plot.watered = true;
  plot.bounce = true;
  growPlot(plot);
  advanceClock(state, 8);
  state.toast = `${CROPS[plot.cropId].name}吸收了水分。`;
  return true;
}

function harvestPlot(state, plotId) {
  const plot = state.plots[plotId];
  if (!plot || !plot.cropId) {
    state.toast = "这里还没有可收获的作物。";
    return false;
  }
  if (!plot.ready) {
    state.toast = "还没成熟，继续照料几天。";
    return false;
  }
  if (!spendEnergy(state, 1)) return false;
  const crop = CROPS[plot.cropId];
  state.bag[crop.id] = (state.bag[crop.id] || 0) + 1;
  addXp(state, crop.xp);
  state.plots[plotId] = createPlot(plotId);
  advanceClock(state, 10);
  state.toast = `收获了 1 个${crop.name}。`;
  return true;
}

function inspectPlot(state, plotId) {
  const plot = state.plots[plotId];
  if (!plot || !plot.cropId) {
    state.toast = "松软的空地，适合播种。";
    return false;
  }
  const crop = CROPS[plot.cropId];
  state.toast = plot.ready
    ? `${crop.name}已经成熟。`
    : `${crop.name}成长 ${plot.waterCount}/${crop.waterNeed}，${plot.watered ? "今天已浇水" : "今天未浇水"}。`;
  return false;
}

function interactPlot(state, plotId) {
  if (state.selectedTool === "seed") return plantSeed(state, plotId);
  if (state.selectedTool === "water") return waterPlot(state, plotId);
  if (state.selectedTool === "harvest") return harvestPlot(state, plotId);
  return inspectPlot(state, plotId);
}

function buySeed(state, cropId, count) {
  const crop = CROPS[cropId];
  const cost = crop.buy * count;
  if (state.gold < cost) {
    state.toast = "金币不足。";
    return false;
  }
  state.gold -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + count;
  state.toast = `购买了 ${count} 个${crop.seedName}。`;
  return true;
}

function sellCrop(state, cropId, count) {
  const crop = CROPS[cropId];
  if ((state.bag[cropId] || 0) < count) {
    state.toast = "背包里的作物不够。";
    return false;
  }
  state.bag[cropId] -= count;
  state.gold += crop.sell * count;
  state.toast = `卖出了 ${count} 个${crop.name}。`;
  return true;
}

function completeOrder(state, orderId) {
  const order = ORDERS.find((item) => item.id === orderId);
  if (!order || state.completedOrders.includes(orderId)) return false;
  const canComplete = Object.keys(order.require).every((cropId) => (state.bag[cropId] || 0) >= order.require[cropId]);
  if (!canComplete) {
    state.toast = "订单材料还不够。";
    return false;
  }
  Object.keys(order.require).forEach((cropId) => {
    state.bag[cropId] -= order.require[cropId];
  });
  state.gold += order.rewardGold;
  addXp(state, order.rewardXp);
  state.completedOrders.push(orderId);
  state.toast = `完成订单：${order.title}。`;
  return true;
}

function tickOfflineGrowth(state) {
  const elapsed = Date.now() - (state.lastSavedAt || Date.now());
  const days = Math.min(2, Math.floor(elapsed / (1000 * 60 * 60 * 8)));
  for (let i = 0; i < days; i += 1) {
    nextDay(state);
  }
  return state;
}

module.exports = {
  createDefaultState,
  loadState,
  saveState,
  getXpToNext,
  interactPlot,
  buySeed,
  sellCrop,
  completeOrder,
  nextDay,
  tickOfflineGrowth
};
