<script setup>
import { ref, onMounted, onUnmounted, reactive, watch } from 'vue'
import { useGameState } from './composables/useGameState'

// Core logic hooks
const { state, farm, craft, sell, buyUpgrade, formatMoney } = useGameState()

// Modals state
const isShopOpen = ref(false)
const isUpgradesOpen = ref(false)
const isKitchenOpen = ref(false)

// Canvas reference
const canvasRef = ref(null)

// Game constants
const TILE_SIZE = 64
const MAP_WIDTH = 12
const MAP_HEIGHT = 8

// Interaction Feedback
const floatingTexts = ref([])
let textId = 0

const triggerFloatingText = (x, y, text, color = '#ff416c') => {
  const id = textId++
  floatingTexts.value.push({
    id,
    x: x,
    y: y - 20,
    text,
    color,
  })
  setTimeout(() => {
    floatingTexts.value = floatingTexts.value.filter(t => t.id !== id)
  }, 800)
}

// Player state
const player = reactive({
  x: TILE_SIZE * 5,
  y: TILE_SIZE * 3,
  speed: 4,
  facing: 'down',
  isMoving: false
})

// Input handling map
const keys = { w: false, a: false, s: false, d: false, ' ': false }
// Prevent repeated spacebar rapid fires
let spacePressed = false

// Map Architecture
const currentMap = ref('main')

// Map node definitions
// We define the sub-maps so we can easily swap them out.
const mapData = {
  main: {
    bg: '#dcdde1', // Concrete/City color
    nodes: [
      { id: 'door_wheat', type: 'portal', targetMap: 'farm_wheat', spawnX: 5, spawnY: 6, x: 1 * TILE_SIZE, y: 1 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '밀 농장' },
      { id: 'door_cacao', type: 'portal', targetMap: 'farm_cacao', spawnX: 5, spawnY: 6, x: 5 * TILE_SIZE, y: 1 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '카카오 농장' },
      { id: 'door_pistachio', type: 'portal', targetMap: 'farm_pistachio', spawnX: 5, spawnY: 6, x: 9 * TILE_SIZE, y: 1 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '피스타치오 농장' },
      
      { id: 'door_kitchen', type: 'portal', targetMap: 'kitchen', spawnX: 2, spawnY: 6, x: 1 * TILE_SIZE, y: 5 * TILE_SIZE, w: TILE_SIZE*2, h: TILE_SIZE, emoji: '👨‍🍳🚪', label: '제빵실 입장' },
      { id: 'door_shop', type: 'portal', targetMap: 'shop', spawnX: 5, spawnY: 6, x: 8 * TILE_SIZE, y: 6 * TILE_SIZE, w: TILE_SIZE*2, h: TILE_SIZE, emoji: '🏪🚪', label: '판매대 입장' },
      { id: 'door_upgrades', type: 'portal', targetMap: 'upgrades', spawnX: 5, spawnY: 6, x: 4 * TILE_SIZE, y: 6 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '⚙️🚪', label: '관리실 입장' },
    ]
  },
  farm_wheat: {
    bg: '#55efc4', // Green grass
    nodes: [
      { id: 'wheat_1', type: 'farm', subType: 'wheat', x: 2 * TILE_SIZE, y: 2 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🌾', label: '밀' },
      { id: 'wheat_2', type: 'farm', subType: 'wheat', x: 4 * TILE_SIZE, y: 4 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🌾', label: '밀' },
      { id: 'wheat_3', type: 'farm', subType: 'wheat', x: 8 * TILE_SIZE, y: 3 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🌾', label: '밀' },
      { id: 'exit_main', type: 'portal', targetMap: 'main', spawnX: 1, spawnY: 2, x: 5 * TILE_SIZE, y: 7 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '광장으로' },
    ]
  },
  farm_cacao: {
    bg: '#81ecec', // Mint grass
    nodes: [
      { id: 'cacao_1', type: 'farm', subType: 'cacao', x: 2 * TILE_SIZE, y: 2 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🌳', label: '카카오' },
      { id: 'cacao_2', type: 'farm', subType: 'cacao', x: 6 * TILE_SIZE, y: 3 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🌳', label: '카카오' },
      { id: 'cacao_3', type: 'farm', subType: 'cacao', x: 9 * TILE_SIZE, y: 5 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🌳', label: '카카오' },
      { id: 'exit_main', type: 'portal', targetMap: 'main', spawnX: 5, spawnY: 2, x: 5 * TILE_SIZE, y: 7 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '광장으로' },
    ]
  },
  farm_pistachio: {
    bg: '#a29bfe', // purple tinged grass
    nodes: [
      { id: 'pistachio_1', type: 'farm', subType: 'pistachio', x: 3 * TILE_SIZE, y: 1 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🪴', label: '피스타치오' },
      { id: 'pistachio_2', type: 'farm', subType: 'pistachio', x: 5 * TILE_SIZE, y: 4 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🪴', label: '피스타치오' },
      { id: 'pistachio_3', type: 'farm', subType: 'pistachio', x: 7 * TILE_SIZE, y: 2 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🪴', label: '피스타치오' },
      { id: 'exit_main', type: 'portal', targetMap: 'main', spawnX: 9, spawnY: 2, x: 5 * TILE_SIZE, y: 7 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '광장으로' },
    ]
  },
  kitchen: {
    bg: '#f1f2f6', // Clean tile floor
    nodes: [
      { id: 'oven', type: 'station', subType: 'kitchen', x: 5 * TILE_SIZE, y: 2 * TILE_SIZE, w: TILE_SIZE*2, h: TILE_SIZE*2, emoji: '🔥', label: '화덕 (제빵)' },
      { id: 'exit_main', type: 'portal', targetMap: 'main', spawnX: 1, spawnY: 6, x: 2 * TILE_SIZE, y: 7 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '광장으로' },
    ]
  },
  shop: {
    bg: '#eccc68', // Wooden floor
    nodes: [
      { id: 'counter', type: 'UI', subType: 'shop', x: 4 * TILE_SIZE, y: 2 * TILE_SIZE, w: TILE_SIZE*4, h: TILE_SIZE, emoji: '💰', label: '계산대 (판매)' },
      { id: 'exit_main', type: 'portal', targetMap: 'main', spawnX: 8, spawnY: 7, x: 5 * TILE_SIZE, y: 7 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '광장으로' },
    ]
  },
  upgrades: {
    bg: '#ffa502', // Orange tint for workshop
    nodes: [
      { id: 'desk', type: 'UI', subType: 'upgrades', x: 5 * TILE_SIZE, y: 3 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE*2, emoji: '📜', label: '관리 데스크' },
      { id: 'exit_main', type: 'portal', targetMap: 'main', spawnX: 4, spawnY: 7, x: 5 * TILE_SIZE, y: 7 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE, emoji: '🚪', label: '광장으로' },
    ]
  }
}

// Determine what is in front of the player
function getFacingRect() {
  const range = TILE_SIZE * 0.5;
  const rect = { x: player.x, y: player.y, w: TILE_SIZE, h: TILE_SIZE }
  
  if (player.facing === 'up') rect.y -= range;
  if (player.facing === 'down') rect.y += range;
  if (player.facing === 'left') rect.x -= range;
  if (player.facing === 'right') rect.x += range;
  
  return rect;
}

// AABB Collision utility
function isColliding(rect1, rect2) {
  return (
    rect1.x < rect2.x + rect2.w &&
    rect1.x + rect1.w > rect2.x &&
    rect1.y < rect2.y + rect2.h &&
    rect1.y + rect1.h > rect2.y
  );
}

// Handle Interaction Action
function handleInteraction() {
  if (isShopOpen.value || isUpgradesOpen.value || isKitchenOpen.value) return;

  const facingRect = getFacingRect();
  const activeNodes = mapData[currentMap.value].nodes;
  
  // Find which node we are facing
  const node = activeNodes.find(n => isColliding(facingRect, { x: n.x, y: n.y, w: n.w, h: n.h }))
  
  if (node) {
    if (node.type === 'UI') {
      if (node.subType === 'shop') isShopOpen.value = true;
      if (node.subType === 'upgrades') isUpgradesOpen.value = true;
    } else if (node.type === 'station') {
      if (node.subType === 'kitchen') isKitchenOpen.value = true;
    }
  }
}

// Engine Loop
let animationFrameId
let lastTime = 0

function gameLoop(time) {
  updatePhysics()
  renderCanvas()
  animationFrameId = requestAnimationFrame(gameLoop)
}

function updatePhysics() {
  if (isShopOpen.value || isUpgradesOpen.value || isKitchenOpen.value) return;

  let dx = 0; let dy = 0;
  
  if (keys.w || keys.ArrowUp) { dy -= player.speed; player.facing = 'up'; }
  if (keys.s || keys.ArrowDown) { dy += player.speed; player.facing = 'down'; }
  if (keys.a || keys.ArrowLeft) { dx -= player.speed; player.facing = 'left'; }
  if (keys.d || keys.ArrowRight) { dx += player.speed; player.facing = 'right'; }

  // Normalize diagonal
  if (dx !== 0 && dy !== 0) {
    const length = Math.sqrt(dx*dx + dy*dy);
    dx = (dx / length) * player.speed;
    dy = (dy / length) * player.speed;
  }

  let newX = player.x + dx;
  let newY = player.y + dy;

  // Map Bounds Collision
  const maxX = (MAP_WIDTH - 1) * TILE_SIZE;
  const maxY = (MAP_HEIGHT - 1) * TILE_SIZE;
  if (newX < 0) newX = 0;
  if (newX > maxX) newX = maxX;
  if (newY < 0) newY = 0;
  if (newY > maxY) newY = maxY;

  // Object Collision check against CURRENT map features only
  const activeNodes = mapData[currentMap.value].nodes;
  const playerRect = { x: newX + 16, y: newY + 16, w: 32, h: 32 }
  let hit = false;
  
  for (const node of activeNodes) {
    const nodeRect = { x: node.x, y: node.y, w: node.w, h: node.h }
    if (isColliding(playerRect, nodeRect)) {
      if (node.type === 'farm') {
        farm(node.subType);
        
        const floatX = window.innerWidth/2 - (MAP_WIDTH*TILE_SIZE)/2 + node.x + TILE_SIZE/2;
        const floatY = 100 + node.y;
        triggerFloatingText(floatX, floatY, `+${state.upgrades.farmingPower} ${node.label}`);
        
        // Relocate node to a random tile on the map
        node.x = Math.floor(Math.random() * MAP_WIDTH) * TILE_SIZE;
        // Keep it off the bottom tile row to not overlap UI too much
        node.y = Math.floor(Math.random() * (MAP_HEIGHT - 1)) * TILE_SIZE; 
        
        // Do not set hit = true, farm objects can be walked over
      } else if (node.type === 'portal') {
        currentMap.value = node.targetMap;
        player.x = node.spawnX * TILE_SIZE;
        player.y = node.spawnY * TILE_SIZE;
        hit = true;
        break;
      } else {
        hit = true; 
        break;
      }
    }
  }

  if (!hit) {
    player.x = newX;
    player.y = newY;
  }

  player.isMoving = dx !== 0 || dy !== 0;

  // Interaction
  if (keys[' '] && !spacePressed) {
    spacePressed = true;
    handleInteraction();
  } else if (!keys[' ']) {
    spacePressed = false;
  }
}

function renderCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  
  const mapRef = mapData[currentMap.value];

  // Draw Background contextually
  ctx.fillStyle = mapRef.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Draw Grid Lines (optional for aesthetic)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)'
  ctx.lineWidth = 1
  for(let x=0; x<canvas.width; x+=TILE_SIZE) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for(let y=0; y<canvas.height; y+=TILE_SIZE) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  // Draw Map Title Overlay on Canvas
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.font = '24px Noto Sans KR, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`🗺️ Location: ${currentMap.value.toUpperCase()}`, 15, 30)


  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Render Current Map Nodes
  mapRef.nodes.forEach(node => {
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.1)'
    ctx.beginPath(); ctx.ellipse(node.x + node.w/2, node.y + node.h - 10, node.w*0.4, node.h*0.2, 0, 0, Math.PI*2); ctx.fill();

    // label tag
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.roundRect(node.x - 10, node.y - 15, node.w + 20, 20, 10)
    ctx.fill()
    ctx.fillStyle = node.type === 'portal' ? '#2980b9' : '#ff416c'
    ctx.font = '12px Noto Sans KR, sans-serif'
    ctx.fontWeight = 'bold'
    ctx.fillText(node.label, node.x + node.w/2, node.y - 5);
    
    // Emoji Asset
    ctx.font = `${TILE_SIZE * 0.7}px Arial`;
    // Center it horizontally but adjust vertical based on node height assuming 1 block is origin
    ctx.fillText(node.emoji, node.x + node.w/2, node.y + node.h/2);
  })

  // Render Player Character
  const px = player.x + TILE_SIZE/2
  const py = player.y + TILE_SIZE/2
  
  // Player Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)'
  ctx.beginPath(); ctx.ellipse(px, player.y + TILE_SIZE - 5, 20, 8, 0, 0, Math.PI*2); ctx.fill();

  // Player Bobbing
  const bob = player.isMoving ? Math.sin(Date.now() / 100) * 5 : 0;
  
  ctx.font = '50px Arial';
  let playerEmoji = '🧑‍🌾'
  if (player.facing === 'left') playerEmoji = '🏃' 
  ctx.fillText(playerEmoji, px, py + bob);

  // Draw facing indicator
  const faceX = px + (player.facing === 'right' ? 30 : player.facing === 'left' ? -30 : 0)
  const faceY = py + (player.facing === 'down' ? 30 : player.facing === 'up' ? -30 : 0)
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.beginPath(); ctx.arc(faceX, faceY, 5, 0, Math.PI*2); ctx.fill();
}

// Input listeners
const handleKeyDown = (e) => { 
  if (keys[e.key] !== undefined) keys[e.key] = true;
  if (e.key.startsWith('Arrow')) keys[e.key] = true;
  if(e.key === ' ' && (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT')) {
    e.preventDefault(); 
  }
}
const handleKeyUp = (e) => { 
  if (keys[e.key] !== undefined) keys[e.key] = false;
  if (e.key.startsWith('Arrow')) keys[e.key] = false;
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
  
  if (canvasRef.value) {
    canvasRef.value.width = MAP_WIDTH * TILE_SIZE
    canvasRef.value.height = MAP_HEIGHT * TILE_SIZE
  }
  
  animationFrameId = requestAnimationFrame(gameLoop)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
  cancelAnimationFrame(animationFrameId)
})

const handleCraftUI = (e, item, name) => {
  const success = craft(item)
  if (success) {
    triggerFloatingText(e.clientX, e.clientY, `+1 ${name}`, '#00c6ff')
  } else {
    triggerFloatingText(e.clientX, e.clientY, `재료 부족!`, '#ff4b2b')
  }
}
const handleSellUI = (e, item, priceStr) => {
  if (state.inventory[item] > 0) {
    sell(item)
    triggerFloatingText(e.clientX, e.clientY, `+${priceStr}`, '#20bf55')
  } else {
    triggerFloatingText(e.clientX, e.clientY, `재고 부족!`, '#ff4b2b')
  }
}
</script>

<template>
  <div class="wrapper">
    <header class="glass-panel text-center header-panel">
      <div class="header-content">
        <div>
          <h1 class="text-gradient" style="font-size: 2rem; margin:0;">우당탕탕 베이커리 월드</h1>
          <p class="text-dim" style="margin:0; font-weight:600;">마을 포탈(🚪)을 통해 원하는 건물과 농장으로 이동하세요.</p>
        </div>
        <div class="money-display" style="background: rgba(255,255,255,0.7); padding: 0.5rem 1.5rem; border-radius: 20px;">
          <h2 style="margin:0;">💰 <span class="text-gradient">{{ formatMoney(state.money) }}</span></h2>
        </div>
      </div>
    </header>

    <div class="canvas-container">
      <canvas ref="canvasRef" class="game-canvas glass-panel" style="padding: 0; overflow: hidden;"></canvas>
      
      <!-- Inventory Side HUD -->
      <div class="hud-inventory glass-panel">
        <h4 style="margin:0; margin-bottom: 0.5rem; text-align:center;">📦 내 가방</h4>
        <div class="inv-item">🌾 밀: <span>{{ state.inventory.wheat }}</span></div>
        <div class="inv-item">🌳 카카오: <span>{{ state.inventory.cacao }}</span></div>
        <div class="inv-item">🪴 피스타: <span>{{ state.inventory.pistachio }}</span></div>
        <hr style="margin:0.5rem 0; border:1px solid rgba(0,0,0,0.1);"/>
        <div class="inv-item">🍚 밀가루: <span>{{ state.inventory.flour }}</span></div>
        <div class="inv-item">🍫 초콜릿: <span>{{ state.inventory.chocolate }}</span></div>
        <div class="inv-item" style="color:#d35400;">📦 두바이 초코: <span>{{ state.inventory.dubaiChocolate }}</span></div>
        <div class="inv-item" style="color:#c0392b; font-weight:bold;">🍪 쫀득 쿠키: <span>{{ state.inventory.dubaiCookie }}</span></div>
      </div>
    </div>


    <!-- Kitchen Widget Modal -->
    <div v-if="isKitchenOpen" class="modal-overlay" @click.self="isKitchenOpen = false">
      <div class="modal-content text-center" style="max-width: 600px;">
        <button class="modal-close" @click="isKitchenOpen = false">&times;</button>
        <h2 class="text-gradient mb-2" style="background: linear-gradient(to right, #11998e, #38ef7d);">👩‍🍳 베이커리 조리대</h2>
        <p class="text-dim mb-6">가방 속 재료를 활용해 레시피를 만듭니다.</p>

        <div class="action-grid">
          <button class="btn btn-craft" @click="(e) => handleCraftUI(e, 'flour', '밀가루')">
            🌾 밀가루 빻기<br/>(밀 1) <br/><span class="badge mt-2">보유: {{ state.inventory.flour }}</span>
          </button>
          <button class="btn btn-craft" @click="(e) => handleCraftUI(e, 'chocolate', '초콜릿')">
            🍫 초콜릿 만들기<br/>(카카오 1) <br/><span class="badge mt-2">보유: {{ state.inventory.chocolate }}</span>
          </button>
          <button class="btn btn-craft" @click="(e) => handleCraftUI(e, 'dubaiChocolate', '두바이 초콜릿')">
            📦 두바이 초콜릿<br/>(초코1+피스타치오1) <br/><span class="badge mt-2">보유: {{ state.inventory.dubaiChocolate }}</span>
          </button>
          <button class="btn btn-craft" style="background: linear-gradient(135deg, #FF9A9E, #FECFEF); color: #B01A2E;" @click="(e) => handleCraftUI(e, 'dubaiCookie', '두바이 쫀득 쿠키')">
            🍪 쫀득 쿠키 완성!<br/>(두바이초코1+밀가루1)<br/><span class="badge mt-2">보유: {{ state.inventory.dubaiCookie }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Shop Widget Modal -->
    <div v-if="isShopOpen" class="modal-overlay" @click.self="isShopOpen = false">
      <div class="modal-content text-center">
        <button class="modal-close" @click="isShopOpen = false">&times;</button>
        <h2 class="text-gradient mb-2">손님 맞이 매대</h2>
        <p class="text-dim mb-6">고객들에게 달콤한 디저트를 판매하세요!</p>
        
        <div class="action-row">
          <button class="btn btn-sell" style="padding: 1rem; font-size: 1.1rem;" @click="(e) => handleSellUI(e, 'dubaiChocolate', '₩10,000')">
            두바이 초콜릿 단품 판매 (보유: {{ state.inventory.dubaiChocolate }})<br/>
            수익: +₩10,000
          </button>
          <button class="btn btn-sell" style="padding: 1.2rem; font-size: 1.3rem; margin-top: 1rem;" @click="(e) => handleSellUI(e, 'dubaiCookie', '₩50,000')">
            🍪 두바이 쫀득 쿠키 세트 판매! (보유: {{ state.inventory.dubaiCookie }})<br/>
            수익: +₩50,000
          </button>
        </div>
      </div>
    </div>

    <!-- Upgrades Widget Modal -->
    <div v-if="isUpgradesOpen" class="modal-overlay" @click.self="isUpgradesOpen = false">
      <div class="modal-content text-center">
        <button class="modal-close" @click="isUpgradesOpen = false">&times;</button>
        <h2 class="text-gradient mb-2" style="background: linear-gradient(right, #a18cd1, #fbc2eb);">매장 관리소</h2>
        <p class="text-dim mb-6">수익으로 가게 인프라를 확장하세요.</p>
        
        <div class="action-row text-left">
          <div style="background: rgba(0,0,0,0.05); padding: 1rem; border-radius: 12px; margin-bottom: 0.5rem;">
            <h4 style="color: #444; margin-bottom: 0.5rem;">농기구 개량 강화 (Lv.{{ state.upgrades.farmingPower }})</h4>
            <p style="font-size: 0.9rem; color: #666; margin-bottom: 1rem;">농장 작물 조작(Space) 시 수확량이 늘어납니다.</p>
            <button 
              class="btn w-100" 
              style="width: 100%;"
              :disabled="state.money < (5000 * Math.pow(2, state.upgrades.farmingPower - 1))"
              @click="buyUpgrade('farmingPower')"
            >
              개량 비용: {{ formatMoney(5000 * Math.pow(2, state.upgrades.farmingPower - 1)) }}
            </button>
          </div>

          <div style="background: rgba(0,0,0,0.05); padding: 1rem; border-radius: 12px;">
            <h4 style="color: #444; margin-bottom: 0.5rem;">정규직 알바 고용 (채용 인원: {{ state.upgrades.autoFarmingLevel }}명)</h4>
            <p style="font-size: 0.9rem; color: #666; margin-bottom: 1rem;">매초 알아서 창고에 원재료를 농사지어 쌓아줍니다.</p>
            <button 
              class="btn w-100"
              style="width: 100%;"
              :disabled="state.money < (20000 * Math.pow(2, state.upgrades.autoFarmingLevel))"
              @click="buyUpgrade('autoFarming')"
            >
              채용 공고 포스팅: {{ formatMoney(20000 * Math.pow(2, state.upgrades.autoFarmingLevel)) }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Global Floating Text Container -->
    <div 
      v-for="ft in floatingTexts" 
      :key="ft.id"
      class="floating-text"
      :style="{ left: ft.x + 'px', top: ft.y + 'px', color: ft.color, position: 'fixed', zIndex: 9999 }"
    >
      {{ ft.text }}
    </div>
  </div>
</template>

<style scoped>
.wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding-bottom: 2rem;
  width: 100%;
}
.header-panel {
  width: 100%;
  max-width: 900px;
}
.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.canvas-container {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: flex-start;
  gap: 1.5rem;
  margin-top: 1rem;
  position: relative;
}
.game-canvas {
  background: white; /* fallback */
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.2);
  cursor: crosshair;
}
.hud-inventory {
  min-width: 200px;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  font-weight: 600;
  font-size: 1.1rem;
}
.hud-inventory .inv-item {
  display: flex;
  justify-content: space-between;
}

.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}
.mt-2 { margin-top: 0.5rem; }
.mb-2 { margin-bottom: 0.5rem; }
.mb-6 { margin-bottom: 1.5rem; }
.text-center { text-align: center; }
.text-left { text-align: left; }
.w-100 { width: 100%; }
.action-row {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}
</style>
