const CROPS = {
  turnip: {
    id: "turnip",
    name: "月芽萝卜",
    emoji: "🥬",
    seedName: "萝卜种子",
    buy: 8,
    sell: 18,
    growTicks: 4,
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
    growTicks: 6,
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
    growTicks: 8,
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
    growTicks: 10,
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

module.exports = {
  CROPS,
  TOOLS,
  ORDERS
};
