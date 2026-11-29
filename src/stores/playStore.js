import { defineStore } from 'pinia'
import { useUiStore } from '@/stores/uiStore'

/**
 * Creates an array of player objects for a team.
 * @param {string} team - The team identifier (e.g., 'A' or 'B').
 * @param {string} color - The hex color code for the team.
 * @returns {Array<object>} An array of player objects.
 */
const createTeamPlayers = (team, color) =>
  Array.from({ length: 15 }, (_, index) => {
    const number = index + 1
    return {
      id: `${team}${number}`,
      number,
      team,
      color,
      location: 'bench',
      x: 0,
      y: 0,
      isDragging: false,
      lastMovedTimestamp: 0
    }
  })

const initialPlayers = (teamAColor, teamBColor) => [
  ...createTeamPlayers('A', teamAColor),
  ...createTeamPlayers('B', teamBColor)
]

export const usePlayStore = defineStore('play', {
  state: () => ({
    /** @type {Array<import('@/types').Player>} */
    players: initialPlayers(
      localStorage.getItem('teamAColor') || '#0055ff',
      localStorage.getItem('teamBColor') || '#ff2222'
    ),
    ball: {
      id: 'ball',
      location: 'center',
      x: 50,
      y: 35,
      color: '#ffffff',
      isDragging: false,
      linkedTo: null,
      lastMovedTimestamp: 0
    },
    /** @type {string|null} ID of a player temporarily excluded from ball linking during a drag interaction */
    ballUnlinkExclusionId: null,
    /** @type {string} */
    teamAColor: localStorage.getItem('teamAColor') || '#0055ff',
    /** @type {string} */
    teamBColor: localStorage.getItem('teamBColor') || '#ff2222',
    /** @type {Array<{id: string, type: string, color: string, width: number, opacity: number, points?: Array<{x: number, y: number}>, startX?: number, startY?: number, endX?: number, endY?: number}>} */
    drawings: []
  }),
  actions: {
    /**
     * Updates the color for a specified team and saves it to local storage.
     * @param {'A' | 'B'} team - The team to update ('A' or 'B').
     * @param {string} color - The new hex color code.
     */
    updateTeamColor(team, color) {
      if (team === 'A') {
        this.teamAColor = color
        localStorage.setItem('teamAColor', color)
        this.players
          .filter(p => p.team === 'A')
          .forEach(p => {
            p.color = color
          })
      } else if (team === 'B') {
        this.teamBColor = color
        localStorage.setItem('teamBColor', color)
        this.players
          .filter(p => p.team === 'B')
          .forEach(p => {
            p.color = color
          })
      }
    },
    /**
     * Lazy imports and returns the historyStore instance.
     * Avoids circular dependency at module evaluation time.
     * @returns {Promise<import('pinia').StoreGeneric>}
     */
    async _getHistoryStore() {
      const { useHistoryStore } = await import('@/stores/historyStore')
      return useHistoryStore()
    },

    /**
     * Lazy imports and returns the playbackStore instance.
     * Avoids circular dependency at module evaluation time.
     * @returns {Promise<import('pinia').StoreGeneric>}
     */
    async _getPlaybackStore() {
      const { usePlaybackStore } = await import('@/stores/playbackStore')
      return usePlaybackStore()
    },

    /**
     * Moves an item (player or ball) to a specific position on the field.
     * If the item is a player, it first checks if another player with the same
     * team and number is already on the field to prevent duplicates.
     * Saves undo state BEFORE any mutation so Undo can restore the original location.
     * @param {string} itemType - The type of item to move ('player' or 'ball').
     * @param {string} id - The ID of the item to move.
     * @param {number} x - The new x-coordinate on the field.
     * @param {number} y - The new y-coordinate on the field.
     */
    async moveItemToField(itemType, id, x, y) {
      // Save undo state BEFORE any mutation
      await (await this._getHistoryStore()).saveState()

      if (itemType === 'player') {
        const playerToMove = this.players.find(p => p.id === id)
        if (!playerToMove) {
          return
        }

        // Logical Guard: Check for duplicates before moving
        const isDuplicate = this.players.some(
          p =>
            p.team === playerToMove.team &&
            p.number === playerToMove.number &&
            p.location === 'field'
        )

        if (isDuplicate) {
          return // Abort if a duplicate is already on the field
        }

        playerToMove.location = 'field'
        playerToMove.x = x
        playerToMove.y = y
        playerToMove.lastMovedTimestamp = Date.now()
      } else if (itemType === 'ball' && this.ball.id === id) {
        this.ball.location = 'field'
        this.ball.x = x
        this.ball.y = y
        this.ball.lastMovedTimestamp = Date.now()
      }

      // Auto-save: persist the position change into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    },
    /**
     * Sets the dragging state for a player or ball.
     * @param {'player' | 'ball'} itemType - The type of item.
     * @param {string} id - The ID of the item.
     * @param {boolean} status - Whether the item is being dragged.
     */
    async setDragging(itemType, id, status) {
      // Save undo state BEFORE any mutation when a drag starts.
      // This captures the original location/position so Undo can restore it.
      if (status) {
        await (await this._getHistoryStore()).saveState()
      }

      if (itemType === 'player') {
        const player = this.players.find(entry => entry.id === id)
        if (player) {
          player.isDragging = status
        }
        return
      }

      if (itemType === 'ball' && this.ball.id === id) {
        this.ball.isDragging = status
        // When a ball drag ends, clear the temporary unlink exclusion so the ball
        // can re-link to the same player on the next drag interaction
        if (!status) {
          this.ballUnlinkExclusionId = null
        }
      }
    },
    /**
     * Links ball to player and forces immediate coordinate synchronization.
     * The ball will follow the player's position when it is updated. Pass null to unlink.
     * @param {string|null} playerId - The player ID to link the ball to, or null to unlink.
     */
    linkBallToPlayer(playerId) {
      this.ball.linkedTo = playerId

      if (playerId) {
        const player = this.players.find(p => p.id === playerId)
        if (player) {
          const uiStore = useUiStore()
          const elementSizeUnits = uiStore.playerSize * 10
          this.ball.x = player.x + elementSizeUnits * 1.2
          this.ball.y = player.y
        }
      }
    },
    /**
     * Updates the position of an item that is already on the field.
     * If the ball is linked to a player and that player is being updated,
     * the ball automatically moves offset to the right of the player.
     * Every position update is automatically persisted to the active keyframe
     * via playbackStore.saveSnapshot().
     * @param {string} itemType - The type of item to update ('player' or 'ball').
     * @param {string} id - The ID of the item to update.
     * @param {number} x - The new x-coordinate.
     * @param {number} y - The new y-coordinate.
     */
    async updateItemPosition(itemType, id, x, y) {
      let shouldSave = false

      if (itemType === 'player') {
        const player = this.players.find(entry => entry.id === id)
        if (!player) {
          return
        }
        player.x = x
        player.y = y
        player.lastMovedTimestamp = Date.now()
        shouldSave = true

        // If the ball is linked to this player, move it offset to the right
        if (this.ball.linkedTo === player.id && this.ball.location === 'field') {
          this.ball.x = player.x + 15
          this.ball.y = player.y
          this.ball.lastMovedTimestamp = Date.now()
        }
      } else if (itemType === 'ball' && this.ball.id === id) {
        this.ball.lastMovedTimestamp = Date.now()
        shouldSave = true

        // Find the nearest player on the field excluding the currently linked one
        // and any player that is temporarily excluded (ballUnlinkExclusionId)
        const playersOnField = this.players.filter(
          p =>
            p.location === 'field' &&
            p.id !== this.ball.linkedTo &&
            p.id !== this.ballUnlinkExclusionId
        )

        let nearestPlayer = null
        let minDistance = Infinity

        for (const player of playersOnField) {
          const dx = player.x - x
          const dy = player.y - y
          const distance = Math.sqrt(dx * dx + dy * dy)
          if (distance < minDistance) {
            minDistance = distance
            nearestPlayer = player
          }
        }

        if (nearestPlayer && minDistance < 30) {
          // Snap to the nearest player and establish the link
          this.ball.linkedTo = nearestPlayer.id
          this.ball.x = nearestPlayer.x + 15
          this.ball.y = nearestPlayer.y
        } else if (this.ball.linkedTo) {
          // Ball is currently linked — check distance to linked player
          const linkedPlayer = this.players.find(p => p.id === this.ball.linkedTo)
          if (linkedPlayer) {
            const dx = linkedPlayer.x - x
            const dy = linkedPlayer.y - y
            const distToLinked = Math.sqrt(dx * dx + dy * dy)
            if (distToLinked >= 30) {
              // Pulled away beyond threshold — unlink and add temporary exclusion
              this.ball.linkedTo = null
              this.ballUnlinkExclusionId = linkedPlayer.id
              this.ball.x = x
              this.ball.y = y
            } else {
              // Still within range — stay snapped to the player
              this.ball.x = linkedPlayer.x + 15
              this.ball.y = linkedPlayer.y
            }
          }
        } else {
          // Not linked and no new link — follow the cursor
          this.ball.x = x
          this.ball.y = y
        }
      }

      // Auto-save: persist the position change into the active keyframe
      if (shouldSave) {
        const playbackStore = await this._getPlaybackStore()
        await playbackStore.saveSnapshot()
      }
    },
    /**
     * Returns an item (player or ball) from the field to the bench.
     * @param {string} itemType - The type of item to return ('player' or 'ball').
     * @param {string} id - The ID of the item to return.
     */
    async returnToBench(itemType, id) {
      // Save undo state BEFORE any mutation
      await (await this._getHistoryStore()).saveState()

      if (itemType === 'player') {
        const player = this.players.find(entry => entry.id === id)
        if (!player) {
          return
        }
        player.location = 'bench'
        player.x = 0
        player.y = 0

        // If the ball was linked to this player, unlink it
        if (this.ball.linkedTo === player.id) {
          this.ball.linkedTo = null
        }
      } else if (itemType === 'ball' && this.ball.id === id) {
        this.ball.location = 'bench'
        this.ball.x = 0
        this.ball.y = 0
        this.ball.linkedTo = null // Clear link when ball returns to bench
      }

      // Auto-save: persist the position change into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    },

    /**
     * Resets the entire board by returning all players and the ball to the bench.
     */
    // --- Drawings ---
    /**
     * Adds a new drawing to the drawings array.
     * @param {{id: string, type: string, color: string, width: number, opacity: number, points?: Array<{x: number, y: number}>, startX?: number, startY?: number, endX?: number, endY?: number}} drawing - The drawing object to add.
     */
    async addDrawing(drawing) {
      this.drawings.push(drawing)

      // Auto-save: persist drawings into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    },
    /**
     * Updates specific properties of a drawing by ID.
     * @param {string} id - The ID of the drawing to update.
     * @param {object} updates - An object with the properties to merge into the drawing.
     */
    async updateDrawing(id, updates) {
      const drawing = this.drawings.find(d => d.id === id)
      if (drawing) {
        Object.assign(drawing, updates)
      }

      // Auto-save: persist drawings into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    },
    /**
     * Removes a drawing from the array by ID.
     * @param {string} id - The ID of the drawing to remove.
     */
    async removeDrawing(id) {
      this.drawings = this.drawings.filter(d => d.id !== id)

      // Auto-save: persist drawings into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    },
    /**
     * Clears all drawings from the array.
     */
    async clearDrawings() {
      this.drawings = []

      // Auto-save: persist drawings into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    },

    /**
     * Moves a drawing up or down in the z-order (drawings array).
     * 'up' moves toward the end of the array (renders on top in SVG).
     * 'down' moves toward index 0 (renders underneath).
     * Saves undo state BEFORE any mutation so Undo can restore the original order.
     * @param {string} drawingId - The ID of the drawing to move.
     * @param {'up'|'down'} direction - The direction to move the drawing.
     */
    async moveDrawingLayer(drawingId, direction) {
      // Find index with manual loop for compatibility
      let index = -1
      for (let i = 0; i < this.drawings.length; i++) {
        if (this.drawings[i].id === drawingId) {
          index = i
          break
        }
      }
      if (index === -1) return

      const targetIndex = direction === 'up' ? index + 1 : index - 1
      if (targetIndex < 0 || targetIndex >= this.drawings.length) return

      // Save undo state BEFORE any mutation
      await (await this._getHistoryStore()).saveState()

      // Swap positions
      const temp = this.drawings[index]
      this.drawings[index] = this.drawings[targetIndex]
      this.drawings[targetIndex] = temp

      // Auto-save: persist the order change into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    },

    /**
     * Removes a drawing by ID with explicit undo history snapshot.
     * Unlike removeDrawing() (which does not record undo), this action
     * saves the undo state first, then calls removeDrawing() internally.
     * This is used by the Layers panel and any UI that needs undo support.
     * @param {string} drawingId - The ID of the drawing to remove.
     */
    async deleteDrawingWithUndo(drawingId) {
      // Save undo state BEFORE any mutation
      await (await this._getHistoryStore()).saveState()
      await this.removeDrawing(drawingId)
    },

    async resetBoard() {
      // Save undo state BEFORE any mutation
      await (await this._getHistoryStore()).saveState()

      this.players.forEach(player => {
        player.location = 'bench'
        player.x = 0
        player.y = 0
        player.lastMovedTimestamp = 0
      })

      this.ball.location = 'bench'
      this.ball.x = 0
      this.ball.y = 0
      this.ball.linkedTo = null
      this.ballUnlinkExclusionId = null
      this.ball.lastMovedTimestamp = 0

      // Auto-save: persist the reset state into the active keyframe
      const playbackStore = await this._getPlaybackStore()
      await playbackStore.saveSnapshot()
    }
  }
})
