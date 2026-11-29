<template>
  <g
    ref="svgGroupRef"
    class="drawing-layer"
    :style="svgPointerStyles"
    @mousedown="onMouseDown"
    @mousemove="onMouseMove"
    @mouseup="onMouseUp"
    @mouseleave="onLayerMouseLeave"
  >
    <!--
      Invisible hit-area rect that covers the entire SVG viewBox (1240x740).
      Without it, an empty <g> cannot receive mousedown events because it has no
      intrinsic clickable area. This rect makes the entire field clickable for drawing.
      Disabled in cursor/text mode so clicks pass through to RugbyField's pan handler.
    -->
    <rect
      x="0"
      y="0"
      width="1240"
      height="740"
      fill="transparent"
      :pointer-events="hitRectPointerEvents"
    />

    <!-- Text shadow filter definition -->
    <defs>
      <filter id="text-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="2" dy="2" stdDeviation="2" flood-color="rgba(0,0,0,0.5)" />
      </filter>
      <!-- Layer highlight glow for layers tab hover sync -->
      <filter id="layer-highlight" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="rgba(59, 130, 246, 0.85)" />
      </filter>
      <marker
        v-for="d in arrowheadDrawings"
        :key="`arrow-${d.id}`"
        :id="`arrow-${d.id}`"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto"
      >
        <path d="M 0 0 L 10 5 L 0 10 z" :fill="d.color" />
      </marker>
    </defs>

    <!-- Render all persisted drawings -->
    <template v-for="d in playStore.drawings" :key="d.id">
      <!-- Pencil strokes -->
      <polyline
        v-if="d.type === 'pencil'"
        :points="d.points.map(p => `${p.x},${p.y}`).join(' ')"
        :stroke="d.color"
        :stroke-width="d.width"
        :opacity="d.opacity"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
        :stroke-dasharray="getDashArray(d.strokeStyle)"
        :marker-end="d.withArrowhead ? `url(#arrow-${d.id})` : undefined"
        :class="shapeHoverClass"
        :style="shapeHoverStyles"
        :filter="layerHighlightFilter(d)"
        :pointer-events="shapePointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
      />
      <!-- Straight lines -->
      <line
        v-if="d.type === 'line'"
        :x1="d.startX"
        :y1="d.startY"
        :x2="d.endX"
        :y2="d.endY"
        :stroke="d.color"
        :stroke-width="d.width"
        :opacity="d.opacity"
        stroke-linecap="round"
        :stroke-dasharray="getDashArray(d.strokeStyle)"
        :marker-end="d.withArrowhead ? `url(#arrow-${d.id})` : undefined"
        :class="shapeHoverClass"
        :style="shapeHoverStyles"
        :filter="layerHighlightFilter(d)"
        :pointer-events="shapePointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
      />
      <!-- Rectangle -->
      <rect
        v-if="d.type === 'rectangle'"
        :x="Math.min(d.startX, d.endX)"
        :y="Math.min(d.startY, d.endY)"
        :width="Math.abs(d.startX - d.endX)"
        :height="Math.abs(d.startY - d.endY)"
        :stroke="d.color"
        :stroke-width="d.width"
        :opacity="d.opacity"
        fill="transparent"
        stroke-linecap="round"
        stroke-linejoin="round"
        :stroke-dasharray="getDashArray(d.strokeStyle)"
        :class="shapeHoverClass"
        :style="shapeHoverStyles"
        :filter="layerHighlightFilter(d)"
        :pointer-events="shapePointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
      />
      <!-- Circle -->
      <ellipse
        v-if="d.type === 'circle'"
        :cx="(d.startX + d.endX) / 2"
        :cy="(d.startY + d.endY) / 2"
        :rx="Math.abs(d.startX - d.endX) / 2"
        :ry="Math.abs(d.startY - d.endY) / 2"
        :stroke="d.color"
        :stroke-width="d.width"
        :opacity="d.opacity"
        fill="transparent"
        stroke-linecap="round"
        stroke-linejoin="round"
        :stroke-dasharray="getDashArray(d.strokeStyle)"
        :class="shapeHoverClass"
        :style="shapeHoverStyles"
        :filter="layerHighlightFilter(d)"
        :pointer-events="shapePointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
      />
      <!-- Triangle (isosceles pointing up) -->
      <polygon
        v-if="d.type === 'triangle'"
        :points="trianglePoints(d)"
        :stroke="d.color"
        :stroke-width="d.width"
        :opacity="d.opacity"
        fill="transparent"
        stroke-linecap="round"
        stroke-linejoin="round"
        :stroke-dasharray="getDashArray(d.strokeStyle)"
        :class="shapeHoverClass"
        :style="shapeHoverStyles"
        :filter="layerHighlightFilter(d)"
        :pointer-events="shapePointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
      />
      <!-- Curve (Quadratic Bezier) -->
      <path
        v-if="d.type === 'curve'"
        :d="`M ${d.startX} ${d.startY} Q ${d.controlX} ${d.controlY} ${d.endX} ${d.endY}`"
        :stroke="d.color"
        :stroke-width="d.width"
        :opacity="d.opacity"
        fill="transparent"
        stroke-linecap="round"
        stroke-linejoin="round"
        :stroke-dasharray="getDashArray(d.strokeStyle)"
        :marker-end="d.withArrowhead ? `url(#arrow-${d.id})` : undefined"
        :class="shapeHoverClass"
        :style="shapeHoverStyles"
        :filter="layerHighlightFilter(d)"
        :pointer-events="shapePointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
      />
      <!-- Text annotation (multi-line support via <tspan>) -->
      <text
        v-if="d.type === 'text'"
        :font-size="d.fontSize"
        :fill="d.color"
        :text-anchor="svgTextAnchor(d.textAlign)"
        font-family="sans-serif"
        :class="shapeHoverClass"
        :style="[textHoverStyles, getTextStyles(d)]"
        :paint-order="d.hasBorder ? 'stroke fill' : undefined"
        :stroke="d.hasBorder ? (d.color === '#ffffff' ? '#000000' : '#ffffff') : undefined"
        :stroke-width="d.hasBorder ? 2 : undefined"
        :filter="textFilter(d)"
        :pointer-events="textPointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
        @dblclick.stop="onTextDoubleClick(d)"
      >
        <template v-for="(line, idx) in d.content.split('\n')" :key="idx">
          <tspan v-if="idx === 0" :x="d.x" :y="d.y">{{ line || '\u00A0' }}</tspan>
          <tspan v-else :x="d.x" dy="1.2em">{{ line || '\u00A0' }}</tspan>
        </template>
      </text>
      <!-- Marker annotations (cone, shield, pole, cross) -->
      <g
        v-if="d.type === 'marker'"
        :transform="`translate(${d.x}, ${d.y}) scale(${markerScale(d)})`"
        :class="shapeHoverClass"
        :style="shapeHoverStyles"
        :filter="layerHighlightFilter(d)"
        :pointer-events="markerPointerEvents"
        @mousedown.stop.prevent="onShapeMouseDown($event, d)"
        @click.stop="onShapeClick(d.id)"
      >
        <!-- Cone -->
        <g v-if="d.markerType === 'cone'">
          <!-- Base shadow -->
          <ellipse cx="0" cy="9" rx="13" ry="2" fill="rgba(0,0,0,0.15)" />
          <!-- Cone body -->
          <path d="M-10,8 L-5,-8 Q0,-12 5,-8 L10,8 Q0,11 -10,8Z" :fill="d.color" stroke="rgba(0,0,0,0.3)" stroke-width="0.8" />
          <!-- White contrast collar stripe -->
          <path d="M-9,3 Q0,5 9,3 L8,1 Q0,3 -8,1Z" fill="#ffffff" opacity="0.9" />
        </g>
        <!-- Shield -->
        <g v-if="d.markerType === 'shield'">
          <!-- Shield body -->
          <path d="M-10,10 L-8,-8 Q0,-14 8,-8 L10,10 Q0,14 -10,10Z" :fill="d.color" stroke="rgba(0,0,0,0.3)" stroke-width="0.8" />
          <!-- Horizontal grip stripe -->
          <rect x="-6" y="-3" width="12" height="2" rx="1" fill="#ffffff" opacity="0.5" />
          <rect x="-7" y="2" width="14" height="1.5" rx="0.75" fill="#ffffff" opacity="0.3" />
        </g>
        <!-- Pole -->
        <g v-if="d.markerType === 'pole'">
          <!-- Tall vertical pole -->
          <line x1="0" y1="-22" x2="0" y2="12" stroke="rgba(0,0,0,0.2)" stroke-width="1.5" />
          <line x1="0" y1="-22" x2="0" y2="12" :stroke="d.color" stroke-width="2.5" stroke-linecap="round" />
          <!-- Triangular pennant flag at top -->
          <path d="M0,-22 L10,-16 L0,-10Z" :fill="d.color" stroke="rgba(0,0,0,0.25)" stroke-width="0.6" />
          <!-- Small base circle -->
          <circle cx="0" cy="12" r="2.5" fill="rgba(0,0,0,0.2)" />
        </g>
        <!-- Cross (X) -->
        <g v-if="d.markerType === 'cross'">
          <!-- Subtle outline shadow -->
          <line x1="-9" y1="-9" x2="9" y2="9" stroke="rgba(0,0,0,0.2)" stroke-width="3.5" stroke-linecap="round" />
          <line x1="9" y1="-9" x2="-9" y2="9" stroke="rgba(0,0,0,0.2)" stroke-width="3.5" stroke-linecap="round" />
          <!-- Main X -->
          <line x1="-9" y1="-9" x2="9" y2="9" :stroke="d.color" stroke-width="2.5" stroke-linecap="round" />
          <line x1="9" y1="-9" x2="-9" y2="9" :stroke="d.color" stroke-width="2.5" stroke-linecap="round" />
        </g>
      </g>
    </template>

    <!-- Live preview of the stroke currently being drawn -->
    <!-- Pencil preview -->
    <polyline
      v-if="currentDrawing && currentDrawing.type === 'pencil'"
      :points="currentDrawing.points.map(p => `${p.x},${p.y}`).join(' ')"
      :stroke="currentDrawing.color"
      :stroke-width="currentDrawing.width"
      :opacity="currentDrawing.opacity"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
      :stroke-dasharray="getDashArray(currentDrawing.strokeStyle)"
    />
    <!-- Line preview -->
    <line
      v-if="currentDrawing && currentDrawing.type === 'line'"
      :x1="currentDrawing.startX"
      :y1="currentDrawing.startY"
      :x2="currentDrawing.endX"
      :y2="currentDrawing.endY"
      :stroke="currentDrawing.color"
      :stroke-width="currentDrawing.width"
      :opacity="currentDrawing.opacity"
      stroke-linecap="round"
      :stroke-dasharray="getDashArray(currentDrawing.strokeStyle)"
    />
    <!-- Rectangle preview -->
    <rect
      v-if="currentDrawing && currentDrawing.type === 'rectangle'"
      :x="Math.min(currentDrawing.startX, currentDrawing.endX)"
      :y="Math.min(currentDrawing.startY, currentDrawing.endY)"
      :width="Math.abs(currentDrawing.startX - currentDrawing.endX)"
      :height="Math.abs(currentDrawing.startY - currentDrawing.endY)"
      :stroke="currentDrawing.color"
      :stroke-width="currentDrawing.width"
      :opacity="currentDrawing.opacity"
      fill="transparent"
      stroke-linecap="round"
      stroke-linejoin="round"
      :stroke-dasharray="getDashArray(currentDrawing.strokeStyle)"
    />
    <!-- Circle preview -->
    <ellipse
      v-if="currentDrawing && currentDrawing.type === 'circle'"
      :cx="(currentDrawing.startX + currentDrawing.endX) / 2"
      :cy="(currentDrawing.startY + currentDrawing.endY) / 2"
      :rx="Math.abs(currentDrawing.startX - currentDrawing.endX) / 2"
      :ry="Math.abs(currentDrawing.startY - currentDrawing.endY) / 2"
      :stroke="currentDrawing.color"
      :stroke-width="currentDrawing.width"
      :opacity="currentDrawing.opacity"
      fill="transparent"
      stroke-linecap="round"
      stroke-linejoin="round"
      :stroke-dasharray="getDashArray(currentDrawing.strokeStyle)"
    />
    <!-- Triangle preview -->
    <polygon
      v-if="currentDrawing && currentDrawing.type === 'triangle'"
      :points="trianglePoints(currentDrawing)"
      :stroke="currentDrawing.color"
      :stroke-width="currentDrawing.width"
      :opacity="currentDrawing.opacity"
      fill="transparent"
      stroke-linecap="round"
      stroke-linejoin="round"
      :stroke-dasharray="getDashArray(currentDrawing.strokeStyle)"
    />

    <!-- Curve 3-click previews -->
    <!-- Step 1→2: straight line from start to current mouse position -->
    <line
      v-if="curveStep === 1 && curveMousePos"
      :x1="curveStartX"
      :y1="curveStartY"
      :x2="curveMousePos.x"
      :y2="curveMousePos.y"
      :stroke="drawingStore.strokeColor"
      :stroke-width="drawingStore.strokeWidth"
      :opacity="drawingStore.strokeOpacity"
      stroke-linecap="round"
      :stroke-dasharray="getDashArray(drawingStore.strokeStyle)"
    />
    <!-- Step 2→3: quadratic bezier preview -->
    <path
      v-if="curveStep === 2 && curveMousePos"
      :d="`M ${curveStartX} ${curveStartY} Q ${curveMousePos.x} ${curveMousePos.y} ${curveEndX} ${curveEndY}`"
      :stroke="drawingStore.strokeColor"
      :stroke-width="drawingStore.strokeWidth"
      :opacity="drawingStore.strokeOpacity"
      fill="transparent"
      stroke-linecap="round"
      stroke-linejoin="round"
      :stroke-dasharray="getDashArray(drawingStore.strokeStyle)"
    />
  </g>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { usePlayStore } from '@/stores/playStore'
import { useDrawingStore } from '@/stores/drawingStore'
import { useHistoryStore } from '@/stores/historyStore'
import { useUiStore } from '@/stores/uiStore'

const playStore = usePlayStore()
const drawingStore = useDrawingStore()
const historyStore = useHistoryStore()
const uiStore = useUiStore()

const svgGroupRef = ref(null)
const isDrawing = ref(false)
const currentDrawing = ref(null)

// --- Move Annotations (drag-to-reposition) state ---
const moveDragging = ref(false)
const moveDrawingId = ref(null)
const moveLastPoint = ref({ x: 0, y: 0 })
const moveHistorySaved = ref(false)

const emit = defineEmits(['start-text-edit'])

// --- Curve 3-click state machine ---
const curveStep = ref(0) // 0=idle, 1=start-set, 2=end-set
const curveStartX = ref(0)
const curveStartY = ref(0)
const curveEndX = ref(0)
const curveEndY = ref(0)
const curveMousePos = ref(null) // temporary mouse position for preview

/**
 * Resets the curve state machine back to idle.
 */
const resetCurveState = () => {
  curveStep.value = 0
  curveStartX.value = 0
  curveStartY.value = 0
  curveEndX.value = 0
  curveEndY.value = 0
  curveMousePos.value = null
}

// Reset curve state when tool changes away from 'curve'
watch(
  () => drawingStore.activeTool,
  newTool => {
    if (newTool !== 'curve') {
      resetCurveState()
    }
    if (newTool !== 'move') {
      endMoveDrag()
    }
  }
)

// --- Helpers ---

/**
 * Returns the appropriate SVG stroke-dasharray value for the given line style.
 * @param {'solid'|'dashed'|'dotted'} strokeStyle
 * @returns {string}
 */
const getDashArray = strokeStyle => {
  if (strokeStyle === 'dashed') return '12,12'
  if (strokeStyle === 'dotted') return '2,10'
  return '0' // solid
}

/**
 * Returns the layer-highlight filter URL if the given drawing
 * matches the currently hovered layer item in the Layers tab.
 * @param {{ id: string }} d - A drawing object
 * @returns {string|undefined}
 */
const layerHighlightFilter = d => {
  const item = uiStore.hoveredLayerItem
  if (item && item.type === 'drawing' && item.id === d.id) {
    return 'url(#layer-highlight)'
  }
  return undefined
}

/**
 * Returns the appropriate filter for text elements, combining shadow
 * and/or layer highlight as needed.
 * @param {{ id: string, hasShadow: boolean }} d - A text drawing object
 * @returns {string|undefined}
 */
const textFilter = d => {
  const highlightFilter = layerHighlightFilter(d)
  if (highlightFilter) return highlightFilter
  if (d.hasShadow) return 'url(#text-shadow)'
  return undefined
}

/**
 * Returns the scale factor for a marker based on its size preset.
 * S = 0.75, M = 1.0, L = 1.35
 * @param {{ size: 'S'|'M'|'L' }} d - A marker drawing object
 * @returns {number}
 */
const markerScale = d => {
  if (d.size === 'S') return 0.75
  if (d.size === 'L') return 1.35
  return 1.0
}

/**
 * Generates a simple unique ID for each drawing.
 * Uses Date.now() combined with a random suffix for basic uniqueness.
 * @returns {string}
 */
const generateId = () => `drawing_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

/**
 * Returns inline styles for text drawings: normal cursor or eraser/move cursor,
 * and any text-specific styling.
 * @param {{ type: string }} d - A drawing object
 * @returns {object}
 */
const getTextStyles = d => {
  if (d.type !== 'text') return {}
  return {}
}

/**
 * Converts the internal textAlign value to the SVG text-anchor attribute.
 * @param {'left'|'center'|'right'|undefined} align
 * @returns {'start'|'middle'|'end'}
 */
const svgTextAnchor = align => {
  if (align === 'left') return 'start'
  if (align === 'right') return 'end'
  return 'middle' // default: center
}

/**
 * Converts a mouse event's clientX/clientY into SVG viewBox coordinates
 * by using the SVG's ScreenCTM matrix. This correctly handles zoom/pan
 * since the <g> lives inside the pannable/zoomable SVG.
 * @param {MouseEvent} event
 * @returns {{ x: number, y: number } | null}
 */
const getSvgPoint = event => {
  // Find the root <svg> element from the event target
  const svg = event.target instanceof SVGSVGElement ? event.target : event.target?.closest?.('svg')
  if (!svg) return { x: 0, y: 0 }

  // Use DOMPoint for broader browser compatibility
  const ctm = svg.getScreenCTM()
  if (!ctm) return { x: 0, y: 0 }

  const pt = new DOMPoint(event.clientX, event.clientY)
  const svgPoint = pt.matrixTransform(ctm.inverse())
  return { x: svgPoint.x, y: svgPoint.y }
}

/**
 * Computes triangle points string from a drawing object.
 * Renders an isosceles triangle pointing upward within the bounding box.
 * @param {{ startX: number, startY: number, endX: number, endY: number }} d
 * @returns {string}
 */
const trianglePoints = d => {
  const minX = Math.min(d.startX, d.endX)
  const maxX = Math.max(d.startX, d.endX)
  const minY = Math.min(d.startY, d.endY)
  const maxY = Math.max(d.startY, d.endY)
  const midX = (minX + maxX) / 2
  return `${midX},${minY} ${minX},${maxY} ${maxX},${maxY}`
}

/**
 * Converts a mouse event into SVG viewBox coordinates using the ROOT <svg>
 * element (via `ownerSVGElement`), so it stays correct even when the pointer
 * is over a sibling element (player/ball) or outside the DrawingLayer <g>.
 * @param {MouseEvent} event
 * @returns {{ x: number, y: number } | null}
 */
const getSvgPointFromRoot = event => {
  const svg =
    svgGroupRef.value?.ownerSVGElement ??
    (event.target?.closest ? event.target.closest('svg') : null)
  if (!svg) return null

  const ctm = svg.getScreenCTM()
  if (!ctm) return null

  const pt = new DOMPoint(event.clientX, event.clientY)
  const svgPoint = pt.matrixTransform(ctm.inverse())
  return { x: svgPoint.x, y: svgPoint.y }
}

// --- Dynamic pointer-events ---

/**
 * When the active tool is 'cursor', disable pointer events on the layer
 * so that players/ball can be dragged through the foreignObject elements
 * that are rendered on top.
 */
const svgPointerStyles = computed(() => {
  if (drawingStore.activeTool === 'cursor') {
    return { pointerEvents: 'none' }
  }
  return { pointerEvents: 'auto' }
})

// --- Arrowhead marker drawings ---

/**
 * Returns only the drawings that have withArrowhead enabled.
 * These will have <marker> definitions rendered in the <defs>.
 * @returns {Array}
 */
const arrowheadDrawings = computed(() => {
  return playStore.drawings.filter(d => d.withArrowhead)
})

// --- Eraser / Move shape interaction ---

const isEraser = computed(() => drawingStore.activeTool === 'eraser')
const isMoveTool = computed(() => drawingStore.activeTool === 'move')

/**
 * CSS class applied to each rendered shape when eraser or move is active,
 * enabling hover effects.
 */
const shapeHoverClass = computed(() => {
  if (isEraser.value) return 'eraser-target'
  if (isMoveTool.value) return 'move-target'
  return ''
})

/**
 * Inline styles applied to each rendered shape when eraser or move is active.
 */
const shapeHoverStyles = computed(() => {
  if (isEraser.value) return { cursor: 'crosshair' }
  if (isMoveTool.value) {
    if (moveDragging.value) return { cursor: 'grabbing' }
    return { cursor: 'grab' }
  }
  return {}
})

/**
 * Hit-area rect pointer-events: 'none' in cursor and text mode so clicks
 * pass through to RugbyField.vue for panning/player drag. 'all' otherwise
 * so drawing tools can capture mousedown on empty grass.
 */
const hitRectPointerEvents = computed(() => {
  const tool = drawingStore.activeTool
  if (tool === 'cursor' || tool === 'text') return 'none'
  return 'all'
})

/**
 * Pointer events on shapes: when eraser or move is active, make the stroke
 * itself clickable even if the stroke is transparent or very thin.
 */
const shapePointerEvents = computed(() => {
  return isEraser.value || isMoveTool.value ? 'visibleStroke' : 'none'
})

/**
 * Pointer events on marker groups: use 'all' for eraser/move so the group's
 * hit area covers its children; 'none' for other tools.
 */
const markerPointerEvents = computed(() => {
  return isEraser.value || isMoveTool.value ? 'all' : 'none'
})

/**
 * Inline styles applied to text elements when eraser, move, or cursor is active.
 */
const textHoverStyles = computed(() => {
  if (isEraser.value) return { cursor: 'crosshair' }
  if (isMoveTool.value) {
    if (moveDragging.value) return { cursor: 'grabbing' }
    return { cursor: 'grab' }
  }
  if (drawingStore.activeTool === 'cursor') return { cursor: 'pointer' }
  return {}
})

/**
 * Pointer events on text elements: always all when cursor, text, move, or eraser
 * is active so double-click editing and hover effects work. 'none' during
 * drawing operations (pencil, line, shapes) so clicks pass through.
 */
const textPointerEvents = computed(() => {
  const tool = drawingStore.activeTool
  if (tool === 'cursor' || tool === 'text' || isEraser.value || isMoveTool.value) {
    return 'all'
  }
  return 'none'
})

// --- Shape click handler (Eraser) ---

/**
 * Handles clicking on an existing shape.
 * If the eraser tool is active, saves history state, then removes the drawing.
 * @param {string} id - The drawing ID to remove.
 */
const onShapeClick = async id => {
  if (drawingStore.activeTool !== 'eraser') return

  await historyStore.saveState()
  playStore.removeDrawing(id)
}

// --- Move Annotations: drag-to-reposition handlers ---

/**
 * Returns the type-specific coordinate updates needed to translate a drawing
 * by an SVG-space delta (dx, dy), following the schema stored in playStore.drawings.
 * @param {object} drawing - The drawing object to translate.
 * @param {number} dx - Horizontal delta in SVG units.
 * @param {number} dy - Vertical delta in SVG units.
 * @returns {object} Partial drawing updates with the translated coordinates.
 */
const translateDrawing = (drawing, dx, dy) => {
  if (drawing.type === 'pencil') {
    return {
      points: drawing.points.map(p => ({ x: p.x + dx, y: p.y + dy }))
    }
  }

  if (drawing.type === 'curve') {
    return {
      startX: drawing.startX + dx,
      startY: drawing.startY + dy,
      endX: drawing.endX + dx,
      endY: drawing.endY + dy,
      controlX: drawing.controlX + dx,
      controlY: drawing.controlY + dy
    }
  }

  if (drawing.type === 'text') {
    return {
      x: drawing.x + dx,
      y: drawing.y + dy
    }
  }

  if (drawing.type === 'marker') {
    return {
      x: drawing.x + dx,
      y: drawing.y + dy
    }
  }

  // line, rectangle, circle, triangle share the start/end bounding-box schema
  return {
    startX: drawing.startX + dx,
    startY: drawing.startY + dy,
    endX: drawing.endX + dx,
    endY: drawing.endY + dy
  }
}

/**
 * Resets the move-drag state machine.
 */
const endMoveDrag = () => {
  moveDragging.value = false
  moveDrawingId.value = null
  moveHistorySaved.value = false
}

/**
 * Handles mousedown on an existing annotation while the Move Annotations tool
 * is active. Captures the starting SVG point and stops propagation so the
 * RugbyField pan/player-drag handlers never engage during the annotation drag.
 * @param {MouseEvent} event - The mousedown event.
 * @param {object} d - The drawing object that was pressed.
 */
const onShapeMouseDown = (event, d) => {
  if (drawingStore.activeTool !== 'move') return
  if (event.button !== 0) return

  event.stopPropagation()
  event.preventDefault()

  const pt = getSvgPoint(event)
  moveDragging.value = true
  moveDrawingId.value = d.id
  moveLastPoint.value = { x: pt.x, y: pt.y }
  moveHistorySaved.value = false
}

// --- Mouse drawing handlers ---

/**
 * The set of tools that trigger drawing actions in onMouseDown.
 * Pencil and line are drag-to-draw; rectangle, circle, triangle are drag-shape;
 * curve uses a 3-click state machine.
 */
const drawingTools = ['pencil', 'line', 'rectangle', 'circle', 'triangle', 'curve']

/**
 * Handles double-click on a text annotation, emitting start-text-edit
 * so the parent can open the floating editor with the existing text.
 * @param {{ id: string, x: number, y: number, content: string, fontSize: number, color: string, hasShadow: boolean, hasBorder: boolean }} d - The text drawing object.
 */
const onTextDoubleClick = d => {
  // Allow editing when cursor, move, or text tool is active
  if (
    drawingStore.activeTool !== 'cursor' &&
    drawingStore.activeTool !== 'move' &&
    drawingStore.activeTool !== 'text'
  )
    return
  emit('start-text-edit', {
    id: d.id,
    x: d.x,
    y: d.y,
    content: d.content || '',
    fontSize: d.fontSize || drawingStore.fontSize,
    color: d.color || drawingStore.strokeColor,
    hasShadow: d.hasShadow ?? drawingStore.hasShadow,
    hasBorder: d.hasBorder ?? drawingStore.hasBorder,
    textAlign: d.textAlign || 'center'
  })
}

/**
 * Handles mousedown on the SVG layer.
 * For pencil/line/shape tools: saves history state, creates a new drawing object.
 * For curve: manages the 3-click state machine.
 * For text: single-click emits an event so the parent can open the floating editor.
 */
const onMouseDown = async event => {
  const tool = drawingStore.activeTool
  // Only respond to left mouse button
  if (event.button !== 0) return

  // --- Text tool: single-click to open the floating editor ---
  if (tool === 'text') {
    event.stopPropagation()
    const pt = getSvgPoint(event)
    emit('start-text-edit', {
      id: null,
      x: pt.x,
      y: pt.y,
      content: '',
      fontSize: drawingStore.fontSize,
      color: drawingStore.strokeColor,
      hasShadow: drawingStore.hasShadow,
      hasBorder: drawingStore.hasBorder
    })
    return
  }

  // --- Marker tool: single-click placement ---
  if (tool === 'marker') {
    event.stopPropagation()
    const pt = getSvgPoint(event)
    const id = generateId()
    // Save undo state BEFORE any mutation
    await historyStore.saveState()
    playStore.addDrawing({
      id,
      type: 'marker',
      markerType: drawingStore.markerType,
      size: drawingStore.markerSize,
      x: pt.x,
      y: pt.y,
      color: drawingStore.strokeColor,
      opacity: 1.0
    })
    return
  }

  if (!drawingTools.includes(tool)) return

  // Stop propagation so the SVG's pan handler (handleMouseDown in RugbyField.vue)
  // does not start dragging the view while drawing
  event.stopPropagation()

  const pt = getSvgPoint(event)

  // --- Curve 3-click state machine ---
  if (tool === 'curve') {
    if (curveStep.value === 0) {
      // First click: record start point
      curveStartX.value = pt.x
      curveStartY.value = pt.y
      curveStep.value = 1
      curveMousePos.value = { x: pt.x, y: pt.y }
      return
    }
    if (curveStep.value === 1) {
      // Second click: record end point
      curveEndX.value = pt.x
      curveEndY.value = pt.y
      curveStep.value = 2
      curveMousePos.value = { x: pt.x, y: pt.y }
      return
    }
    if (curveStep.value === 2) {
      // Third click: save control point, persist drawing, reset
      const id = generateId()
      const drawing = {
        id,
        type: 'curve',
        color: drawingStore.strokeColor,
        width: drawingStore.strokeWidth,
        opacity: drawingStore.strokeOpacity,
        strokeStyle: drawingStore.strokeStyle,
        withArrowhead: drawingStore.withArrowhead,
        startX: curveStartX.value,
        startY: curveStartY.value,
        endX: curveEndX.value,
        endY: curveEndY.value,
        controlX: pt.x,
        controlY: pt.y
      }
      await historyStore.saveState()
      playStore.addDrawing(drawing)
      resetCurveState()
      return
    }
  }

  // --- Save undo state BEFORE any mutation (Memento pattern) ---
  await historyStore.saveState()

  isDrawing.value = true

  if (tool === 'pencil') {
    const id = generateId()
    currentDrawing.value = {
      id,
      type: 'pencil',
      color: drawingStore.strokeColor,
      width: drawingStore.strokeWidth,
      opacity: drawingStore.strokeOpacity,
      strokeStyle: drawingStore.strokeStyle,
      withArrowhead: drawingStore.withArrowhead,
      points: [{ x: pt.x, y: pt.y }]
    }
    playStore.addDrawing(currentDrawing.value)
  } else if (tool === 'line') {
    const id = generateId()
    currentDrawing.value = {
      id,
      type: 'line',
      color: drawingStore.strokeColor,
      width: drawingStore.strokeWidth,
      opacity: drawingStore.strokeOpacity,
      strokeStyle: drawingStore.strokeStyle,
      withArrowhead: drawingStore.withArrowhead,
      startX: pt.x,
      startY: pt.y,
      endX: pt.x,
      endY: pt.y
    }
    playStore.addDrawing(currentDrawing.value)
  } else if (tool === 'rectangle' || tool === 'circle' || tool === 'triangle') {
    const id = generateId()
    currentDrawing.value = {
      id,
      type: tool,
      color: drawingStore.strokeColor,
      width: drawingStore.strokeWidth,
      opacity: drawingStore.strokeOpacity,
      strokeStyle: drawingStore.strokeStyle,
      startX: pt.x,
      startY: pt.y,
      endX: pt.x,
      endY: pt.y
    }
    playStore.addDrawing(currentDrawing.value)
  }
}

/**
 * Handles mousemove on the SVG layer while drawing.
 * Updates the current drawing's points (pencil) or endpoint (line/shapes).
 * Also updates curve preview position.
 * NOTE: annotation repositioning is handled at window level by
 * handleWindowMouseMove() so the drag keeps tracking over players/ball.
 */
const onMouseMove = event => {
  const tool = drawingStore.activeTool
  const pt = getSvgPoint(event)

  // Update curve preview mouse position
  if (tool === 'curve' && (curveStep.value === 1 || curveStep.value === 2)) {
    curveMousePos.value = { x: pt.x, y: pt.y }
  }

  if (!isDrawing.value || !currentDrawing.value) return

  const drawingType = currentDrawing.value.type

  if (drawingType === 'pencil') {
    const points = currentDrawing.value.points
    points.push({ x: pt.x, y: pt.y })
    // Update the store so snapshots always reflect the latest state
    playStore.updateDrawing(currentDrawing.value.id, { points: [...points] })
  } else if (
    drawingType === 'line' ||
    drawingType === 'rectangle' ||
    drawingType === 'circle' ||
    drawingType === 'triangle'
  ) {
    currentDrawing.value.endX = pt.x
    currentDrawing.value.endY = pt.y
    playStore.updateDrawing(currentDrawing.value.id, {
      endX: pt.x,
      endY: pt.y
    })
  }
}

/**
 * Window-level mousemove listener for the Move Annotations tool.
 *
 * Living on `window` (instead of the DrawingLayer `<g>`) keeps the drag alive
 * when the pointer crosses a player/ball `foreignObject` (sibling painted on
 * top) or briefly leaves the SVG. Coordinates are derived from the root SVG's
 * screen CTM, so zoom/pan stays accurate at any level.
 * @param {MouseEvent} event
 */
const handleWindowMouseMove = async event => {
  if (!moveDragging.value || !moveDrawingId.value) return

  const drawing = playStore.drawings.find(d => d.id === moveDrawingId.value)
  if (!drawing) {
    endMoveDrag()
    return
  }

  const pt = getSvgPointFromRoot(event)
  if (!pt) return

  const dx = pt.x - moveLastPoint.value.x
  const dy = pt.y - moveLastPoint.value.y
  if (dx === 0 && dy === 0) return
  moveLastPoint.value = { x: pt.x, y: pt.y }

  // Record exactly one Undo/Redo snapshot for the whole drag (before the first mutation)
  if (!moveHistorySaved.value) {
    moveHistorySaved.value = true
    await historyStore.saveState()
  }

  playStore.updateDrawing(moveDrawingId.value, translateDrawing(drawing, dx, dy))
}

/**
 * Handles mouseleave on the DrawingLayer <g>.
 * Drawing strokes are finalized on leave (existing behavior), but an active
 * Move Annotations drag is kept alive so it can continue over other elements.
 */
const onLayerMouseLeave = () => {
  if (moveDragging.value) return
  onMouseUp()
}

/**
 * Handles mouseup and mouseleave — finalizes the current drawing or the
 * annotation reposition drag. The moved drawing's final position has already
 * been persisted (and auto-saved into the active keyframe) by updateDrawing().
 */
const onMouseUp = () => {
  if (moveDragging.value) {
    endMoveDrag()
    return
  }

  if (!isDrawing.value) return
  isDrawing.value = false
  currentDrawing.value = null
}

// --- ESC key handler to reset curve state ---
const onKeyDown = event => {
  if (event.key === 'Escape') {
    resetCurveState()
  }
}

/**
 * Safety net: ends an in-progress annotation drag when the mouse button is
 * released outside the SVG layer (e.g. over a sidebar), preventing a stuck
 * `grabbing` state. Idempotent with the `<g>` mouseup handler.
 */
const handleWindowMouseUp = () => {
  if (moveDragging.value) {
    endMoveDrag()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('mousemove', handleWindowMouseMove)
  window.addEventListener('mouseup', handleWindowMouseUp)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('mousemove', handleWindowMouseMove)
  window.removeEventListener('mouseup', handleWindowMouseUp)
})
</script>

<style scoped>
/*
 * When eraser is active, any shape with the .eraser-target class
 * will show a red hover effect so the user knows WHICH shape will be deleted.
 */
.eraser-target {
  transition:
    stroke 0.15s ease,
    opacity 0.15s ease;
}

.eraser-target:hover {
  stroke: red !important;
  opacity: 0.5 !important;
}

/*
 * When the Move Annotations tool is active, any shape with the .move-target
 * class shows a blue hover effect so the user knows WHICH annotation will be
 * repositioned on drag.
 */
.move-target {
  transition:
    stroke 0.15s ease,
    opacity 0.15s ease;
}

.move-target:hover {
  stroke: #3b82f6 !important;
  opacity: 0.7 !important;
}
</style>
