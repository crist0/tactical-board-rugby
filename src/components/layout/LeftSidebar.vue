<template>
  <aside class="left-sidebar-wrapper">
    <div
      class="left-sidebar-inner"
      :class="{ 'left-sidebar-inner--collapsed': !uiStore.isLeftSidebarOpen }"
    >
      <!-- === Existing Controls Section === -->
      <div class="section-title">Tools</div>

      <button
        class="tool-button icon-button"
        :class="{ 'tool-button--active': uiStore.showGrid }"
        type="button"
        aria-label="Toggle field grid"
        title="Toggle field grid"
        @click="uiStore.toggleGrid"
      >
        <Grid3x3 :size="16" />
        <span>Grid</span>
      </button>

      <div class="size-control">
        <label class="control-label" for="element-size">
          Size: {{ uiStore.playerSize.toFixed(1) }}m
        </label>
        <input
          id="element-size"
          class="range-slider"
          type="range"
          min="1"
          max="5"
          step="0.1"
          :value="uiStore.playerSize"
          @input="handleSizeInput"
        />
      </div>

      <hr class="divider" />

      <!-- === Drawing Tools Section === -->
      <div class="section-title">Drawing</div>

      <div class="tools-grid">
        <button
          v-for="tool in tools"
          :key="tool.id"
          class="tool-button"
          :class="{ 'tool-button--active': drawingStore.activeTool === tool.id }"
          type="button"
          :aria-label="tool.label"
          :title="tool.label"
          @click="drawingStore.setTool(tool.id)"
        >
          <component :is="tool.icon" :size="16" />
        </button>
      </div>

      <!-- === Drawing Options === -->
      <div class="options-section">
        <div class="option-row">
          <label class="control-label" for="stroke-color">Color</label>
          <input
            id="stroke-color"
            class="color-picker"
            type="color"
            :value="drawingStore.strokeColor"
            @input="drawingStore.setColor($event.target.value)"
          />
        </div>

        <!-- Marker type selector (visible only when marker tool is active) -->
        <div v-if="drawingStore.activeTool === 'marker'" class="option-row">
          <label class="control-label">Type</label>
          <div class="marker-type-grid">
            <button
              class="marker-type-btn"
              :class="{ 'marker-type-btn--active': drawingStore.markerType === 'cone' }"
              type="button"
              title="Cone"
              @click="drawingStore.setMarkerType('cone')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4,14 L10,6 Q12,4 14,6 L20,14 Q18,16 4,14Z" />
                <path d="M5,10 L19,10" stroke-width="1.5" />
              </svg>
              <span class="marker-type-label">Cone</span>
            </button>
            <button
              class="marker-type-btn"
              :class="{ 'marker-type-btn--active': drawingStore.markerType === 'shield' }"
              type="button"
              title="Tackle Shield"
              @click="drawingStore.setMarkerType('shield')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6,16 L4,4 Q10,0 20,4 L18,16 Q14,18 6,16Z" />
                <path d="M6,8 L18,8" stroke-width="1.5" />
                <path d="M6,11 L18,11" stroke-width="1" opacity="0.5" />
              </svg>
              <span class="marker-type-label">Shield</span>
            </button>
            <button
              class="marker-type-btn"
              :class="{ 'marker-type-btn--active': drawingStore.markerType === 'pole' }"
              type="button"
              title="Pole"
              @click="drawingStore.setMarkerType('pole')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="4" x2="12" y2="20" />
                <path d="M12,4 L20,10 L12,16Z" />
              </svg>
              <span class="marker-type-label">Pole</span>
            </button>
            <button
              class="marker-type-btn"
              :class="{ 'marker-type-btn--active': drawingStore.markerType === 'cross' }"
              type="button"
              title="Mark (X)"
              @click="drawingStore.setMarkerType('cross')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="4" y1="4" x2="20" y2="20" />
                <line x1="20" y1="4" x2="4" y2="20" />
              </svg>
              <span class="marker-type-label">X</span>
            </button>
          </div>
        </div>

        <!-- Marker size selector (visible only when marker tool is active) -->
        <div v-if="drawingStore.activeTool === 'marker'" class="option-row">
          <label class="control-label">Size</label>
          <div class="marker-size-group">
            <button
              v-for="size in ['S', 'M', 'L']"
              :key="size"
              class="marker-size-btn"
              :class="{ 'marker-size-btn--active': drawingStore.markerSize === size }"
              type="button"
              @click="drawingStore.setMarkerSize(size)"
            >{{ size }}</button>
          </div>
        </div>

        <div class="option-row">
          <label class="control-label" for="stroke-width">
            Width: {{ drawingStore.strokeWidth }}
          </label>
          <input
            id="stroke-width"
            class="range-slider"
            type="range"
            min="1"
            max="10"
            step="1"
            :value="drawingStore.strokeWidth"
            @input="drawingStore.setWidth(Number($event.target.value))"
          />
        </div>

        <div class="option-row">
          <label class="control-label" for="stroke-opacity">
            Opacity: {{ drawingStore.strokeOpacity.toFixed(1) }}
          </label>
          <input
            id="stroke-opacity"
            class="range-slider"
            type="range"
            min="0.1"
            max="1.0"
            step="0.1"
            :value="drawingStore.strokeOpacity"
            @input="drawingStore.setOpacity(Number($event.target.value))"
          />
        </div>

        <div class="option-row">
          <label class="control-label" for="stroke-style">Line Style</label>
          <select
            id="stroke-style"
            class="select-input"
            :value="drawingStore.strokeStyle"
            @change="drawingStore.setStrokeStyle($event.target.value)"
          >
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
          </select>
        </div>

        <div v-if="drawingStore.canUseArrowhead" class="option-row option-row--checkbox">
          <label class="control-label" for="with-arrowhead">Arrowhead</label>
          <input
            id="with-arrowhead"
            class="checkbox-input"
            type="checkbox"
            :checked="drawingStore.withArrowhead"
            @change="drawingStore.toggleArrowhead()"
          />
        </div>
      </div>

      <button
        class="tool-button clear-button"
        type="button"
        aria-label="Clear current drawings"
        title="Clear current drawings"
        @click="drawingStore.clearDrawings()"
      >
        <Trash2 :size="16" />
        <span>Clear Drawings</span>
      </button>

      <hr class="divider" />

      <ZoomControls class="zoom-controls-slot" />
    </div>

    <button
      class="sidebar-handle sidebar-handle--left"
      type="button"
      :aria-label="uiStore.isLeftSidebarOpen ? 'Close tools panel' : 'Open tools panel'"
      :title="uiStore.isLeftSidebarOpen ? 'Close tools panel' : 'Open tools panel'"
      @click="uiStore.toggleLeftSidebar"
    >
      <svg
        v-if="uiStore.isLeftSidebarOpen"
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
      <svg
        v-else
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
    </button>
  </aside>
</template>

<script setup>
import {
  Grid3x3,
  MousePointer2,
  Pencil,
  Minus,
  Spline,
  Square,
  Circle,
  Triangle,
  Eraser,
  Type,
  Move,
  Trash2,
  Cone
} from 'lucide-vue-next'
import ZoomControls from '@/components/controls/ZoomControls.vue'
import { useUiStore } from '@/stores/uiStore'
import { useDrawingStore } from '@/stores/drawingStore'

const uiStore = useUiStore()
const drawingStore = useDrawingStore()

/**
 * Tool definitions used to render the tools grid.
 * Each entry maps a tool ID to its label and Lucide icon component.
 * @type {Array<{id: string, label: string, icon: import('vue').Component}>}
 */
const tools = [
  { id: 'cursor', label: 'Cursor', icon: MousePointer2 },
  { id: 'pencil', label: 'Pencil', icon: Pencil },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'curve', label: 'Curve', icon: Spline },
  { id: 'rectangle', label: 'Rectangle', icon: Square },
  { id: 'circle', label: 'Circle', icon: Circle },
  { id: 'triangle', label: 'Triangle', icon: Triangle },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
  { id: 'move', label: 'Move Annotations', icon: Move },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'marker', label: 'Marker (M)', icon: Cone }
]

/**
 * Handles the input event for the size slider.
 * @param {Event} event The input event.
 */
const handleSizeInput = event => {
  const nextSize = Number.parseFloat(event.target.value)
  if (!Number.isNaN(nextSize)) {
    uiStore.setPlayerSize(nextSize)
  }
}
</script>

<style lang="scss" scoped>
.left-sidebar-wrapper {
  position: relative;
  overflow: visible;
  background-color: #1e293b;
  height: 100%;
}

.left-sidebar-inner {
  display: flex;
  flex-direction: column;
  color: #f1f5f9;
  padding: 16px 12px;
  gap: 10px;
  overflow-y: auto;
  width: var(--sidebar-inner-width, 280px);
  transition:
    width 0.25s ease,
    opacity 0.25s ease;

  &.left-sidebar-inner--collapsed {
    width: 0;
    opacity: 0;
    overflow: hidden;
    padding: 0;
    pointer-events: none;
  }
}

/* ── Sidebar handle (shared between left and right) ── */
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

.sidebar-handle--left {
  left: 100%;
  border-radius: 0 6px 6px 0;
  border: 1px solid #475569;
  border-style: solid solid solid none;
  border-color: #475569;
}

/* shared handle svg */
.sidebar-handle svg {
  display: block;
}

/* ── Original left-sidebar content styles ── */
.section-title {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #94a3b8;
}

.divider {
  width: 100%;
  border: none;
  border-top: 1px solid #334155;
  margin: 4px 0;
}
.control-label {
  font-size: 12px;
  font-weight: 600;
  color: #cbd5e1;
}

/* ---- Range slider ---- */
.range-slider {
  width: 100%;
  height: 4px;
  appearance: none;
  background-color: #475569;
  border-radius: 2px;
  outline: none;
  cursor: pointer;

  &::-webkit-slider-thumb {
    appearance: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background-color: #3b82f6;
    border: 2px solid #1e293b;
    cursor: pointer;
  }

  &::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background-color: #3b82f6;
    border: 2px solid #1e293b;
    cursor: pointer;
  }
}

/* ---- Generic tool button ---- */
.tool-button {
  border: 1px solid #475569;
  border-radius: 8px;
  background-color: #1e293b;
  color: #e2e8f0;
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  padding: 0 10px;
  font-size: 13px;
  font-weight: 600;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;

  &:hover {
    background-color: #334155;
    border-color: #64748b;
  }
}

.tool-button--active {
  background-color: #1e40af;
  border-color: #3b82f6;
  color: #ffffff;
  box-shadow: 0 0 0 1px #3b82f6;

  &:hover {
    background-color: #1e40af;
    border-color: #60a5fa;
  }
}

.icon-button {
  justify-content: flex-start;
  gap: 8px;
}

/* ---- Tools grid (4 columns, 2 rows) ---- */
.tools-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.tools-grid .tool-button {
  min-height: 38px;
  padding: 0;
}

/* ---- Size control ---- */
.size-control {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* ---- Options section ---- */
.options-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 0;
}

.option-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.option-row--checkbox {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

/* ---- Color picker ---- */
.color-picker {
  width: 100%;
  height: 32px;
  padding: 2px;
  border: 1px solid #475569;
  border-radius: 6px;
  background-color: #1e293b;
  cursor: pointer;
}

/* ---- Checkbox ---- */
.checkbox-input {
  width: 18px;
  height: 18px;
  accent-color: #3b82f6;
  cursor: pointer;
}

/* ---- Clear button ---- */
.clear-button {
  width: 100%;
  justify-content: center;
  border-color: #dc2626;
  color: #fca5a5;

  &:hover {
    background-color: #7f1d1d;
    border-color: #ef4444;
    color: #fecaca;
  }
}

/* ---- Zoom controls slot ---- */
.zoom-controls-slot {
  margin-top: auto;
  align-self: center;
}

/* ---- Marker type grid (4 icon buttons) ---- */
.marker-type-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
}

.marker-type-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 4px 2px;
  border: 1px solid #475569;
  border-radius: 6px;
  background-color: #1e293b;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.15s ease;
  font-size: 10px;
  line-height: 1;

  &:hover {
    background-color: #334155;
    border-color: #64748b;
    color: #e2e8f0;
  }
}

.marker-type-btn--active {
  background-color: #1e40af;
  border-color: #3b82f6;
  color: #ffffff;
  box-shadow: 0 0 0 1px #3b82f6;

  &:hover {
    background-color: #1e40af;
    border-color: #60a5fa;
  }
}

.marker-type-label {
  font-weight: 600;
  white-space: nowrap;
}

/* ---- Marker size group (3 segmented buttons) ---- */
.marker-size-group {
  display: flex;
  gap: 2px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #475569;
}

.marker-size-btn {
  flex: 1;
  padding: 4px 0;
  border: none;
  background-color: #1e293b;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover:not(.marker-size-btn--active) {
    background-color: #334155;
    color: #e2e8f0;
  }
}

.marker-size-btn--active {
  background-color: #1e40af;
  color: #ffffff;
  box-shadow: inset 0 0 0 1px #3b82f6;
}
</style>
