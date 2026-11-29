import { defineStore } from 'pinia'

export const useDrawingStore = defineStore('drawing', {
  state: () => ({
    /** @type {'cursor'|'pencil'|'line'|'curve'|'rectangle'|'circle'|'triangle'|'eraser'|'text'|'move'|'marker'} */
    activeTool: 'cursor',
    /** @type {string} Hex color for the stroke */
    strokeColor: '#FF0000',
    /** @type {number} Stroke width in pixels (1–10) */
    strokeWidth: 3,
    /** @type {number} Stroke opacity (0.1–1.0) */
    strokeOpacity: 1.0,
    /** @type {boolean} Whether to draw an arrowhead (pencil, line, curve only) */
    withArrowhead: false,
    /** @type {'solid'|'dashed'|'dotted'} Line style for shapes and strokes */
    strokeStyle: 'solid',
    /** @type {number} Font size for the text tool (8–72) */
    fontSize: 20,
    /** @type {boolean} Whether the text has a shadow effect */
    hasShadow: false,
    /** @type {boolean} Whether the text has a border/outline */
    hasBorder: false,
    /** @type {'left'|'center'|'right'} Text horizontal alignment */
    textAlign: 'center',
    /** @type {'cone'|'shield'|'pole'|'cross'} Marker type for the marker tool */
    markerType: 'cone',
    /** @type {'S'|'M'|'L'} Marker size preset */
    markerSize: 'M'
  }),

  getters: {
    /**
     * Returns true when the arrowhead toggle should be visible.
     * Only relevant for pencil, line, and curve tools.
     * @returns {boolean}
     */
    canUseArrowhead() {
      return ['pencil', 'line', 'curve'].includes(this.activeTool)
    }
  },

  actions: {
    /**
     * Sets the active drawing tool.
     * @param {'cursor'|'pencil'|'line'|'curve'|'rectangle'|'circle'|'triangle'|'eraser'|'text'|'move'|'marker'} tool
     */
    setTool(tool) {
      this.activeTool = tool
    },

    /**
     * Sets the stroke color.
     * @param {string} color - A valid hex color string.
     */
    setColor(color) {
      this.strokeColor = color
    },

    /**
     * Sets the stroke width.
     * @param {number} width - Must be between 1 and 10.
     */
    setWidth(width) {
      this.strokeWidth = Math.max(1, Math.min(10, width))
    },

    /**
     * Sets the stroke opacity.
     * @param {number} opacity - Must be between 0.1 and 1.0.
     */
    setOpacity(opacity) {
      this.strokeOpacity = Math.max(0.1, Math.min(1.0, opacity))
    },

    /**
     * Toggles the arrowhead option on or off.
     */
    toggleArrowhead() {
      this.withArrowhead = !this.withArrowhead
    },

    /**
     * Sets the stroke style (solid, dashed, or dotted).
     * @param {'solid'|'dashed'|'dotted'} style
     */
    setStrokeStyle(style) {
      this.strokeStyle = style
    },

    /**
     * Sets the font size for the text tool.
     * @param {number} size - Must be between 8 and 72.
     */
    setFontSize(size) {
      this.fontSize = Math.max(8, Math.min(72, size))
    },

    /**
     * Toggles the shadow effect for the text tool.
     */
    toggleShadow() {
      this.hasShadow = !this.hasShadow
    },

    /**
     * Toggles the border/outline for the text tool.
     */
    toggleBorder() {
      this.hasBorder = !this.hasBorder
    },

    /**
     * Sets the text horizontal alignment.
     * @param {'left'|'center'|'right'} align
     */
    setTextAlign(align) {
      this.textAlign = align
    },

    /**
     * Sets the marker type for the marker tool.
     * @param {'cone'|'shield'|'pole'|'cross'} type
     */
    setMarkerType(type) {
      this.markerType = type
    },

    /**
     * Sets the marker size preset.
     * @param {'S'|'M'|'L'} size
     */
    setMarkerSize(size) {
      this.markerSize = size
    },

    /**
     * Clears all drawings from the playStore.
     * Uses lazy import to avoid circular dependency at module evaluation time.
     * @returns {Promise<void>}
     */
    async clearDrawings() {
      const { usePlayStore } = await import('@/stores/playStore')
      const playStore = usePlayStore()
      await playStore.clearDrawings()
    }
  }
})
