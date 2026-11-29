# Project Architecture

## Overview
Tactical Board Rugby is a Vue 3 application for creating and animating rugby plays using a keyframe-based system.

## Technology Stack
- **Framework:** Vue.js 3 (Composition API)
- **Build Tool:** Vite
- **State Management:** Pinia
- **Styling:** SCSS
- **Icons:** Lucide Vue
- **Reactive Utilities:** @vueuse/core (reactivity, LocalStorage, and complex drag/drop interactions via `useDraggable`)
- **Storage:** LocalStorage (future: IndexedDB)
- **ID Generation:** Native Web API `crypto.randomUUID()` (no UUID library dependency)

## Project Structure

### /src/components
Organized by feature/module:
- **layout/** - Main layout components (header, sidebars, footer)
  - `AppHeader.vue` - Top bar with Undo/Redo buttons
  - `AppFooter.vue` - Timeline + playback controls (play/pause/stop, loop, speed, keyframe navigation)
  - `LeftSidebar.vue` - Drawing tools panel (tool selector, stroke config, text options, grid toggle, zoom)
  - `RightSidebar.vue` - Team bench (draggable players/ball, color pickers, reset) with tabbed `Bench | Layers` navigation. The `Layers` tab exposes a live z-index inspector for the active keyframe's drawings and on-field players, with move up/down/reorder for drawings, delete/return-to-bench actions, and hover highlighting synchronized to the pitch.
  - `FieldCenter.vue` - Wrapper for the RugbyField component
- **field/** - Rugby field rendering components
  - `RugbyField.vue` - Main SVG field with element drag/drop, pan/zoom, text editor integration
  - `FieldLines.vue` - Reglementary rugby field lines in SVG
  - `FieldGrid.vue` - Optional 5m alignment grid overlay
- **canvas/** - SVG drawing layer and centered text editor modal
  - `DrawingLayer.vue` - SVG `<g>` layer for all annotation rendering (pencil, line, curve, shapes, text), mouse-based drawing, eraser interaction, Move Annotations drag repositioning, double-click text editing
  - `FloatingTextEditor.vue` - Centered Instagram Stories-style modal overlay (teleported to `<body>`) for text annotation input/editing with live WYSIWYG preview, inline style controls (Font Size, Color, Shadow, Border, Alignment Left/Center/Right via Lucide icons), Enter for newline / Ctrl+Enter to save / Esc to cancel keyboard shortcuts
- **players/** - Player-related components
  - `Player.vue` - Single player circle with number, linked highlight visual
- **ball/** - Ball component
  - `Ball.vue` - Oval-shaped ball element
- **controls/** - UI controls
  - `ZoomControls.vue` - Zoom in/out/reset buttons
- **timeline/** - Keyframe timeline UI
  - `TimelineKeyframe.vue` - Individual keyframe block with drag source/target, delete button
  - `ContextMenu.vue` - Teleported floating menu for keyframe operations

### /src/composables
Reusable composition functions following Vue 3 best practices.

### /src/stores
Pinia stores for global state management:
- **playStore** - Manages players and ball state as the canonical tactical element model (bench/field location + coordinates). Stores the `drawings[]` array for canvas annotations. Source of truth for team colors (`teamAColor`, `teamBColor`) persisted to LocalStorage.
- **uiStore** - UI shell state for panel visibility (`isLeftSidebarOpen`, `isRightSidebarOpen`, `isTimelineOpen`), zoom (`zoomLevel`, constrained from 1.0x to 3.0x), pan (`panX`, `panY`) for drag navigation, element sizing (`playerSize`), active right sidebar tab (`activeRightTab`, values: `'bench' | 'layers'`), and synchronized layer hover item (`hoveredLayerItem`, shape: `{ type: 'drawing' | 'player', id: string | number } | null`). Actions include `setActiveRightTab(tab)` and `setHoveredLayerItem(item)`.
- **playbackStore** - "Owner of the Match State". Manages an array of keyframes (independent snapshots capturing player positions, ball position, ball linking, and drawings). Controls the active keyframe index (`currentKeyframeIndex`), provides keyframe CRUD operations (add, duplicate, insert, delete, reset), and manages playback state (`isPlaying`, `isLooping`, `playbackSpeed`, interpolation progress).
- **drawingStore** - Canvas annotation tool state: `activeTool` (cursor/pencil/line/curve/rectangle/circle/triangle/eraser/text/move/**marker**), stroke config (`strokeColor`, `strokeWidth`, `strokeOpacity`, `strokeStyle`, `withArrowhead`), text config (`fontSize`, `hasShadow`, `hasBorder`, `textAlign`), and marker config (`markerType`: `'cone'|'shield'|'pole'|'cross'`, `markerSize`: `'S'|'M'|'L'`).
- **historyStore** - Undo/Redo snapshot stacks (`past[]`, `future[]`). Each snapshot captures a lightweight clone of playStore (players, ball, drawings) and playbackStore (keyframes, currentKeyframeIndex). Implements the Memento pattern with a configurable max history length (20). Uses an `isTracking` guard to prevent re-recording during undo/redo application.

### /src/utils
Utility functions and constants.

### /src/assets/styles
Global styles and SCSS variables.

## Design Principles
1. **Component Organization:** By feature/module for better scalability
2. **State Management:** Centralized with Pinia for complex state
3. **Styling:** SCSS with global variables for consistency
4. **Composition API:** Leverage Vue 3's composition API for logic reuse
5. **Type Safety:** JSDoc comments for better IDE support (no TypeScript)

### Layout Strategy
The root application layout in `src/App.vue` follows a strict CSS Grid App Shell strategy.
The shell is locked to `100vw` by `100vh` with `overflow: hidden`, which prevents page-level scrolling and keeps layout behavior deterministic.
This ensures the center field canvas can expand and scale inside the available viewport space without pushing the full document beyond the screen.
Collapsible bench and timeline panels are animated natively by transitioning CSS Grid track sizes (`grid-template-columns` and `grid-template-rows`) instead of relying on manual width/height animations.

### Rendering Strategy
The field and tactical elements are rendered with a reactive DOM/Vue component approach rather than a native HTML5 `canvas`.
This keeps element positioning and interaction workflows aligned with Vue reactivity for upcoming drag-and-drop behavior.
Responsive scaling is handled natively in CSS with `aspect-ratio: 124 / 74`, mapped to a `1240 x 740` SVG viewBox.
This dimension includes the 100m playing field, two 10m in-goal areas, and a 2m run-off boundary on all sides while preserving real-world rugby proportions at all viewport sizes.
The zoom system is centralized in `uiStore` and applied to the field container through CSS transforms, constrained between `1.0x` and `3.0x`.
`uiStore` also manages drag pan coordinates (`panX`, `panY`), with strict mathematical clamping based on current `zoomLevel` and container dimensions to prevent dragging the field out of the visible viewport.

#### Visual Indicators
Optional visual overlays are rendered as independent SVG layers so they remain synchronized with field scaling and panning.
`FieldGrid.vue` implements a 5m alignment grid over the playable and in-goal area only (`x: 20 -> 1220`, `y: 20 -> 720`) using 50-unit spacing on the `1240 x 740` field coordinate system.
Grid visibility is controlled globally in Pinia by `uiStore.showGrid`, toggled through `uiStore.toggleGrid()`.

Hover coordinates are computed in real-world meters from the field SVG space with this mapping:
- `1m = 10 SVG units`
- `xMeters = (svgX - 20) / 10`
- `yMeters = (svgY - 20) / 10`

The `20`-unit offset accounts for the run-off boundary before the playable/in-goal region begins, so displayed coordinates align with rugby field measurement origin at the top-left of the in-bounds field area.

### Data Models & playStore
`src/stores/playStore.js` is the single source of truth for tactical element state, including each element's coordinates (`x`, `y`) and placement status (`location`, e.g. `'bench'` or `'field'`).

`Player` model:
- `id: string` (`A1` -> `A15`, `B1` -> `B15`)
- `number: number` (`1` -> `15`)
- `team: 'A' | 'B'`
- `color: string` (Team A `#0055ff`, Team B `#ff2222`) - DEPRECATED: See `teamAColor` and `teamBColor`.
- `location: 'bench' | 'field'`
- `x: number`
- `y: number`

The store also holds `teamAColor` and `teamBColor` as state properties, which are persisted to LocalStorage to maintain color selections across sessions.

A "Logical Guard" in the `playStore` ensures that no two players with the same `team` and `number` can be on the `'field'` at the same time.

`Ball` model:
- `id: 'ball'`
- `location: string` (initialized as `'center'`)
- `x: number`
- `y: number`
- `color: string` (`#ffffff`)

`src/stores/uiStore.js` also controls dynamic tactical element sizing. 1 Meter = 10 SVG Units. Element size is controlled globally via uiStore.playerSize, where the value directly maps to SVG units (Value * 10).

### Drag & Drop Strategy
The board uses a hybrid approach for drag interactions:
- **Bench -> Field:** Native HTML5 drag and drop (`dragstart`, `dataTransfer`, `drop`) is used to move a player or the ball from bench components into field coordinates. To ensure a clean, circular drag preview without the browser's default square background, a custom drag image is generated on `dragstart`. A clone of the dragged element is created, styled with a transparent background, appended to the body, and then set as the drag image using `event.dataTransfer.setDragImage()`. The cloned element is removed from the body immediately after.
- **In-Field Movement:** Custom mouse-event dragging is used for smooth frame-by-frame repositioning (`mousedown` on element, global `mousemove`/`mouseup`) with all pointer coordinates converted through SVG matrices (`getScreenCTM().inverse()`). To prevent elements from being dragged outside the visible field boundaries, their coordinates are clamped within the valid SVG coordinate space (`0` to `1240` for `x`, `0` to `740` for `y`).
- **Return to Bench:** Double-clicking a player or the ball on the field instantly returns it to the bench via the `playStore.returnToBench` action.
- **Ghost System:** The bench displays all players and the ball, even those on the field. Fielded items appear as "ghosts" (semi-transparent, grayscale) and are not draggable. Double-clicking a ghost element returns it to the bench, making it draggable again.
- **Reset Board:** A "Reset Board" button in the RightSidebar allows the user to return all players and the ball to the bench, after a confirmation.



Field tactical elements are rendered inside the field SVG through `<foreignObject>` nodes under `#field-elements`, allowing Vue component visuals (`Player.vue`, `Ball.vue`) to stay consistent while their positions remain in SVG coordinate space.

## Linked State

The ball can be "linked" to a player so that it automatically follows its carrier during drag operations. This is managed through the `linkedTo` property on the ball object.

- **`ball.linkedTo: string | null`** — Stores the player ID (e.g. `A5`) of the player currently carrying the ball, or `null` if the ball is independent.
- **`playStore.linkBallToPlayer(playerId)`** — Links the ball to a specific player. Passing `null` unlinks the ball.
- **Position Synchronization:** When `updateItemPosition` is called on a player, the store checks `ball.linkedTo`. If the ball is linked to that player and the ball is on the field, the ball's position is automatically set relative to the player (offset to the right by 15 SVG units). This ensures the ball visually follows its carrier without requiring a separate `updateItemPosition` call for the ball.
- **Defensive Override:** If the ball itself is dragged while linked, its position is recalculated from the linked player's position rather than using the raw mouse coordinates. This prevents the ball from detaching during manual movement.
- **Distance-Based Unlinking:** Unlinking is handled automatically by distance thresholding during ball drag. If the ball is dragged more than a threshold distance away from its linked player, `ball.linkedTo` is set to `null`, breaking the association without requiring a manual action.
- **Cleanup:** When a linked player is returned to the bench, the ball's `linkedTo` is automatically cleared. Similarly, returning the ball to the bench clears its `linkedTo`.
- **Reset Behaviour:** `resetBoard()` clears all links by setting `ball.linkedTo = null`.

## Rendering Order (Z-Index)

SVG renders child elements in document order — elements declared later in the DOM appear visually on top of earlier ones. The field's `#field-elements` `<g>` group uses a single `v-for` over a `sortedElements` computed property to establish a predictable 4-tier stacking hierarchy:

| Priority | Layer | Condition | Example |
|---|---|---|---|
| 0 (bottom) | Default | No special state | Stationary players without the ball |
| 1 | Highlighted | `item.id === highlightedPlayerId` | Player glowing during ball proximity detection |
| 2 | Active Drag | `item.isDragging` | Player or ball being moved by the user |
| 3 (top) | Ball Carrier | `playStore.ball.linkedTo === item.id` | Player currently holding the ball |

The sort is ascending: priority-0 elements are rendered first (backmost), priority-3 elements are rendered last (topmost). This ensures:
- The ball carrier is always visible above other players.
- The element being dragged stays on top of everything else for a smooth visual experience.
- The highlighted target player is visible above static elements but below the dragged item.
- The priority calculation is reactive via Vue's computed dependency tracking — any change to `isDragging`, `highlightedPlayerId`, or `ball.linkedTo` triggers a re-sort.

#### Chronological Stack (Phase 4)
Within each priority tier, elements are further ordered by a `lastMovedTimestamp` (a numeric timestamp updated on every drag end). This chronological refinement ensures:

- **The Ball is always on top** — it occupies its own priority tier (tier 3) alongside the ball carrier, but within that tier the ball element sorts last.
- **The Linked Player** sits directly beneath the ball within tier 3.
- **Most Recently Dragged items** float above less recently interacted elements within the same tier. If two players share priority tier 0 (both stationary and unhighlighted), the one dragged most recently renders on top.

This chronological stack prevents stale elements from obscuring active ones and keeps the visual hierarchy predictable during rapid drag interactions.

### Hitbox Management
`<foreignObject>` nodes used to render Vue components inside the field SVG have their `width` and `height` kept strictly proportional to the rendered player/ball visual size. This minimal hitbox prevents elements from intercepting pointer events on elements positioned beneath them. The CSS property `overflow: visible` is applied to the `foreignObject` so that visual effects (e.g., the glow aura from Proximity Detection) can extend beyond the hitbox bounds without expanding the clickable area:

| Property | Purpose |
|---|---|
| Minimal `foreignObject` size | Reduces selection obstruction by limiting the pointer-event surface |
| `overflow: visible` | Allows glow/aura effects to render outside the hitbox without affecting hit detection |

### Snapshot / Keyframe Data Flow

The keyframe system follows a store-to-store data flow pattern:

1. **Capture (`playbackStore._captureSnapshot`):** Extracts lightweight snapshot data from `playStore` (player `id`, `x`, `y`, `location`; ball `id`, `x`, `y`, `location`, `linkedTo`). This uses a dedicated `createSnapshot()` helper that maps over the 30 players and the ball, omitting non-essential fields (color, isDragging, lastMovedTimestamp).

2. **Deep Clone (helper `deepClone`):** Snapshots are deep-cloned via `JSON.parse(JSON.stringify())` before being stored in the keyframes array. This guarantees each keyframe is an independent, immutable object graph — not a reactive Vue reference to the current playStore state.

3. **Apply (`playbackStore._applySnapshot`):** When `loadKeyframe(index)` is called, the snapshot's data is written directly into `playStore.players` and `playStore.ball`, overwriting the current field state (Option B strategy). The loop matches snapshot players by `id` to update coordinates and location.

4. **Auto-Save Integration:** Every call to `playStore.updateItemPosition()` triggers `playbackStore.saveSnapshot()` asynchronously at the end of the method, persisting each user drag movement into the active keyframe automatically.

5. **Lazy Import for Circular Dependencies:** Both `playStore` and `playbackStore` import each other using dynamic `import()` at runtime (inside action methods) rather than static `import` at the module top level. This avoids circular dependency errors while allowing bidirectional store communication.

```
┌─────────────────────────────────────────┐
│              playStore                   │
│  players[], ball, linkedTo              │
│  ┌─────────────────────────────────┐   │
│  │ updateItemPosition()            │   │
│  │   → updates x, y, location      │   │
│  │   → calls playbackStore.save()  │   │
│  └─────────────────────────────────┘   │
└──────────────────────┬──────────────────┘
                       │
          captureSnapshot() / applySnapshot()
                       │
                       ▼
┌─────────────────────────────────────────┐
│            playbackStore                │
│  keyframes[ ][ ], currentKeyframeIndex │
│  ┌─────────────────────────────────┐   │
│  │ addKeyframe()                   │   │
│  │ loadKeyframe(index)             │   │
│  │ duplicateKeyframeToEnd(index)   │   │
│  │ insertKeyframeAfter(index)      │   │
│  │ deleteKeyframe(index)           │   │
│  │ saveSnapshot()                  │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

### Drawings Data Flow (Phase 8)

Canvas annotations (drawings) are stored as an array in `playStore.drawings`. Each drawing object has a unique `id`, a `type` (pencil/line/curve/rectangle/circle/triangle/text/**marker**), and type-specific geometry data (e.g., `points[]` for pencil, `startX`/`startY`/`endX`/`endY` for shapes, `content` for text). Marker drawings store `markerType` (`'cone'|'shield'|'pole'|'cross'`), `size` (`'S'|'M'|'L'`), `x`, `y`, `color`, and `opacity`.

1. **Capture into Keyframes:** `playbackStore.createSnapshot()` deep-clones `playStore.drawings` via `deepClone()` and includes the cloned array in the snapshot. This ensures each keyframe stores an independent copy of annotations.

2. **Auto-Save on Drawing Mutations:** Every drawing mutation action in `playStore` (`addDrawing`, `updateDrawing`, `removeDrawing`, `clearDrawings`) calls `playbackStore.saveSnapshot()` at the end, persisting the annotation change into the active keyframe immediately.

3. **Apply on Keyframe Load:** When `loadKeyframe(index)` is called, `_applySnapshot()` overwrites `playStore.drawings` with `deepClone(snapshot.drawings || [])`.

4. **Static During Playback Interpolation:** During playback, `_tick()` only interpolates player and ball positions. Drawings are **never modified during interpolation frames**. They remain static until the segment completes, at which point `_applySnapshot(toKF)` replaces the drawings array entirely. This means annotations "snap" to the next keyframe's configuration at segment boundaries rather than smoothly animating — this is intentional per the spec.

5. **Rendering:** `DrawingLayer.vue` renders all drawings as SVG elements inside a `<g>` layer within the field's root SVG. Shapes are rendered as `<polyline>`, `<line>`, `<rect>`, `<ellipse>`, `<polygon>`, `<path>`, and `<text>` elements. A live preview of the stroke currently being drawn is rendered in parallel.

6. **Z-Index Reordering (Task 8.17):** The `playStore.moveDrawingLayer(drawingId, direction)` action swaps a drawing with its immediate neighbor in the `drawings[]` array. `direction='up'` moves the element toward the end of the array (rendering on top in SVG); `direction='down'` moves it toward index 0 (rendering underneath). No-op if already at the array boundary. The action records an undo snapshot before mutation via `historyStore.saveState()`, and auto-saves into the active keyframe via `playbackStore.saveSnapshot()`. The `deleteDrawingWithUndo(drawingId)` action wraps `removeDrawing()` with undo recording for use from the Layers panel.

7. **Text Tool:** Selecting the Text tool in the LeftSidebar opens `FloatingTextEditor.vue` as a centered Instagram Stories-style modal overlay. The modal includes inline style controls: Font Size, Color, Shadow, Border, and a 3-button alignment toggle (`Left`, `Center`, `Right` using Lucide icons). All controls show live WYSIWYG preview. On confirm, a new text drawing is created at the center of the visible pitch viewport. Double-clicking any existing text annotation works when the `cursor`, `move`, or `text` tool is active (text elements have `pointer-events: all` in cursor mode so clicks pass through). The modal reopens in Edit Mode pre-populated with the annotation's current text, styles, and alignment. On both confirm and cancel, `activeTool` resets to `'cursor'`. Keyboard shortcuts: `Enter` inserts newline; `Ctrl+Enter`/`Cmd+Enter` confirms; `Escape` cancels. SVG rendering maps textAlign to `text-anchor` (`'left'`→`'start'`, `'center'`→`'middle'`, `'right'`→`'end'`).

7. **Eraser Tool:** When the `eraser` tool is active, clicking on any rendered shape calls `playStore.removeDrawing(id)`, which removes it from the array and triggers `saveSnapshot()`.

8. **Move Annotations Tool (Task 8.13):** The dedicated `move` tool repositions existing annotations without deleting or editing their style. Hovering any annotation applies the same hover-highlight mechanism as the eraser (`.move-target` class, blue stroke highlight) and switches the cursor to `grab` (`grabbing` during the drag). `mousedown` on an annotation invokes `onShapeMouseDown()`, which calls `e.stopPropagation()` so `RugbyField.vue` never starts a field pan or player drag, and records the starting SVG point via `getSvgPoint()` (`getScreenCTM().inverse()`). A window-level `mousemove` listener (`handleWindowMouseMove`) then computes the SVG-space delta (`dx`, `dy`) from the previous point using the root SVG's `getScreenCTM().inverse()` — so the drag stays accurate at any zoom/pan level and keeps tracking even when the pointer crosses a player/ball `foreignObject` (a sibling painted above the drawing layer) or briefly leaves the `<g>` — and translates the drawing's coordinates according to its schema: `x`/`y` for text, `startX`/`startY`/`endX`/`endY` for line/rectangle/circle/triangle, plus `controlX`/`controlY` for curves, and every `{x, y}` entry in `points[]` for pencil strokes. Translation goes through `playStore.updateDrawing()`, so the active keyframe is auto-saved via `saveSnapshot()` on every frame. Exactly **one** Undo/Redo snapshot is captured on the first actual movement (before mutating the drawing), and releasing the mouse (handled on `window`) simply ends the drag — no extra history entries are recorded on `mouseup`.

### Undo/Redo Architecture (Phase 6)

The `historyStore` implements a Memento pattern with two stacks: `past[]` (undo) and `future[]` (redo).

#### Snapshot Structure

Each snapshot captures a lightweight, non-reactive clone of both stores:
```
{
  players:     [{ id, x, y, location }, ...],   // 30 player entries
  ball:        { id, x, y, location, linkedTo },
  drawings:    deepClone(playStore.drawings),
  keyframes:   deepClone(playbackStore.keyframes),
  currentKeyframeIndex: number
}
```

#### Capture Mechanism (`historyStore.saveState()`)

- Called from critical mutation points:
  - `playStore.updateItemPosition()` — **during drag start** (`setDragging` with status=true), not on every mouse-move
  - `playStore.returnToBench()` — before the mutation
  - `playStore.moveItemToField()` — before the mutation
  - `playStore.resetBoard()` — before the mutation
  - `playbackStore.addKeyframe()`, `duplicateKeyframeToEnd()`, `insertKeyframeAfter()`, `deleteKeyframe()` — before the mutation
  - `DrawingLayer.onMouseDown()` / `onShapeClick()` / `onTextEditorConfirm()` — before drawing mutation
  - `AppFooter.handleDropEvent()` — before keyframe reorder mutation

- Pushes the current snapshot onto `past[]`, clears `future[]` (any new action invalidates the redo timeline).
- Enforces `MAX_HISTORY_LENGTH = 20` by shifting the oldest entry when past exceeds the limit.

#### Apply Mechanism (`historyStore.undo()` / `historyStore.redo()`)

1. Sets `isTracking = false` to prevent `saveState()` from re-recording during the overwrite.
2. Pops the target snapshot from the appropriate stack.
3. Captures the current state and pushes it to the opposite stack (so the other operation can return).
4. Calls `applySnapshot()` which directly mutates `playStore.players`, `playStore.ball`, `playStore.drawings`, `playbackStore.keyframes`, and `playbackStore.currentKeyframeIndex`.
5. Sets `isTracking = true` to resume normal recording.

#### Keyboard Shortcuts

Registered in `App.vue` via global `keydown` listener:
- `Ctrl+Z` / `⌘+Z` → Undo
- `Ctrl+Shift+Z` / `⌘+Shift+Z` or `Ctrl+Y` / `⌘+Y` → Redo

#### UI Integration

`AppHeader.vue` renders Undo and Redo buttons, disabled when the respective stack is empty (`past.length === 0` for Undo, `future.length === 0` for Redo).

## Timeline UI (Visual Keyframe Interface)

The visual timeline is rendered in `AppFooter.vue` and provides a horizontal scrollable interface for managing keyframes.

### Component Architecture

```
┌──────────────────────────────────────────────────────┐
│                    AppFooter.vue                       │
│  ┌────────┬──────────────────────────┬─────────────┐  │
│  │ Header │ Scrollable Keyframe List │ + Keyframe   │  │
│  │ (label,│ ┌──┬──┬──┬──┬──┬──┬──┐  │ Button       │  │
│  │ count) │ │1 ││2 ││3 ││4 ││5 ││6 │  │             │  │
│  │        │ └──┴──┴──┴──┴──┴──┴──┘  │             │  │
│  └────────┴──────────────────────────┴─────────────┘  │
│                                                        │
│  ┌─────────────────────────────────────────────────┐  │
│  │         ContextMenu (Teleported to body)         │  │
│  │  + Add Keyframe                                  │  │
│  │  ⧉ Duplicate to end                              │  │
│  │  ↪ Insert next                                   │  │
│  └─────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

### Components

| Component | File | Purpose |
|---|---|---|
| `AppFooter.vue` | `src/components/layout/AppFooter.vue` | Main timeline container, orchestrates keyframe CRUD, drag-and-drop reorder, context menu |
| `TimelineKeyframe.vue` | `src/components/timeline/TimelineKeyframe.vue` | Individual keyframe box with index number, delete button, context menu trigger, drag source/target |
| `ContextMenu.vue` | `src/components/timeline/ContextMenu.vue` | Teleported floating menu with "Add Keyframe", "Duplicate to end", "Insert next" actions |

### UI Interaction with `playbackStore`

1. **Keyframe Click (Option B):** Clicking a keyframe box calls `playbackStore.loadKeyframe(index)` which immediately overwrites `playStore` state with the snapshot data. This is the "Option B" philosophy — instant state replacement.

2. **Active Keyframe Highlight:** The active keyframe (where `index === playbackStore.currentKeyframeIndex`) gets a distinct blue highlight (`--active` class) with a stronger border and background color, making the current position visually obvious.

3. **Delete Button:** Each keyframe has a small `×` button (shown on hover). It is hidden when only 1 keyframe exists to prevent deletion of the last keyframe. Before deleting the current keyframe, the component loads an adjacent one to maintain consistent field state.

4. **Add Keyframe:** The persistent `+ Keyframe` button calls `playbackStore.addKeyframe()`, which deep-clones the last keyframe and appends it, then sets `currentKeyframeIndex` to the new index.

5. **Context Menu Actions:**
   - *Add Keyframe*: Same as the `+ Keyframe` button.
   - *Duplicate to end*: Calls `playbackStore.duplicateKeyframeToEnd(index)`.
   - *Insert next*: Calls `playbackStore.insertKeyframeAfter(index)`.

### Drag & Drop Reordering (Task 5.5)

Reordering uses the **HTML5 Drag API** with no external libraries:

1. **Drag Start:** `TimelineKeyframe` sets `dataTransfer` with the source index and applies a visual opacity reduction to indicate the drag source.
2. **Drag Over/Drop Target:** Each keyframe listens for `dragover.prevent` and `drop.prevent`. On `dragenter`, a visual highlight class is added.
3. **Drop Handler (`handleDropEvent`):** Reads the source index from `event.dataTransfer.getData('text/plain')`, then performs an in-place splice to reorder the `playbackStore.keyframes` array.
4. **Index Adjustment:** After reorder, `currentKeyframeIndex` is recalculated to remain pointing at the same keyframe content (not the same index position):
   - If the dragged keyframe was the active one → move the active index to the drop position.
   - If elements before the active index shifted → decrement or increment accordingly.
5. **Auto-scroll:** After any reorder operation, `scrollToActive()` ensures the active keyframe remains visible in the horizontal scroll container.

### Scroll Behavior

- The timeline uses `overflow-x: auto` with a thin custom scrollbar.
- `scrollToActive()` calls `scrollIntoView({ behavior: 'smooth', inline: 'center' })` on the active keyframe element after any navigation or mutation.

### Context Menu Implementation

- `ContextMenu.vue` uses Vue's `<Teleport to="body">` to render outside any overflow-hidden parent.
- A transparent backdrop closes the menu on click.
- The `Escape` key also dismisses the menu via a document-level `keydown` listener.
- Position is set from `event.clientX`/`event.clientY` at the moment of opening.

### Styling

- All timeline components follow the dark theme (`#1f2937` background, `#f3f4f6` text).
- Active keyframe: blue accent (`#1e40af` background, `#3b82f6` border).
- Hover effects: subtle lift (`translateY(-1px)`) and background brightening.
- Delete button: red circle (`#ef4444`) that fades in on hover.
- Context menu: dark surface with `box-shadow`, rounded corners, hover highlighting.
- All transitions are 150ms `ease` for smooth interactions.

## Development Phases
See ROADMAP.md for detailed phase breakdown.
