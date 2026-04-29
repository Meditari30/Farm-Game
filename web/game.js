const CROPS = {
  turnip: {
    id: "turnip",
    name: "月芽萝卜",
    emoji: "🥬",
    seedName: "萝卜种子",
    buy: 8,
    sell: 18,
    waterNeed: 2,
    xp: 3,
    season: "春"
  },
  berry: {
    id: "berry",
    name: "星莓",
    emoji: "🍓",
    seedName: "星莓种子",
    buy: 16,
    sell: 39,
    waterNeed: 3,
    xp: 6,
    season: "春"
  },
  corn: {
    id: "corn",
    name: "金铃玉米",
    emoji: "🌽",
    seedName: "玉米种子",
    buy: 22,
    sell: 58,
    waterNeed: 4,
    xp: 9,
    season: "夏"
  },
  pumpkin: {
    id: "pumpkin",
    name: "南瓜灯",
    emoji: "🎃",
    seedName: "南瓜种子",
    buy: 32,
    sell: 88,
    waterNeed: 5,
    xp: 14,
    season: "秋"
  }
};

const TOOLS = [
  { id: "seed", name: "播种", icon: "🌱" },
  { id: "water", name: "浇水", icon: "💧" },
  { id: "harvest", name: "收获", icon: "🧺" },
  { id: "inspect", name: "查看", icon: "🔎" }
];

const ORDERS = [
  {
    id: "cafe",
    title: "晨露咖啡馆",
    desc: "老板想做一份清爽早餐沙拉。",
    require: { turnip: 3, berry: 1 },
    rewardGold: 92,
    rewardXp: 24
  },
  {
    id: "market",
    title: "集市摊主",
    desc: "周末市集需要颜色鲜亮的作物。",
    require: { berry: 4, corn: 2 },
    rewardGold: 188,
    rewardXp: 50
  },
  {
    id: "festival",
    title: "丰收节筹备",
    desc: "村长正在布置秋季展台。",
    require: { pumpkin: 2, corn: 3 },
    rewardGold: 286,
    rewardXp: 88
  }
];

const STORAGE_KEY = "cozy_farm_web_save_v1";
const PLOT_COUNT = 12;

let game = loadState() || createDefaultState();
game = tickOfflineGrowth(game);

const $ = (selector) => document.querySelector(selector);

function createPlot(index) {
  return {
    id: index,
    cropId: "",
    stage: 0,
    watered: false,
    waterCount: 0,
    ready: false,
    bump: false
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
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function saveState() {
  game.lastSavedAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
}

function getXpToNext(level) {
  return 45 + (level - 1) * 24;
}

function addXp(amount) {
  game.xp += amount;
  let needed = getXpToNext(game.level);
  while (game.xp >= needed) {
    game.xp -= needed;
    game.level += 1;
    game.maxEnergy += 4;
    game.energy = game.maxEnergy;
    game.toast = `农场等级提升到 Lv.${game.level}，体力上限增加了。`;
    needed = getXpToNext(game.level);
  }
}

function advanceClock(minutes) {
  const [hh, mm] = game.clock.split(":").map(Number);
  const total = hh * 60 + mm + minutes;
  if (total >= 22 * 60) {
    nextDay();
    return;
  }
  const nextH = Math.floor(total / 60).toString().padStart(2, "0");
  const nextM = (total % 60).toString().padStart(2, "0");
  game.clock = `${nextH}:${nextM}`;
}

function nextDay() {
  game.day += 1;
  game.clock = "06:20";
  game.energy = game.maxEnergy;
  game.weather = game.day % 5 === 0 ? "雨" : game.day % 3 === 0 ? "多云" : "晴";
  game.season = game.day > 20 ? "秋" : game.day > 10 ? "夏" : "春";
  game.plots.forEach((plot) => {
    plot.watered = game.weather === "雨";
    plot.bump = false;
    if (plot.cropId && plot.watered && !plot.ready) {
      growPlot(plot);
    }
  });
  game.toast = game.weather === "雨" ? "今天下雨，所有作物自动浇水。" : "清晨的农场恢复了体力。";
}

function growPlot(plot) {
  const crop = CROPS[plot.cropId];
  if (!crop) return;
  plot.waterCount += 1;
  plot.stage = Math.min(3, Math.floor((plot.waterCount / crop.waterNeed) * 3));
  plot.ready = plot.waterCount >= crop.waterNeed;
}

function spendEnergy(amount) {
  if (game.energy < amount) {
    game.toast = "体力不足，睡一觉恢复。";
    return false;
  }
  game.energy -= amount;
  return true;
}

function plantSeed(plotId) {
  const plot = game.plots[plotId];
  const seed = game.selectedSeed;
  if (!plot || plot.cropId) {
    game.toast = "这块地已经有作物了。";
    return false;
  }
  if ((game.seeds[seed] || 0) <= 0) {
    game.toast = "种子不够，去商店补货。";
    return false;
  }
  if (!spendEnergy(2)) return false;
  game.seeds[seed] -= 1;
  Object.assign(plot, {
    cropId: seed,
    stage: 0,
    watered: false,
    waterCount: 0,
    ready: false,
    bump: true
  });
  advanceClock(12);
  game.toast = `种下了${CROPS[seed].seedName}。`;
  return true;
}

function waterPlot(plotId) {
  const plot = game.plots[plotId];
  if (!plot || !plot.cropId) {
    game.toast = "空地不用浇水。";
    return false;
  }
  if (plot.ready) {
    game.toast = "作物已经成熟，可以收获了。";
    return false;
  }
  if (plot.watered) {
    game.toast = "今天已经浇过水了。";
    return false;
  }
  if (!spendEnergy(1)) return false;
  plot.watered = true;
  plot.bump = true;
  growPlot(plot);
  advanceClock(8);
  game.toast = `${CROPS[plot.cropId].name}吸收了水分。`;
  return true;
}

function harvestPlot(plotId) {
  const plot = game.plots[plotId];
  if (!plot || !plot.cropId) {
    game.toast = "这里还没有可收获的作物。";
    return false;
  }
  if (!plot.ready) {
    game.toast = "还没成熟，继续照料几天。";
    return false;
  }
  if (!spendEnergy(1)) return false;
  const crop = CROPS[plot.cropId];
  game.bag[crop.id] = (game.bag[crop.id] || 0) + 1;
  addXp(crop.xp);
  game.plots[plotId] = createPlot(plotId);
  advanceClock(10);
  game.toast = `收获了 1 个${crop.name}。`;
  return true;
}

function inspectPlot(plotId) {
  const plot = game.plots[plotId];
  if (!plot || !plot.cropId) {
    game.toast = "松软的空地，适合播种。";
    return false;
  }
  const crop = CROPS[plot.cropId];
  game.toast = plot.ready
    ? `${crop.name}已经成熟。`
    : `${crop.name}成长 ${plot.waterCount}/${crop.waterNeed}，${plot.watered ? "今天已浇水" : "今天未浇水"}。`;
  return false;
}

function interactPlot(plotId) {
  if (game.selectedTool === "seed") return plantSeed(plotId);
  if (game.selectedTool === "water") return waterPlot(plotId);
  if (game.selectedTool === "harvest") return harvestPlot(plotId);
  return inspectPlot(plotId);
}

function buySeed(cropId, count) {
  const crop = CROPS[cropId];
  const cost = crop.buy * count;
  if (game.gold < cost) {
    game.toast = "金币不足。";
    return false;
  }
  game.gold -= cost;
  game.seeds[cropId] = (game.seeds[cropId] || 0) + count;
  game.toast = `购买了 ${count} 个${crop.seedName}。`;
  return true;
}

function sellCrop(cropId, count) {
  const crop = CROPS[cropId];
  if ((game.bag[cropId] || 0) < count) {
    game.toast = "仓库里的作物不够。";
    return false;
  }
  game.bag[cropId] -= count;
  game.gold += crop.sell * count;
  game.toast = `卖出了 ${count} 个${crop.name}。`;
  return true;
}

function completeOrder(orderId) {
  const order = ORDERS.find((item) => item.id === orderId);
  if (!order || game.completedOrders.includes(orderId)) return false;
  const canComplete = Object.keys(order.require).every((cropId) => (game.bag[cropId] || 0) >= order.require[cropId]);
  if (!canComplete) {
    game.toast = "订单材料还不够。";
    return false;
  }
  Object.keys(order.require).forEach((cropId) => {
    game.bag[cropId] -= order.require[cropId];
  });
  game.gold += order.rewardGold;
  addXp(order.rewardXp);
  game.completedOrders.push(orderId);
  game.toast = `完成订单：${order.title}。`;
  return true;
}

function tickOfflineGrowth(state) {
  const elapsed = Date.now() - (state.lastSavedAt || Date.now());
  const days = Math.min(2, Math.floor(elapsed / (1000 * 60 * 60 * 8)));
  for (let i = 0; i < days; i += 1) {
    game = state;
    nextDay();
  }
  return state;
}

function render() {
  $("#dateText").textContent = `第 ${game.day} 天 · ${game.season} · ${game.weather}`;
  $("#clockText").textContent = game.clock;
  $("#goldText").textContent = `🪙 ${game.gold}`;
  $("#energyText").textContent = `⚡ ${game.energy}/${game.maxEnergy}`;
  $("#levelText").textContent = `Lv.${game.level}`;
  $("#shopGold").textContent = `🪙 ${game.gold}`;
  $("#messageText").textContent = game.toast;
  $("#xpFill").style.width = `${Math.min(100, Math.floor((game.xp / getXpToNext(game.level)) * 100))}%`;

  renderPlots();
  renderSeeds();
  renderTools();
  renderShop();
  renderOrders();
  renderBag();
}

function renderPlots() {
  $("#plotGrid").innerHTML = game.plots
    .map((plot) => {
      const crop = plot.cropId ? CROPS[plot.cropId] : null;
      const classes = ["plot"];
      if (plot.cropId) classes.push("planted");
      if (plot.watered) classes.push("watered");
      if (plot.ready) classes.push("ready");
      if (plot.bump) classes.push("bump");
      return `
        <button class="${classes.join(" ")}" data-action="plot" data-id="${plot.id}" aria-label="地块 ${plot.id + 1}">
          ${crop ? `<span class="crop stage-${plot.stage}">${crop.emoji}</span>` : ""}
        </button>
      `;
    })
    .join("");
}

function renderSeeds() {
  $("#seedDock").innerHTML = Object.values(CROPS)
    .map((crop) => `
      <button class="seed-chip ${game.selectedSeed === crop.id ? "active" : ""}" data-action="seed" data-id="${crop.id}">
        <span>${crop.emoji}</span>
        <span>${crop.seedName}</span>
        <span class="count">x${game.seeds[crop.id] || 0}</span>
      </button>
    `)
    .join("");
}

function renderTools() {
  $("#toolDock").innerHTML = TOOLS.map((tool) => `
    <button class="tool ${game.selectedTool === tool.id ? "active" : ""}" data-action="tool" data-id="${tool.id}">
      <span>${tool.icon}</span><br />
      <span>${tool.name}</span>
    </button>
  `).join("");
}

function renderShop() {
  $("#goodsList").innerHTML = Object.values(CROPS)
    .map((crop) => `
      <article class="good">
        <div class="good-icon">${crop.emoji}</div>
        <div>
          <h3>${crop.seedName}</h3>
          <p>${crop.season}季 · 照料 ${crop.waterNeed} 次成熟 · 买 ${crop.buy} 金 · 卖 ${crop.sell} 金</p>
          <p>种子 x${game.seeds[crop.id] || 0} · 仓库 x${game.bag[crop.id] || 0}</p>
          <div class="mini-actions">
            <button class="mini-btn" data-action="buy" data-id="${crop.id}" data-count="1">买 1</button>
            <button class="mini-btn" data-action="buy" data-id="${crop.id}" data-count="5">买 5</button>
            <button class="mini-btn sell" data-action="sell" data-id="${crop.id}" data-count="1">卖 1</button>
          </div>
        </div>
      </article>
    `)
    .join("");
}

function renderOrders() {
  $("#orderList").innerHTML = ORDERS.map((order) => {
    const done = game.completedOrders.includes(order.id);
    const needs = Object.keys(order.require)
      .map((cropId) => {
        const crop = CROPS[cropId];
        const have = game.bag[cropId] || 0;
        const need = order.require[cropId];
        return `
          <div class="need ${have >= need ? "enough" : ""}">
            <span>${crop.emoji}</span>
            <span>${crop.name}</span>
            <span>${have}/${need}</span>
          </div>
        `;
      })
      .join("");
    return `
      <article class="order-card">
        <h3>${order.title} ${done ? "· 已完成" : ""}</h3>
        <p>${order.desc}</p>
        <div class="needs">${needs}</div>
        <div class="reward">
          <span>🪙 ${order.rewardGold}</span>
          <span>经验 +${order.rewardXp}</span>
        </div>
        <button class="mini-btn" data-action="order" data-id="${order.id}" ${done ? "disabled" : ""}>交付订单</button>
      </article>
    `;
  }).join("");
}

function renderBag() {
  $("#bagGrid").innerHTML = Object.values(CROPS)
    .map((crop) => `
      <div class="bag-item">
        <div>
          <strong>${crop.emoji}</strong>
          <div>${crop.name}</div>
          <div>x${game.bag[crop.id] || 0}</div>
        </div>
      </div>
    `)
    .join("");
}

function commit() {
  saveState();
  render();
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;

  const action = target.dataset.action;
  const id = target.dataset.id;

  if (action === "plot") {
    const plotId = Number(id);
    interactPlot(plotId);
    commit();
    window.setTimeout(() => {
      if (game.plots[plotId]) game.plots[plotId].bump = false;
      commit();
    }, 380);
    return;
  }

  if (action === "seed") {
    game.selectedSeed = id;
    game.selectedTool = "seed";
  }

  if (action === "tool") {
    game.selectedTool = id;
  }

  if (action === "buy") {
    buySeed(id, Number(target.dataset.count));
  }

  if (action === "sell") {
    sellCrop(id, Number(target.dataset.count));
  }

  if (action === "order") {
    completeOrder(id);
  }

  commit();
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".drawer").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    $(`#${tab.dataset.tab}Panel`).classList.add("active");
  });
});

$("#sleepBtn").addEventListener("click", () => {
  if (window.confirm("结束今天并进入下一天？")) {
    nextDay();
    commit();
  }
});

$("#sellCurrentBtn").addEventListener("click", () => {
  sellCrop(game.selectedSeed, 1);
  commit();
});

$("#resetBtn").addEventListener("click", () => {
  if (window.confirm("确定要清空当前网页存档吗？")) {
    localStorage.removeItem(STORAGE_KEY);
    game = createDefaultState();
    commit();
  }
});

commit();
