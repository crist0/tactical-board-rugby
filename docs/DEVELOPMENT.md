# Development Guide

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+

### Installation
```bash
npm install
```

### Development Server
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

### Linting
```bash
npm run lint
```

### Code Formatting
```bash
npm run format
```

## Folder Structure Conventions

### Components
- Use PascalCase for component names
- One component per file
- Organize by feature in subfolders
- Include README.md in each feature folder

### Composables
- Use camelCase with 'use' prefix (e.g., useDragAndDrop)
- Return reactive values and functions
- Document parameters and return values

### Stores
- Use camelCase with 'use' prefix (e.g., usePlayStore)
- Define clear state, getters, and actions
- Keep stores focused on single responsibility

### Styling
- Use SCSS with scoped styles
- Import global variables when needed
- Follow BEM naming convention for classes

## UI Components

### Color Pickers
Standard HTML5 `<input type="color">` elements are used for team color customization in the right sidebar. This provides a native and consistent user experience for color selection without introducing new dependencies.

## Drag and Drop
- The bench drop zone is implemented in `RightSidebar.vue`.
- Visual feedback is provided by the `drag-over` class.
- The `isDraggingOver` reactive state tracks the drag-over state.
- Event handlers `@dragenter`, `@dragleave`, and `@drop` manage the drag-and-drop flow.
- The `handleDragEnter` function checks for valid data types to prevent conflicts with file drags.

## Proximity Detection
The ball can be "snapped" to a player by dragging it over the player's circle and releasing. This triggers a link (see "Linked State" in ARCHITECTURE.md) so the ball follows the player.

### Detection Math
- **Euclidean distance** is computed between the ball's center `(ball.x, ball.y)` and each player's center `(player.x, player.y)`:
  ```
  distance = √((ball.x - player.x)² + (ball.y - player.y)²)
  ```
- **Detection threshold:** A player is detected when the ball's center falls within the player's circular area, i.e. `distance < playerRadius`.
- **Player radius** is derived from the player's SVG unit size: `playerRadius = (uiStore.playerSize * 10) / 2` (half the width of the player's `foreignObject`).
- **Closest-only rule:** If multiple players are within range, only the closest one is highlighted. This prevents ambiguous targeting.

### Flow
1. While the ball is being dragged (`draggedElement.value.type === 'ball'`), `handleGlobalMouseMove` calls `findNearestPlayer(clamped.x, clamped.y)` after each position update.
2. The result is stored in `highlightedPlayerId` (a `ref`), which is passed as the `isHighlighted` prop to each `<Player>` component.
3. On mouse up (`handleMouseUp` / `handleGlobalMouseUp`), if `highlightedPlayerId` is set, `playStore.linkBallToPlayer(highlightedPlayerId)` is called to establish the link.
4. The ball is automatically positioned offset to the right of the linked player by the store's `updateItemPosition` logic.
5. `highlightedPlayerId` is cleared on mouse up and mouse leave to reset the visual state.

## Ball-Player Linking (Phase 4)

Once proximity is detected and the ball is dropped on a player, the linking system activates to create a visual and positional union between the ball and its carrier.

### Instant Snapping

When the ball is released (mouse up) while `highlightedPlayerId` is set, the following occurs in order:

1. `playStore.linkBallToPlayer(highlightedPlayerId)` is called, setting `ball.linkedTo` to the player's ID.
2. The store's `linkBallToPlayer` action triggers a position sync: the ball is instantly snapped to an offset to the right of the linked player (+15 SVG units on the X-axis, matching the Y coordinate).
3. No transition or animation occurs during snapping — the ball teleports immediately to its linked position, ensuring the coach sees the exact resulting formation without delay.

This instant snap is intentional: tactical board workflows require deterministic, frame-accurate placement rather than smooth animated transitions between unlinked and linked states.

### Visual Union (CSS `drop-shadow`)

Instead of drawing SVG connector lines between the ball and its carrier (which would add DOM complexity and need manual cleanup on unlink), the visual union is achieved entirely through CSS:

- When a player has the ball linked (`ball.linkedTo === player.id`), the player's `<foreignObject>` root element receives a dynamic CSS class (e.g., `.player--has-ball`).
- This class applies a CSS `drop-shadow` filter with the ball's color as the shadow tint, creating a subtle colored halo around the carrier that signals the union at a glance.
- The ball itself remains visually independent — it floats at its offset position next to the player — so both the carrier and the ball are individually selectable and movable.
- No extra SVG `<line>` or `<path>` elements are inserted into the DOM, keeping the rendering tree lean.

### Unlinking

The link is broken (and `ball.linkedTo` set back to `null`) under these conditions:
- The linked player is double-clicked (returned to bench).
- The ball itself is double-clicked (returned to bench).
- The ball is dragged more than a threshold distance from the linked player (see Phase 4.6 — drag-to-unlink).
- `resetBoard()` is called.
- A manual call to `linkBallToPlayer(null)` is issued.

## Undo/Redo Snapshots (Phase 6)

The `historyStore` implements a **Memento pattern** with two stacks:

- **`past[]`** — Stack of state snapshots captured before each mutation. Enables Undo.
- **`future[]`** — Stack of states pushed during Undo. Enables Redo.

### Snapshot Structure

Each snapshot is a lightweight, non-reactive clone:
```js
{
  players:     [{ id, x, y, location }, ...],  // 30 player entries
  ball:        { id, x, y, location, linkedTo },
  drawings:    deepClone(playStore.drawings),
  keyframes:   deepClone(playbackStore.keyframes),
  currentKeyframeIndex: number
}
```

Snapshots are captured via `JSON.parse(JSON.stringify())` to guarantee independence from Vue's reactive proxy system.

### Capture Points

`historyStore.saveState()` is called **before** any mutation from:
- Drag start (`playStore.setDragging()` with `status=true`)
- `returnToBench()`, `moveItemToField()`, `resetBoard()`
- All keyframe CRUD (`addKeyframe`, `duplicateKeyframeToEnd`, `insertKeyframeAfter`, `deleteKeyframe`)
- All drawing mutations (shape/draw/erase/text confirm) in `DrawingLayer.vue` and `RugbyField.vue`
- Move Annotations drag (`DrawingLayer.vue`) — exactly **one** snapshot is captured on the first actual movement of the drag, before mutating the drawing. No snapshot is recorded on `mouseup`.
- Keyframe reorder (`handleDropEvent` in `AppFooter.vue`)

### applySnapshot Strategy

When `undo()` or `redo()` is called, `isTracking` is set to `false` to prevent the overwrite operation from being re-recorded. After mutation, `isTracking` returns to `true`.

## SVG Coordinate Conventions

### DrawingLayer Coordinate Mapping

`DrawingLayer.vue` converts mouse coordinates to SVG viewBox space using the root SVG's ScreenCTM (Current Transformation Matrix):

```js
const getSvgPoint = (event) => {
  const svg = event.target.closest('svg');
  const ctm = svg.getScreenCTM();
  const pt = new DOMPoint(event.clientX, event.clientY);
  const svgPoint = pt.matrixTransform(ctm.inverse());
  return { x: svgPoint.x, y: svgPoint.y };
};
```

This correctly handles zoom/pan transforms since the matrix accounts for all CSS and SVG transforms on the field.

### Centered Text Editor Modal (Instagram Stories-Style)

`FloatingTextEditor.vue` renders as a centered modal overlay teleported to `<body>`. It is triggered by selecting the Text tool in the LeftSidebar or double-clicking an existing text annotation.

#### Create Mode (Text Tool Selected)
1. `RugbyField.vue` watches `drawingStore.activeTool` and opens the modal via `openTextEditor(null)` when `'text'` is selected.
2. The modal initializes with defaults from `drawingStore` (`color`, `fontSize`, `hasShadow`, `hasBorder`, `textAlign`).
3. The user types text and can adjust styles in real time — the live preview updates immediately, including alignment (`left`/`center`/`right`).
4. On confirm, `RugbyField.vue` computes the SVG coordinates of the center of the visible pitch viewport and creates the drawing at that position.
5. A new text drawing is added at those coordinates via `playStore.addDrawing()` with all style properties including `textAlign`.

#### Edit Mode (Double-Click Existing Text)
1. `DrawingLayer.vue` emits `start-text-edit` on double-click of `<text>` elements when `cursor`, `move`, or `text` tool is active. Text elements always have `pointer-events: all` in these modes, so double-clicks work even when the layer's `<g>` has `pointer-events: none` for cursor-mode field pan/player drag.
2. `RugbyField.vue` opens the modal with `mode='edit'`, pre-populated with the annotation's `id`, text content, coordinates, and all existing styles including `textAlign`.
3. On confirm, `playStore.updateDrawing()` is called with the updated text and style properties.
4. The text keeps its original `(x, y)` position.

#### Text Alignment (`textAlign`)
- Stored in `drawingStore.textAlign` (default `'center'`) and on each text drawing object.
- The modal renders a 3-button Lucide icon toggle: `AlignLeft`, `AlignCenter`, `AlignRight`.
- Passed through `onConfirm` and persisted to `playStore.drawings`.
- SVG rendering in `DrawingLayer.vue` maps to `text-anchor`: `'left'`→`'start'`, `'center'`→`'middle'`, `'right'`→`'end'`. The border stroke on `<text>` elements naturally follows the text-anchor position.

#### Auto-Return to Cursor
On both confirm and cancel, the modal closes and `drawingStore.setTool('cursor')` is called automatically.

#### Keyboard & Shortcut Isolation
- **Enter** → New line in textarea (multiline paragraphs)
- **Ctrl+Enter** / **Cmd+Enter** → Confirm / Save
- **Escape** → Cancel
- The global `Ctrl+Z` / `Ctrl+Y` shortcuts in `App.vue` are suppressed when focus is inside a `<textarea>` or `<input>`.

#### Visible-Viewport Center Calculation
```js
const computeVisiblePitchCenter = () => {
  const wrapper = wrapperRef.value; // .rugby-field-wrapper
  const svg = svgRef.value;
  const rect = wrapper.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const ctm = svg.getScreenCTM();
  const pt = new DOMPoint(centerX, centerY);
  const svgPt = pt.matrixTransform(ctm.inverse());
  return {
    x: Math.max(0, Math.min(1240, svgPt.x)),
    y: Math.max(0, Math.min(740, svgPt.y)),
  };
};
```

### DrawingLayer Pointer-Event Toggle

When `drawingStore.activeTool === 'cursor'`, the entire `DrawingLayer` `<g>` sets `pointerEvents: 'none'` so that mouse events pass through to player/ball `foreignObject` elements for drag operations. When any drawing tool is active, pointer-events revert to `'auto'` so the layer can capture mouse events for drawing.

With the `eraser` or `move` tool active, rendered shapes receive `pointer-events: visibleStroke` (and text receives `pointer-events: all`) so that thin or transparent annotations remain hoverable/clickable. Both tools share the same hover-highlight mechanism: `.eraser-target` (red) for deletion and `.move-target` (blue) for repositioning.

### Move Annotations Tool (Task 8.13)

The `move` tool lets the coach reposition any existing annotation (freehand pencil stroke, line, curve, shape, or text) without changing its style.

1. **Hover feedback:** the `shapeHoverClass` computed adds the `.move-target` class (blue stroke highlight, reduced opacity) to every annotation while the `move` tool is active, and the inline cursor switches to `grab`.
2. **Drag start (`onShapeMouseDown`):** `mousedown` on an annotation calls `e.stopPropagation()` + `e.preventDefault()`, so `RugbyField.vue` never starts a field pan (`handleMouseDown`) or player drag. The starting SVG point is captured with `getSvgPoint()` (`getScreenCTM().inverse()`), which stays accurate at any zoom/pan level.
3. **Drag movement (`handleWindowMouseMove`, window-level):** each mousemove computes the SVG delta (`dx`, `dy`) from the previous point (via the root SVG's `getScreenCTM().inverse()`) and calls `translateDrawing(drawing, dx, dy)`, which translates the correct coordinates for each drawing schema:
   - `pencil` → every `{x, y}` in `points[]`
   - `line` / `rectangle` / `circle` / `triangle` → `startX`, `startY`, `endX`, `endY`
   - `curve` → `startX`, `startY`, `endX`, `endY`, `controlX`, `controlY`
   - `text` → `x`, `y`

   The listener lives on `window` (guarded by `moveDragging`) so the drag keeps tracking when the pointer crosses a player/ball `foreignObject` (a sibling painted above the drawing layer) or briefly leaves the `<g>`; the `<g>`'s own `mouseleave` (`onLayerMouseLeave`) ignores active move drags for the same reason. The result is applied through `playStore.updateDrawing()`, so the active keyframe is auto-saved (`playbackStore.saveSnapshot()`) every frame. Cursor switches to `grabbing` while dragging.
4. **Single history snapshot:** `historyStore.saveState()` is awaited only on the first frame that produces a non-zero delta (`moveHistorySaved` guard), i.e. before the first mutation. This guarantees one clean Undo step for the whole drag and avoids no-op history entries when the user merely clicks an annotation.
5. **Release (`onMouseUp` on the `<g>` / `handleWindowMouseUp` on `window`) / tool change:** `endMoveDrag()` clears the drag state; the final position was already persisted by the per-frame `updateDrawing()` calls. No additional history snapshot is recorded on release. The window listener is a safety net for releases outside the SVG (e.g. over a sidebar).

## Keyframe Auto-Save Behavior

Keyframe state persistence follows an **auto-save on every mutation** pattern rather than requiring explicit user saves:

| Trigger | Action | Auto-save effect |
|---|---|---|
| `updateItemPosition()` | Player/ball drag within field | Updates active keyframe's positions |
| `moveItemToField()` | Drag from bench to field | Updates active keyframe's positions |
| `returnToBench()` | Double-click to bench | Updates active keyframe + saves history |
| `resetBoard()` | Reset button | Updates active keyframe + saves history |
| `addDrawing()` | New annotation created | Saves drawings array into active keyframe |
| `updateDrawing()` | Annotation modified | Saves drawings array into active keyframe |
| `removeDrawing()` | Annotation deleted | Saves drawings array into active keyframe |
| `clearDrawings()` | Clear all drawings | Saves empty drawings array into active keyframe |

The auto-save is implemented as a lazy-import call at the end of each action:
```js
const playbackStore = await this._getPlaybackStore();
await playbackStore.saveSnapshot();
```

This pattern means users never need to manually "save a keyframe" — the active keyframe always reflects the current visual state.

### Known Technical Debt

1. **Initial Sync Gap (Phase 4):** The +15 SVG-unit offset applied to the ball when linking to a player occasionally lags on the very first frame of linking. This is because `linkBallToPlayer()` sets the ball position immediately, but visual rendering may not update until the next reactive tick. To be refactored when the animation engine is revisited.

2. **Speed Options Limited (Phase 7):** The playback speed selector in `AppFooter.vue` cycles through only 3 values: `[0.5x, 1x, 2x]`, while the spec defines 5 options (0.5s, 1s, 1.5s, 2s, 3s). The current implementation uses a speed multiplier where 1x = 1000ms duration, rather than absolute duration values. The `duration` is computed in `_tick()` as `1000 / this.playbackSpeed` ms, so 2x = 500ms. This simplification works for the current needs but should align with the spec when time-based animation (using actual seconds per segment) is needed.

3. **Speed Options Limited (Phase 7):** The playback speed selector in `AppFooter.vue` cycles through only 3 values: `[0.5x, 1x, 2x]`, while the spec defines 5 options (0.5s, 1s, 1.5s, 2s, 3s). The current implementation uses a speed multiplier where 1x = 1000ms duration, rather than absolute duration values. The `duration` is computed in `_tick()` as `1000 / this.playbackSpeed` ms, so 2x = 500ms. This simplification works for the current needs but should align with the spec when time-based animation (using actual seconds per segment) is needed.

## Git Workflow
- Commit at the end of each completed TASK.
- Use conventional commit messages: `feat/chore/fix: [Phase X - Task X.Y] - description` (e.g., `chore: [Phase 1 - Task 1.4] - Optimize gitignore and update commit strategy`).
- Keep commits focused and atomic

## Code Quality
- ESLint is configured and should pass before committing
- Prettier formats code automatically
- Use JSDoc comments for complex functions
- Keep components under 200 lines when possible

### Living Documentation
- The ARCHITECTURE.md and DEVELOPMENT.md files are the Single Source of Truth.
- Whenever new core libraries are installed or structural decisions are made, these markdown files MUST be updated in the same commit.

## Notes
- All code, comments, and documentation in English
- Desktop-first approach, responsive in Phase 10
- LocalStorage for now, IndexedDB migration planned
