<template>
  <div
    ref="wrapperRef"
    class="rugby-field-wrapper"
    @mousemove="handleMouseMove"
    @mouseup="handleMouseUp"
    @mouseleave="handleMouseLeave"
    @wheel.prevent="handleWheel"
  >
    <div
      ref="fieldRef"
      class="rugby-field"
      :class="{ 'is-dragging': uiStore.isDragging }"
      :style="fieldStyles"
    >
      <svg
        ref="svgRef"
        class="field-svg"
        viewBox="0 0 1240 740"
        @mousedown.prevent="handleMouseDown"
        @dragover.prevent
        @drop="handleDrop"
      >
        <FieldLines />
        <FieldGrid />
        <g id="field-elements">
          <DrawingLayer @start-text-edit="openTextEditor" />
          <foreignObject
            v-for="item in sortedElements"
            :key="item.id"
            :width="item.type === 'ball' ? ballWidth * uiStore.playerSize : elementSizeUnits"
            :height="item.type === 'ball' ? ballHeight * uiStore.playerSize : elementSizeUnits"
            :x="
              item.x -
              (item.type === 'ball' ? ballWidth * uiStore.playerSize : elementSizeUnits) / 2
            "
            :y="
              item.y -
              (item.type === 'ball' ? ballHeight * uiStore.playerSize : elementSizeUnits) / 2
            "
          >
            <div
              class="field-element-wrapper"
              @mousedown.stop.prevent="startElementDrag($event, item, item.type)"
            >
              <Player
                v-if="item.type === 'player'"
                :player="item"
                :is-highlighted="item.id === highlightedPlayerId"
                :is-layer-highlighted="isPlayerLayerHovered(item.id)"
                :size="playerSizeInUnits.width"
              />
              <Ball
                v-else
                :ball="item"
                :width="ballSizeInUnits.width"
                :height="ballSizeInUnits.height"
              />
            </div>
          </foreignObject>
        </g>
      </svg>

      <!-- Centered Instagram Stories-style text editor modal -->
      <FloatingTextEditor
        :visible="isTextEditorVisible"
        :mode="editingText.mode"
        :initial-content="editingText.content"
        :drawing-id="editingText.id"
        :initial-font-size="editingText.fontSize"
        :initial-color="editingText.color"
        :initial-has-shadow="editingText.hasShadow"
        :initial-has-border="editingText.hasBorder"
        :initial-text-align="editingText.textAlign"
        @confirm="onTextEditorConfirm"
        @cancel="onTextEditorCancel"
      />
    </div>
    <div v-if="cursorX !== null && cursorY !== null" class="cursor-coordinates">
      X: {{ cursorX }}m | Y: {{ cursorY }}m
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import FieldLines from '@/components/field/FieldLines.vue'
import FieldGrid from '@/components/field/FieldGrid.vue'
import DrawingLayer from '@/components/canvas/DrawingLayer.vue'
import FloatingTextEditor from '@/components/canvas/FloatingTextEditor.vue'
import Player from '@/components/players/Player.vue'
import Ball from '@/components/ball/Ball.vue'
import { usePlayStore } from '@/stores/playStore'
import { useUiStore } from '@/stores/uiStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useDrawingStore } from '@/stores/drawingStore'

const uiStore = useUiStore()
const playStore = usePlayStore()
const historyStore = useHistoryStore()
const drawingStore = useDrawingStore()
const fieldRef = ref(null)

/**
 * Checks whether the given player ID matches the currently hovered
 * layer item in the Layers tab for player type.
 * @param {string} playerId
 * @returns {boolean}
 */
const isPlayerLayerHovered = playerId => {
  const item = uiStore.hoveredLayerItem
  return item && item.type === 'player' && item.id === playerId
}

const svgRef = ref(null)
const wrapperRef = ref(null)
const cursorX = ref(null)
const cursorY = ref(null)
const draggedElement = ref(null)
const dragOffset = ref({ x: 0, y: 0 })
const highlightedPlayerId = ref(null)

/**
 * Reactive state for the centered text editor modal.
 * When visible is true, the modal will be rendered as a teleported overlay.
 * @type {{
 *   id: string|null,
 *   mode: 'create'|'edit',
 *   x: number,
 *   y: number,
 *   content: string,
 *   fontSize: number,
 *   color: string,
 *   hasShadow: boolean,
 *   hasBorder: boolean,
 *   textAlign: 'left'|'center'|'right',
 *   visible: boolean
 * }}
 */
const editingText = reactive({
  id: null,
  mode: 'create',
  x: 0,
  y: 0,
  content: '',
  fontSize: 20,
  color: '#FF0000',
  hasShadow: false,
  hasBorder: false,
  textAlign: 'center',
  visible: false
})

/**
 * Returns true when the floating text editor should be visible.
 * @returns {boolean}
 */
const isTextEditorVisible = computed(() => editingText.visible)

/**
 * Generates a simple unique ID for each drawing.
 * @returns {string}
 */
const generateId = () => `drawing_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

/**
 * @returns {number} The base element size in SVG units (applies to players).
 */
const elementSizeUnits = computed(() => uiStore.playerSize * 10)

/**
 * Base ball width (before playerSize scaling) in SVG units.
 * @type {number}
 */
const ballWidth = 10 / 1.5

/**
 * Base ball height (before playerSize scaling) in SVG units.
 * @type {number}
 */
const ballHeight = 10

/**
 * @returns {{width: number, height: number}} The player size in SVG units.
 */
const playerSizeInUnits = computed(() => {
  const size = elementSizeUnits.value
  return {
    width: size,
    height: size
  }
})

/**
 * @returns {{width: number, height: number}} The ball size in SVG units.
 */
const ballSizeInUnits = computed(() => {
  const height = elementSizeUnits.value
  return {
    width: ballWidth * uiStore.playerSize,
    height
  }
})

/**
 * @returns {Array} The players on the field.
 */
const fieldPlayers = computed(() => playStore.players.filter(player => player.location === 'field'))

/**
 * @returns {object|null} The ball if it is on the field, otherwise null.
 */
const fieldBall = computed(() => (playStore.ball.location === 'field' ? playStore.ball : null))

/**
 * Returns an array of all field elements (players + ball) sorted by rendering order.
 * SVG renders elements in document order (later = on top).
 *
 * Order (bottom to top):
 *   1. Players sorted by lastMovedTimestamp ascending (oldest first, newest last)
 *   2. The carrier player (ball.linkedTo) is bumped to the penultimate position
 *   3. The Ball is always the absolute last element (top of the Z-axis)
 *
 * @returns {Array<{type: 'player' | 'ball'}>}
 */
const sortedElements = computed(() => {
  const players = fieldPlayers.value.map(player => ({ ...player, type: 'player' }))

  // Sort by lastMovedTimestamp ascending (oldest first → bottom, newest last → top)
  players.sort((a, b) => (a.lastMovedTimestamp || 0) - (b.lastMovedTimestamp || 0))

  // Move the linked (carrier) player to the penultimate position (right before the ball)
  const linkedPlayerId = playStore.ball.linkedTo
  if (linkedPlayerId) {
    const linkedIndex = players.findIndex(p => p.id === linkedPlayerId)
    if (linkedIndex !== -1) {
      const [linkedPlayer] = players.splice(linkedIndex, 1)
      players.push(linkedPlayer)
    }
  }

  // Append the ball as the very last element (top of the Z-axis)
  if (fieldBall.value) {
    return [...players, { ...fieldBall.value, type: 'ball' }]
  }

  return players
})

/**
 * Converts mouse event coordinates to SVG coordinates.
 * @param {MouseEvent} event The mouse event.
 * @returns {DOMPoint|null} The SVG point or null if it cannot be calculated.
 */
const getSvgPointFromEvent = event => {
  const svg = svgRef.value
  const ctm = svg?.getScreenCTM?.()
  if (!svg || !ctm) {
    return null
  }

  const point = svg.createSVGPoint()
  point.x = event.clientX
  point.y = event.clientY
  return point.matrixTransform(ctm.inverse())
}

/**
 * Calculates the maximum pan bounds based on the zoom level.
 * @returns {{maxPanX: number, maxPanY: number}} The maximum pan bounds.
 */
const getMaxPanBounds = () => {
  const el = fieldRef.value
  if (!el) {
    return { maxPanX: 0, maxPanY: 0 }
  }

  const { clientWidth, clientHeight } = el
  const maxPanX = Math.max((clientWidth * uiStore.zoomLevel - clientWidth) / 2, 0)
  const maxPanY = Math.max((clientHeight * uiStore.zoomLevel - clientHeight) / 2, 0)
  return { maxPanX, maxPanY }
}

/**
 * Clamps the pan values within the allowed bounds.
 * @param {number} x The x-coordinate of the pan.
 * @param {number} y The y-coordinate of the pan.
 * @returns {{x: number, y: number}} The clamped pan coordinates.
 */
const clampPan = (x, y) => {
  if (uiStore.zoomLevel <= 1) {
    return { x: 0, y: 0 }
  }

  const { maxPanX, maxPanY } = getMaxPanBounds()
  return {
    x: Math.min(Math.max(x, -maxPanX), maxPanX),
    y: Math.min(Math.max(y, -maxPanY), maxPanY)
  }
}

/**
 * Clamps the element position within the SVG viewbox.
 * @param {number} x The x-coordinate of the element.
 * @param {number} y The y-coordinate of the element.
 * @param {string} itemType The type of the item ('player' or 'ball').
 * @returns {{x: number, y: number}} The clamped element position.
 */
const clampElementPosition = (x, y, itemType) => {
  const svg = svgRef.value
  if (!svg) {
    return { x, y }
  }
  const viewBox = svg.viewBox.baseVal

  const itemSize = itemType === 'player' ? playerSizeInUnits.value : ballSizeInUnits.value
  const halfWidth = itemSize.width / 2
  const halfHeight = itemSize.height / 2

  const clampedX = Math.max(
    viewBox.x + halfWidth,
    Math.min(x, viewBox.x + viewBox.width - halfWidth)
  )
  const clampedY = Math.max(
    viewBox.y + halfHeight,
    Math.min(y, viewBox.y + viewBox.height - halfHeight)
  )

  return { x: clampedX, y: clampedY }
}

/**
 * Handles the mouse down event on the SVG.
 * @param {MouseEvent} event The mouse down event.
 */
const handleMouseDown = event => {
  if (uiStore.zoomLevel <= 1) {
    uiStore.isDragging = false
    uiStore.setPan(0, 0)
    return
  }

  uiStore.isDragging = true
}

/**
 * Handles the mouse move event on the field wrapper.
 * @param {MouseEvent} event The mouse move event.
 */
const handleMouseMove = event => {
  const svgP = getSvgPointFromEvent(event)
  if (svgP) {
    if (svgP.x < 120 || svgP.x > 1120 || svgP.y < 20 || svgP.y > 720) {
      cursorX.value = null
      cursorY.value = null
    } else {
      cursorX.value = ((svgP.x - 120) / 10).toFixed(1)
      cursorY.value = ((svgP.y - 20) / 10).toFixed(1)
    }
  } else {
    cursorX.value = null
    cursorY.value = null
  }

  if (draggedElement.value) {
    return
  }

  if (!uiStore.isDragging || uiStore.zoomLevel <= 1) {
    return
  }

  const nextX = uiStore.panX + event.movementX
  const nextY = uiStore.panY + event.movementY
  const clamped = clampPan(nextX, nextY)
  uiStore.setPan(clamped.x, clamped.y)
}

/**
 * Handles the mouse up event.
 */
const handleMouseUp = () => {
  uiStore.isDragging = false
  if (draggedElement.value) {
    playStore.setDragging(draggedElement.value.type, draggedElement.value.id, false)

    // If the ball was being dragged and there's a highlighted player, link the ball
    if (draggedElement.value.type === 'ball' && highlightedPlayerId.value) {
      playStore.linkBallToPlayer(highlightedPlayerId.value)
    }
  }
  highlightedPlayerId.value = null
  draggedElement.value = null
}

/**
 * Handles the mouse leave event.
 */
const handleMouseLeave = () => {
  uiStore.isDragging = false
  cursorX.value = null
  cursorY.value = null
  highlightedPlayerId.value = null
}

/**
 * Handles the wheel event for zooming.
 * @param {WheelEvent} event The wheel event.
 */
const handleWheel = event => {
  if (event.deltaY === 0) {
    return
  }

  const z0 = uiStore.zoomLevel
  const panX0 = uiStore.panX
  const panY0 = uiStore.panY
  const el = fieldRef.value
  if (!el) {
    return
  }

  // Measure before zoom changes so center matches current scale.
  const rect = el.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2

  if (event.deltaY < 0) {
    uiStore.zoomIn()
  } else {
    uiStore.zoomOut()
  }

  const z1 = uiStore.zoomLevel
  if (z1 === z0) {
    return
  }

  const ratio = z1 / z0
  const dx = (event.clientX - cx) * (1 - ratio)
  const dy = (event.clientY - cy) * (1 - ratio)
  const clamped = clampPan(panX0 + dx, panY0 + dy)
  uiStore.setPan(clamped.x, clamped.y)
}

/**
 * Handles the drop event for moving items.
 * @param {DragEvent} event The drop event.
 */
const handleDrop = event => {
  const payload = event.dataTransfer?.getData('text/plain')
  if (!payload) {
    return
  }

  let parsed
  try {
    parsed = JSON.parse(payload)
  } catch {
    return
  }

  const svgP = getSvgPointFromEvent(event)
  if (!svgP || !parsed?.id || !parsed?.type) {
    return
  }

  const clamped = clampElementPosition(svgP.x, svgP.y, parsed.type)
  playStore.moveItemToField(parsed.type, parsed.id, clamped.x, clamped.y)
}

/**
 * Finds the nearest player to a given position.
 * Only returns a player if the position is within the player's circular area.
 * @param {number} x - The x-coordinate to check.
 * @param {number} y - The y-coordinate to check.
 * @returns {object|null} The closest player within range, or null.
 */
const findNearestPlayer = (x, y) => {
  const radius = playerSizeInUnits.value.width / 2
  let closest = null
  let closestDistance = Infinity

  for (const player of fieldPlayers.value) {
    const dx = x - player.x
    const dy = y - player.y
    const distance = Math.sqrt(dx * dx + dy * dy)

    if (distance < radius && distance < closestDistance) {
      closest = player
      closestDistance = distance
    }
  }

  return closest
}

/**
 * Starts dragging an element.
 * @param {MouseEvent} event The mouse down event.
 * @param {object} item The item being dragged.
 * @param {string} type The type of the item ('player' or 'ball').
 */
const startElementDrag = (event, item, type) => {
  const svgP = getSvgPointFromEvent(event)
  if (!svgP) {
    return
  }

  dragOffset.value = {
    x: svgP.x - item.x,
    y: svgP.y - item.y
  }
  draggedElement.value = {
    id: item.id,
    type
  }
  playStore.setDragging(type, item.id, true)
}

/**
 * Handles the global mouse move event for dragging elements.
 * @param {MouseEvent} event The mouse move event.
 */
const handleGlobalMouseMove = event => {
  if (!draggedElement.value) {
    return
  }

  const svgP = getSvgPointFromEvent(event)
  if (!svgP) {
    return
  }

  const newX = svgP.x - dragOffset.value.x
  const newY = svgP.y - dragOffset.value.y

  const clamped = clampElementPosition(newX, newY, draggedElement.value.type)

  playStore.updateItemPosition(
    draggedElement.value.type,
    draggedElement.value.id,
    clamped.x,
    clamped.y
  )

  // If dragging the ball, run proximity detection
  if (draggedElement.value.type === 'ball') {
    const nearest = findNearestPlayer(clamped.x, clamped.y)
    highlightedPlayerId.value = nearest ? nearest.id : null
  }
}

/**
 * Handles the global mouse up event to stop dragging.
 */
const handleGlobalMouseUp = () => {
  if (draggedElement.value) {
    playStore.setDragging(draggedElement.value.type, draggedElement.value.id, false)

    // If the ball was being dragged and there's a highlighted player, link the ball
    if (draggedElement.value.type === 'ball' && highlightedPlayerId.value) {
      playStore.linkBallToPlayer(highlightedPlayerId.value)
    }
  }
  highlightedPlayerId.value = null
  draggedElement.value = null
}

/**
 * Computes the SVG coordinates (x, y) of the center of the currently visible
 * pitch viewport. Uses getScreenCTM().inverse() to correctly handle zoom/pan.
 * The result is clamped to the valid pitch bounds (viewBox 1240x740).
 * @returns {{ x: number, y: number }}
 */
const computeVisiblePitchCenter = () => {
  const wrapper = wrapperRef.value
  const svg = svgRef.value
  if (!wrapper || !svg) return { x: 620, y: 370 }

  const rect = wrapper.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2

  const ctm = svg.getScreenCTM()
  if (!ctm) return { x: 620, y: 370 }

  const pt = new DOMPoint(centerX, centerY)
  const svgPt = pt.matrixTransform(ctm.inverse())

  return {
    x: Math.max(0, Math.min(1240, svgPt.x)),
    y: Math.max(0, Math.min(740, svgPt.y))
  }
}

/**
 * Opens the centered text editor modal.
 * - In create mode (payload is null): initializes with drawingStore defaults
 *   and will place text at visible pitch center on confirm.
 * - In edit mode (payload is a drawing): initializes with existing drawing data
 *   and will update in-place on confirm.
 * @param {{ id: string|null, x: number, y: number, content: string, fontSize: number, color: string, hasShadow: boolean, hasBorder: boolean } | null} payload
 */
const openTextEditor = payload => {
  if (payload === null) {
    // Create mode: use drawingStore defaults
    editingText.id = null
    editingText.mode = 'create'
    editingText.content = ''
    editingText.fontSize = drawingStore.fontSize
    editingText.color = drawingStore.strokeColor
    editingText.hasShadow = drawingStore.hasShadow
    editingText.hasBorder = drawingStore.hasBorder
    editingText.textAlign = drawingStore.textAlign
    editingText.visible = true
  } else if (payload.id) {
    // Edit mode: pre-populate with existing drawing data
    editingText.id = payload.id
    editingText.mode = 'edit'
    editingText.x = payload.x
    editingText.y = payload.y
    editingText.content = payload.content
    editingText.fontSize = payload.fontSize
    editingText.color = payload.color
    editingText.hasShadow = payload.hasShadow
    editingText.hasBorder = payload.hasBorder
    editingText.textAlign = payload.textAlign || 'center'
    editingText.visible = true
  } else {
    // Also create mode (from DrawingLayer single-click)
    editingText.id = null
    editingText.mode = 'create'
    editingText.content = ''
    editingText.fontSize = drawingStore.fontSize
    editingText.color = drawingStore.strokeColor
    editingText.hasShadow = drawingStore.hasShadow
    editingText.hasBorder = drawingStore.hasBorder
    editingText.textAlign = drawingStore.textAlign
    editingText.visible = true
  }
}

/**
 * Handles the 'confirm' event from FloatingTextEditor.
 * In create mode: computes the visible pitch center, saves history,
 * adds a new text drawing at that position, then auto-returns to cursor tool.
 * In edit mode: saves history, updates the existing drawing with new
 * text + styles, then auto-returns to cursor tool.
 * @param {{ content: string, fontSize: number, color: string, hasShadow: boolean, hasBorder: boolean }} result
 */
const onTextEditorConfirm = async result => {
  if (editingText.id) {
    // Editing existing text — update in-place with new content & styles
    await historyStore.saveState()
    await playStore.updateDrawing(editingText.id, {
      content: result.content,
      fontSize: result.fontSize,
      color: result.color,
      hasShadow: result.hasShadow,
      hasBorder: result.hasBorder,
      textAlign: result.textAlign
    })
  } else {
    // Creating new text — place at visible pitch center
    const center = computeVisiblePitchCenter()
    const id = generateId()
    const drawing = {
      id,
      type: 'text',
      x: center.x,
      y: center.y,
      content: result.content,
      fontSize: result.fontSize,
      color: result.color,
      hasShadow: result.hasShadow,
      hasBorder: result.hasBorder,
      textAlign: result.textAlign
    }
    await historyStore.saveState()
    await playStore.addDrawing(drawing)
  }
  editingText.visible = false
  // Auto-return to cursor tool so user can drag/reposition immediately
  drawingStore.setTool('cursor')
}

/**
 * Handles the 'cancel' event from FloatingTextEditor.
 * Closes the modal and auto-returns to cursor tool.
 */
const onTextEditorCancel = () => {
  editingText.visible = false
  // Auto-return to cursor tool
  drawingStore.setTool('cursor')
}

/**
 * SVG data-URI pencil cursor with hotspot at the pencil tip (12, 24)
 * and crosshair fallback for browsers that don't support SVG cursors.
 * @type {string}
 */
const pencilCursor =
  'url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%2724%27%20height%3D%2724%27%20viewBox%3D%270%200%2024%2024%27%3E%3Crect%20x%3D%276%27%20y%3D%272%27%20width%3D%2712%27%20height%3D%2716%27%20rx%3D%271%27%20fill%3D%27%23daa520%27%2F%3E%3Cpolygon%20points%3D%276%2C18%2012%2C24%2018%2C18%27%20fill%3D%27%23555%27%2F%3E%3C%2Fsvg%3E") 12 24, crosshair'

/**
 * SVG data-URI eraser cursor: minus (`-`) sign inside a dark badge with
 * white border. Hotspot at center (12, 12), falls back to not-allowed.
 * @type {string}
 */
const eraserCursor =
  'url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%2724%27%20height%3D%2724%27%20viewBox%3D%270%200%2024%2024%27%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%2712%27%20r%3D%2710%27%20fill%3D%27%231e293b%27%20stroke%3D%27%23ffffff%27%20stroke-width%3D%271.5%27%2F%3E%3Crect%20x%3D%277%27%20y%3D%2710%27%20width%3D%2710%27%20height%3D%274%27%20rx%3D%271%27%20fill%3D%27%23ffffff%27%2F%3E%3C%2Fsvg%3E") 12 12, not-allowed'

/**
 * @returns {string} The cursor style for the field, based on active tool.
 *
 * | Tool        | Cursor (hover / drag)            |
 * |-------------|-----------------------------------|
 * | cursor      | move (4-way cross arrows)         |
 * | move        | move (4-way cross arrows)         |
 * | pencil      | pencil SVG data-URI / crosshair   |
 * | line/curve  | crosshair                         |
 * | rect/circle/triangle | crosshair               |
 * | eraser      | minus SVG data-URI / not-allowed  |
 * | text        | default                           |
 * | others      | default                           |
 */
const fieldCursor = computed(() => {
  const tool = drawingStore.activeTool

  switch (tool) {
    case 'cursor':
    case 'move':
      return 'move'

    case 'pencil':
      return pencilCursor

    case 'line':
    case 'curve':
    case 'rectangle':
    case 'circle':
    case 'triangle':
      return 'crosshair'

    case 'eraser':
      return eraserCursor

    case 'text':
    default:
      return 'default'
  }
})

/**
 * @returns {object} The styles for the field element.
 */
const fieldStyles = computed(() => ({
  transform: `translate(${uiStore.panX}px, ${uiStore.panY}px) scale(${uiStore.zoomLevel})`,
  cursor: fieldCursor.value
}))

watch(
  () => uiStore.zoomLevel,
  () => {
    const clamped = clampPan(uiStore.panX, uiStore.panY)
    uiStore.setPan(clamped.x, clamped.y)

    if (uiStore.zoomLevel <= 1) {
      uiStore.isDragging = false
    }
  }
)

// Watch the active tool: when 'text' is selected, immediately open the
// centered text editor modal in create mode with drawingStore defaults.
watch(
  () => drawingStore.activeTool,
  newTool => {
    if (newTool === 'text' && !editingText.visible) {
      openTextEditor(null)
    }
  }
)

onMounted(() => {
  window.addEventListener('mousemove', handleGlobalMouseMove)
  window.addEventListener('mouseup', handleGlobalMouseUp)
})

onBeforeUnmount(() => {
  window.removeEventListener('mousemove', handleGlobalMouseMove)
  window.removeEventListener('mouseup', handleGlobalMouseUp)
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables.scss' as *;

.rugby-field {
  position: relative;
  width: 100%;
  max-height: 100%;
  aspect-ratio: 124 / 74;
  background-color: $field-green;
  transform-origin: center center;
  transition: transform 0.2s ease-in-out;
  user-select: none;
}

.field-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.rugby-field-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  max-height: 100%;
}

.is-dragging {
  transition: none !important;
}

.cursor-coordinates {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  background-color: rgba(15, 23, 42, 0.78);
  color: #ffffff;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.01em;
  pointer-events: none;
}

.field-element-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  overflow: visible;
}

foreignObject {
  overflow: visible !important;
}
</style>
