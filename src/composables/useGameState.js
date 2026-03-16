import { reactive, readonly } from 'vue'

const state = reactive({
  money: 0,
  inventory: {
    wheat: 0,
    cacao: 0,
    pistachio: 0,
    flour: 0,
    chocolate: 0,
    dubaiChocolate: 0,
    dubaiCookie: 0,
  },
  upgrades: {
    farmingPower: 1,
    autoFarmingLevel: 0,
  }
})

// Farming Action
function farm(resource) {
  if (['wheat', 'cacao', 'pistachio'].includes(resource)) {
    state.inventory[resource] += state.upgrades.farmingPower
  }
}

// Crafting Logic
function craft(item) {
  const inv = state.inventory;
  if (item === 'flour') {
    if (inv.wheat >= 1) { inv.wheat -= 1; inv.flour += 1; return true; }
  } else if (item === 'chocolate') {
    if (inv.cacao >= 1) { inv.cacao -= 1; inv.chocolate += 1; return true; }
  } else if (item === 'dubaiChocolate') {
    if (inv.chocolate >= 1 && inv.pistachio >= 1) {
      inv.chocolate -= 1;
      inv.pistachio -= 1;
      inv.dubaiChocolate += 1;
      return true;
    }
  } else if (item === 'dubaiCookie') {
    if (inv.flour >= 1 && inv.dubaiChocolate >= 1) {
      inv.flour -= 1;
      inv.dubaiChocolate -= 1;
      inv.dubaiCookie += 1;
      return true;
    }
  }
  return false;
}

// Selling Logic
function sell(item) {
  const inv = state.inventory;
  if (item === 'dubaiChocolate' && inv.dubaiChocolate > 0) {
    inv.dubaiChocolate -= 1;
    state.money += 10000;
  } else if (item === 'dubaiCookie' && inv.dubaiCookie > 0) {
    inv.dubaiCookie -= 1;
    state.money += 50000;
  }
}

// Upgrades Logic
function buyUpgrade(type) {
  if (type === 'farmingPower') {
    const cost = 5000 * Math.pow(2, state.upgrades.farmingPower - 1);
    if (state.money >= cost) {
      state.money -= cost;
      state.upgrades.farmingPower += 1;
    }
  } else if (type === 'autoFarming') {
    const cost = 20000 * Math.pow(2, state.upgrades.autoFarmingLevel);
    if (state.money >= cost) {
      state.money -= cost;
      state.upgrades.autoFarmingLevel += 1;
    }
  }
}

// Automation Loop
let automationInterval = null
function startAutomation() {
  if (automationInterval) clearInterval(automationInterval)
  automationInterval = setInterval(() => {
    if (state.upgrades.autoFarmingLevel > 0) {
      state.inventory.wheat += state.upgrades.autoFarmingLevel;
      state.inventory.cacao += state.upgrades.autoFarmingLevel;
      state.inventory.pistachio += state.upgrades.autoFarmingLevel;
    }
  }, 1000);
}

// Start auto loop on file load (client side singleton logic setup)
startAutomation();

// Helper to format currency
const formatMoney = (amount) => new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' }).format(amount)

export function useGameState() {
  return {
    state: readonly(state),
    farm,
    craft,
    sell,
    buyUpgrade,
    formatMoney
  }
}
