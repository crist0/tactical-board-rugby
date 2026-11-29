<template>
  <aside class="right-sidebar-wrapper">
    <div class="right-sidebar-inner">
      <!-- Tabbed Navigation: Bench | Layers -->
      <div class="right-sidebar-tabs">
        <button class="sidebar-tab" :class="{ 'is-active': uiStore.activeRightTab === 'bench' }" @click="switchTab('bench')">Bench</button>
        <button class="sidebar-tab" :class="{ 'is-active': uiStore.activeRightTab === 'layers' }" @click="switchTab('layers')">Layers<span class="layers-count-badge">{{ layersCount }}</span></button>
      </div>

      <!-- ── Tab: Bench ── -->
      <template v-if="uiStore.activeRightTab === 'bench'">
        <section class="bench-section">
          <div class="section-header">
            <h3 class="section-title">Team A Bench</h3>
          <input
            type="color"
            :value="playStore.teamAColor"
            @input="updateTeamColor('A', $event.target.value)"
          />
        </div>
        <div class="bench-grid">
          <div
            v-for="player in teamAPlayers"
            :key="player.id"
            :class="[
              'bench-item',
              'bench-item--player',
              { 'is-ghost': player.location === 'field' }
            ]"
            :draggable="player.location !== 'field'"
            @dragstart="handleDragStart($event, player, 'player')"
            @dblclick="handleDoubleClick(player, 'player')"
          >
            <Player :player="player" />
          </div>
        </div>
      </section>

      <section class="bench-section">
        <div class="section-header">
          <h3 class="section-title">Team B Bench</h3>
          <input
            type="color"
            :value="playStore.teamBColor"
            @input="updateTeamColor('B', $event.target.value)"
          />
        </div>
        <div class="bench-grid">
          <div
            v-for="player in teamBPlayers"
            :key="player.id"
            :class="[
              'bench-item',
              'bench-item--player',
              { 'is-ghost': player.location === 'field' }
            ]"
            :draggable="player.location !== 'field'"
            @dragstart="handleDragStart($event, player, 'player')"
            @dblclick="handleDoubleClick(player, 'player')"
          >
            <Player :player="player" />
          </div>
        </div>
      </section>

      <section class="bench-section">
        <h3 class="section-title">Ball</h3>
        <div class="ball-slot">
          <div
            :class="[
              'bench-item',
              'bench-item--ball',
              { 'is-ghost': playStore.ball.location === 'field' }
            ]"
            :draggable="playStore.ball.location !== 'field'"
            @dragstart="handleDragStart($event, playStore.ball, 'ball')"
            @dblclick="handleDoubleClick(playStore.ball, 'ball')"
          >
            <Ball :ball="playStore.ball" />
          </div>
        </div>
      </section>

      <section class="reset-section">
        <div v-if="showConfirmReset" class="reset-confirm">
          <p>Are you sure?</p>
          <button @click="confirmReset(true)" class="confirm-btn confirm-btn--yes">Yes</button>
          <button @click="confirmReset(false)" class="confirm-btn confirm-btn--no">No</button>
        </div>
        <button v-else @click="handleResetClick" class="reset-btn">Reset Board</button>
      </section>
      </template>

      <!-- ── Tab: Layers ── -->
      <template v-if="uiStore.activeRightTab === 'layers'">
        <section class="layers-section">
          <h3 class="section-title">Drawings</h3>
          <div v-if="reversedDrawings.length === 0" class="layers-empty">No drawings in this keyframe</div>
          <ul v-else class="layers-list">
            <li v-for="(d, idx) in reversedDrawings" :key="d.id" class="layer-item" :class="{ 'is-drawing': true, 'is-hovered': isLayerHovered('drawing', d.id) }"
              @mouseenter="uiStore.setHoveredLayerItem({ type: 'drawing', id: d.id })" @mouseleave="clearHoveredLayerItem">
              <span class="layer-swatch" :style="{ backgroundColor: d.color }"></span>
              <span class="layer-label">{{ drawingLabel(d) }}</span>
              <div class="layer-actions">
                <button class="layer-btn layer-btn--up" :disabled="idx === 0" @click="moveDrawing(d.id, 'up')" title="Move up">&#8593;</button>
                <button class="layer-btn layer-btn--down" :disabled="idx === reversedDrawings.length - 1" @click="moveDrawing(d.id, 'down')" title="Move down">&#8595;</button>
                <button class="layer-btn layer-btn--delete" @click="deleteDrawing(d.id)" title="Delete">&#10005;</button>
              </div>
            </li>
          </ul>
        </section>
        <section class="layers-section">
          <h3 class="section-title">On-Field Players</h3>
          <div v-if="sortedFieldPlayers.length === 0" class="layers-empty">No players on the field</div>
          <ul v-else class="layers-list">
            <li v-for="player in sortedFieldPlayers" :key="player.id" class="layer-item" :class="{ 'is-player': true, 'is-hovered': isLayerHovered('player', player.id) }"
              @mouseenter="uiStore.setHoveredLayerItem({ type: 'player', id: player.id })" @mouseleave="clearHoveredLayerItem">
              <span class="layer-swatch" :style="{ backgroundColor: player.team === 'A' ? playStore.teamAColor : playStore.teamBColor }"></span>
              <span class="layer-label">Team {{ player.team }} &middot; #{{ player.number }}</span>
              <div class="layer-actions">
                <button class="layer-btn layer-btn--return" @click="returnPlayer(player.id)" title="Return to bench">&#8617;</button>
              </div>
            </li>
          </ul>
        </section>
      </template>
      </div>

    <button
      class="sidebar-handle sidebar-handle--right"
      type="button"
      :aria-label="uiStore.isRightSidebarOpen ? 'Close bench panel' : 'Open bench panel'"
      :title="uiStore.isRightSidebarOpen ? 'Close bench panel' : 'Open bench panel'"
      @click="uiStore.toggleRightSidebar"
    >
      <svg
        v-if="uiStore.isRightSidebarOpen"
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <polyline
          points="9 18 15 12 9 6"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <svg
        v-else
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <polyline
          points="15 18 9 12 15 6"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </aside>
</template>

<script setup>
import { computed, ref } from 'vue'
import Player from '@/components/players/Player.vue'
import Ball from '@/components/ball/Ball.vue'
import { usePlayStore } from '@/stores/playStore'
import { useUiStore } from '@/stores/uiStore'

const playStore = usePlayStore()
const uiStore = useUiStore()
const showConfirmReset = ref(false)

/**
 * @returns {Array} The players of team A.
 */
const teamAPlayers = computed(() => playStore.players.filter(player => player.team === 'A'))

/**
 * @returns {Array} The players of team B.
 */
const teamBPlayers = computed(() => playStore.players.filter(player => player.team === 'B'))

/**
 * Total count of drawings + on-field players for the Layers badge.
 * @returns {number}
 */
const layersCount = computed(() => {
  const drawings = playStore.drawings.length
  const onField = playStore.players.filter(p => p.location === 'field').length
  return drawings + onField
})

/**
 * Drawings in reverse array order so the topmost rendered SVG layer appears first.
 * @returns {Array}
 */
const reversedDrawings = computed(() => {
  const arr = [...playStore.drawings]
  arr.reverse()
  return arr
})

/**
 * On-field players sorted by Team A first, then Team B, then ascending jersey number.
 * @returns {Array}
 */
const sortedFieldPlayers = computed(() => {
  return playStore.players
    .filter(p => p.location === 'field')
    .sort((a, b) => {
      if (a.team !== b.team) return a.team === 'A' ? -1 : 1
      return a.number - b.number
    })
})

/**
 * Check if a given type/id matches the currently hovered layer item.
 * @param {'drawing'|'player'} type
 * @param {string|number} id
 * @returns {boolean}
 */
const isLayerHovered = (type, id) => {
  const item = uiStore.hoveredLayerItem
  return item && item.type === type && item.id === id
}

/**
 * Generates a readable label for a drawing object.
 * @param {{ type: string, content?: string, withArrowhead?: boolean }} d
 * @returns {string}
 */
const drawingLabel = d => {
  switch (d.type) {
    case 'pencil': return 'Pencil'
    case 'line': return d.withArrowhead ? 'Arrow' : 'Line'
    case 'curve': return 'Curve'
    case 'rectangle': return 'Rectangle'
    case 'circle': return 'Circle'
    case 'triangle': return 'Triangle'
    case 'text': {
      const preview = (d.content || '').replace(/\n/g, ' ')
      return preview.length > 20 ? `Text: "${preview.slice(0, 20)}…"` : `Text: "${preview}"`
    }
    case 'marker': {
      const names = { cone: 'Cone', shield: 'Tackle Shield', pole: 'Pole', cross: 'Mark (X)' }
      return names[d.markerType] || 'Marker'
    }
    default: return d.type || 'Drawing'
  }
}

/**
 * Updates the color for a specified team.
 * @param {'A' | 'B'} team - The team to update ('A' or 'B').
 * @param {string} color - The new hex color code.
 */
const updateTeamColor = (team, color) => {
  playStore.updateTeamColor(team, color)
}

/**
 * Handles the drag start event for an item.
 * Creates a custom drag image and passes item data to the drop zone.
 * @param {DragEvent} event The drag start event.
 * @param {object} item The item being dragged (player or ball).
 * @param {string} type The type of the item ('player' or 'ball').
 */
const handleDragStart = (event, item, type) => {
  if (item.location === 'field') {
    event.preventDefault()
    return
  }
  event.dataTransfer.setData(
    'text/plain',
    JSON.stringify({
      id: item.id,
      type
    })
  )

  // Create a clean clone for the drag image
  const dragImage = event.target.cloneNode(true)
  dragImage.style.position = 'absolute'
  dragImage.style.top = '-1000px'
  dragImage.style.background = 'transparent'
  document.body.appendChild(dragImage)

  // Set the custom drag image
  event.dataTransfer.setDragImage(
    dragImage,
    event.target.offsetWidth / 2,
    event.target.offsetHeight / 2
  )

  // Clean up the cloned element
  setTimeout(() => {
    document.body.removeChild(dragImage)
  }, 0)
}

/**
 * Handles the double click event for an item on the bench.
 * If the item is on the field, it will be returned to the bench.
 * @param {object} item The item that was double clicked.
 * @param {string} type The type of the item ('player' or 'ball').
 */
const handleDoubleClick = (item, type) => {
  if (item.location === 'field') {
    playStore.returnToBench(type, item.id)
  }
}

/**
 * Shows the confirmation dialog for resetting the board.
 */
const handleResetClick = () => {
  showConfirmReset.value = true
}

/**
 * Handles the confirmation of resetting the board.
 * @param {boolean} confirmed - Whether the user confirmed the reset.
 */
const confirmReset = confirmed => {
  if (confirmed) {
    playStore.resetBoard()
  }
  showConfirmReset.value = false
}

/**
 * Switches the active right sidebar tab and clears hovered layer item.
 * @param {'bench'|'layers'} tab
 */
const switchTab = tab => {
  uiStore.setActiveRightTab(tab)
}

/**
 * Clears the hovered layer item (used on mouseleave).
 */
const clearHoveredLayerItem = () => {
  uiStore.setHoveredLayerItem(null)
}

/**
 * Moves a drawing up or down in the z-order.
 * @param {string} id - The drawing ID.
 * @param {'up'|'down'} direction
 */
const moveDrawing = async (id, direction) => {
  await playStore.moveDrawingLayer(id, direction)
}

/**
 * Deletes a drawing with undo support.
 * @param {string} id - The drawing ID.
 */
const deleteDrawing = async id => {
  uiStore.setHoveredLayerItem(null)
  await playStore.deleteDrawingWithUndo(id)
}

/**
 * Returns a player to the bench from the Layers panel.
 * @param {string} id - The player ID.
 */
const returnPlayer = async id => {
  uiStore.setHoveredLayerItem(null)
  await playStore.returnToBench('player', id)
}
</script>

<style lang="scss" scoped>
.right-sidebar-wrapper {
  position: relative;
  overflow: visible;
  height: 100%;
}

.right-sidebar-inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
  background-color: #fff3db;
  color: #7a4b00;
  padding: 14px 12px;
  overflow-y: auto;
  overflow-x: hidden;
  transition: all 0.3s ease-in-out;
  border: 2px dashed transparent;
}

.team-colors-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.color-pickers {
  display: flex;
  justify-content: space-around;
  gap: 8px;
}

.color-picker {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-picker label {
  font-size: 12px;
  font-weight: 600;
}

.color-picker input[type='color'] {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  width: 28px;
  height: 28px;
  background-color: transparent;
  border: none;
  cursor: pointer;
}

.color-picker input[type='color']::-webkit-color-swatch-wrapper {
  padding: 0;
  border-radius: 50%;
}

.color-picker input[type='color']::-webkit-color-swatch {
  border: 1px solid #000;
  border-radius: 50%;
}

.color-picker input[type='color']::-moz-color-swatch {
  border: 1px solid #000;
  border-radius: 50%;
}

.bench-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-title {
  margin: 0;
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.03em;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-header input[type='color'] {
  width: 24px;
  height: 24px;
  border: 1px solid #ccc;
  cursor: pointer;
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  background-color: transparent;
  padding: 0;
}

.section-header input[type='color']::-webkit-color-swatch-wrapper {
  padding: 0;
}

.section-header input[type='color']::-webkit-color-swatch {
  border: none;
}

.bench-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  justify-items: center;
}

.ball-slot {
  min-height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bench-item {
  cursor: grab;
  background: transparent !important;
  border: none;
  padding: 0;
  border-radius: 50%;
  transition: all 0.2s ease-in-out;
}

.bench-item.is-ghost {
  opacity: 0.3;
  cursor: not-allowed;
  filter: grayscale(80%);
}

.bench-item--player {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: transparent;
}

.bench-item--ball {
  width: 18px;
  height: 28px;
  border-radius: 50%;
  background: transparent;
}

.reset-section {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid #e0c9a6;
}

.reset-btn {
  width: 100%;
  padding: 8px;
  border: none;
  background-color: #f0e6d2;
  color: #7a4b00;
  cursor: pointer;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
}

.reset-confirm {
  text-align: center;
  font-size: 12px;

  p {
    margin: 0 0 8px;
  }
}

.confirm-btn {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  margin: 0 4px;
}

.confirm-btn--yes {
  background-color: #d9534f;
  color: white;
}

.confirm-btn--no {
  background-color: #ccc;
}

/* ── Tabbed navigation ── */
.right-sidebar-tabs {
  display: flex;
  gap: 2px;
  border-bottom: 1px solid #e0c9a6;
  padding-bottom: 8px;
  margin-bottom: 8px;
}

.sidebar-tab {
  flex: 1;
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  background-color: #f0e6d2;
  color: #7a4b00;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:hover {
    background-color: #e0c9a6;
  }

  &.is-active {
    background-color: #1e293b;
    color: #e2e8f0;
  }

  .layers-count-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 6px;
    border-radius: 999px;
    background-color: #d9534f;
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    margin-left: 4px;
  }
}

/* ── Layers tab ── */
.layers-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 4px;
}

.layers-empty {
  padding: 8px;
  font-size: 12px;
  color: #a08860;
  font-style: italic;
  text-align: center;
}

.layers-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.layer-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 4px;
  background-color: #faf2e4;
  transition: background-color 0.12s ease;
  min-height: 26px;

  &:hover {
    background-color: #e0c9a6;
  }

  &.is-hovered {
    background-color: #d4b890;
    outline: 1px solid #1e293b;
  }

  .layer-swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.25);
    flex-shrink: 0;
  }

  .layer-label {
    flex: 1;
    font-size: 12px;
    font-weight: 500;
    color: #1e293b;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .layer-actions {
    display: flex;
    gap: 2px;
    flex-shrink: 0;
  }
}

.layer-btn {
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background-color: transparent;
  color: #1e293b;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.1s ease;

  &:hover:not(:disabled) {
    background-color: #d4b890;
  }

  &:disabled {
    opacity: 0.3;
    cursor: default;
  }
}

.layer-btn--delete {
  color: #d9534f;

  &:hover:not(:disabled) {
    background-color: #f5c2c2;
  }
}

.layer-btn--return {
  color: #1e293b;

  &:hover {
    background-color: #c4b4a0;
  }
}

/* ── Right sidebar handle ── */
.sidebar-handle {
  position: absolute;
  top: 50%;
  z-index: 30;
  width: 28px;
  height: 48px;
  padding: 0;
  border: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background-color: #1e293b;
  color: #e2e8f0;
  transform: translateY(-50%);
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;

  &:hover {
    background-color: #334155;
  }
}

.sidebar-handle--right {
  left: 0;
  transform: translate(-100%, -50%);
  border-radius: 6px 0 0 6px;
  border: 1px solid #e0c9a6;
  border-style: solid none solid solid;
  border-color: #e0c9a6;
  background-color: #fff3db;
  color: #1e293b;

  &:hover {
    background-color: #f0e6d2;
  }
}

.sidebar-handle svg {
  display: block;
}
</style>
