# Project Kanban

## PHASE 1: Initial Project Setup - COMPLETED
- [x] 1.1 - Create Vue.js 3 project with Vite
- [x] 1.2 - Configure folder structure and base components
- [x] 1.3 - Install necessary dependencies (if applicable)
- [x] 1.4 - Configure Git and initialize repository
- [x] 1.5 - Create basic application layout (header, panels, footer)
- [x] 1.6 - Implement collapsible panel system (bench and timeline)

## PHASE 2: Rugby Field Canvas - COMPLETED
- [x] 2.1 - Create Canvas component for the field
- [x] 2.2 - Implement drawing of regulation rugby field lines
- [x] 2.3 - Maintain 100x70 proportion (responsive)
- [x] 2.4 - Implement Zoom system (in/out) with controls
- [x] 2.5 - Implement pan/drag of the field when zoomed
- [x] 2.6 - Add visual indicators (coordinates, optional grid)

## PHASE 3: Player and Ball System - COMPLETED
- [x] 3.1 - Create Player component (circle with number)
- [x] 3.2 - Create Ball component (oval)
- [x] 3.3 - Implement bench with 30 players (15 per team) + ball
- [x] 3.4 - Implement drag & drop from bench to field
- [x] 3.5 - Implement drag & drop within the field - COMPLETED
- [x] 3.6 - Implement return to bench (double-click and drag)
- [x] 3.7 - Implement restriction: one player per number on field
- [x] 3.8 - Implement Reset button (return all to bench)
- [x] 3.9 - Create color pickers for teams A and B
- [x] 3.10 - Ball always starts at the center of the field

## PHASE 4: Ball-Player Linking System - COMPLETED
- [x] 4.1 - Implement ball-player proximity detection
- [x] 4.2 - Implement visual highlight when ball is near a player
- [x] 4.3 - Implement automatic linking when dropping ball nearby
- [x] 4.4 - Implement linked ball visual indicator (dashed line/icon)
- [x] 4.5 - Implement joint ball-player movement when linked (Note: Functionally working, but minor visual sync lag/gap on initial link is identified as technical debt)
- [x] 4.6 - Implement unlinking when dragging ball away from player

## PHASE 5: Keyframe System - COMPLETED
- [x] 5.1 - Create data structure for keyframes
- [x] 5.2 - Implement [+ Keyframe] button to save current state
- [x] 5.3 - Save positions of all elements (30 players + ball)
- [x] 5.4 - Create timeline component (footer)
- [x] 5.5 - Display keyframes as visual blocks in the timeline
- [x] 5.6 - Implement navigation: click keyframe to load
- [x] 5.7 - Implement previous/next keyframe buttons
- [x] 5.8 - Implement editing of existing keyframe (via auto-save on drag end)
- [x] 5.9 - Implement keyframe deletion
- [x] 5.10 - Implement drag & drop to reorder keyframes
- [x] 5.11 - Implement horizontal scroll in timeline

## FASE 6: History Manager (Undo/Redo System) - COMPLETED
- [x] 6.1 - Create `src/stores/historyStore.js`: Implement a Pinia store with `past` and `future` stacks to manage state snapshots.
- [x] 6.2 - State Serialization Logic: Create a helper to capture a lightweight snapshot of both `playStore` and `playbackStore`.
- [x] 6.3 - Action Capture Middleware: Implement logic to trigger `saveToHistory()` on critical actions:
    * `onDragEnd` in the field (players/ball).
    * Keyframe creation, deletion, or reordering.
- [x] 6.4 - Configuration & Limits: Set a default history limit of 20 actions (configurable).
- [x] 6.5 - Undo/Redo Operations: Implement core logic to pop states from stacks and overwrite current stores (Option B strategy).
- [x] 6.6 - UI Implementation: Add Undo/Redo buttons to `AppHeader.vue` and implement global keyboard shortcuts (`Ctrl+Z`, `Ctrl+Y` / `Ctrl+Shift+Z`).

## PHASE 7: Animation and Playback System - COMPLETED
- [x] 7.1 - Implement position interpolation between keyframes
- [x] 7.2 - Create playback controls (play/pause/stop)
- [x] 7.3 - Implement navigation buttons (first/last frame)
- [x] 7.4 - Implement loop/automatic repeat
- [x] 7.5 - Create speed selector (0.5s, 1s, 1.5s, 2s, 3s)
- [x] 7.6 - Implement playback from current keyframe
- [x] 7.7 - Implement playback from the beginning
- [x] 7.8 - Implement manual frame-by-frame navigation
- [x] 7.9 - Synchronize playhead with playback

## PHASE 8: Annotation Tools - COMPLETED
- [x] 8.1 - Create tools panel in left sidebar - COMPLETED
- [x] 8.2 - Implement custom Arrow tool - COMPLETED
- [x] 8.3 - Implement free Line tool - COMPLETED
- [x] 8.4 - Implement Text/Label tool - COMPLETED
- [x] 8.5 - Implement Marker/Cone tool - COMPLETED
- [x] 8.6 - Create dynamic configuration panel per tool - COMPLETED
- [x] 8.7 - Implement configuration: customizable color - COMPLETED
- [x] 8.8 - Implement configuration: adjustable thickness - COMPLETED
- [x] 8.9 - Implement configuration: line style (solid/dashed) - COMPLETED
- [x] 8.10 - Implement configuration: font size (text) - COMPLETED
- [x] 8.11 - Implement configuration: marker types
- [x] 8.12 - Save annotations in keyframes
- [x] 8.13 - Implement dedicated Move Annotations tool with hover highlight to drag/reposition drawings and text
- [x] 8.14 - Annotations remain static (not animated)
- [x] 8.15 - Redesign Text Editor as an Instagram Stories-style centered modal over the pitch area (reusing existing Font Size, Shadow, Border, and Color controls, inserting at visible pitch center, auto-returning to cursor, and reopening when editing existing text)
- [x] 8.16 - Unify collapsible panel toggle buttons on the outer edge of all sidebars and make LeftSidebar (Tools) collapsible
- [x] 8.17 - Add tabbed Layers panel (Bench | Layers) in RightSidebar listing active-frame drawings and on-field players with hover highlight, quick delete/bench removal, and z-index layer reordering for drawings

## PHASE 9: Movement Trajectories
- [ ] 9.1 - Create toggle to show/hide trajectories
- [ ] 9.2 - Calculate trajectories between consecutive keyframes
- [ ] 9.3 - Draw dashed lines with directional arrows
- [ ] 9.4 - Apply color per element (player or ball)
- [ ] 9.5 - Implement medium line thickness
- [ ] 9.6 - Update trajectories when keyframes are modified

## PHASE 10: Play Management (LocalStorage)
- [ ] 10.1 - Create JSON data structure for plays
- [ ] 10.2 - Implement save to LocalStorage
- [ ] 10.3 - Implement load from LocalStorage
- [ ] 10.4 - Create saved plays dropdown
- [ ] 10.5 - Implement "New Play" function
- [ ] 10.6 - Implement "Save Play" function (with name)
- [ ] 10.7 - Implement "Load Play" function
- [ ] 10.8 - Implement "Export" function (download JSON)
- [ ] 10.9 - Implement "Import" function (upload JSON)
- [ ] 10.10 - Imported data validation
- [ ] 10.11 - Error handling and edge cases

## PHASE 11: Polish and Optimization
- [ ] 11.1 - Implement visual playhead (current position indicator)
- [ ] 11.2 - Implement visual feedback on all interactions
- [ ] 11.3 - Add smooth UI transitions/animations
- [ ] 11.4 - Optimize canvas performance
- [ ] 11.5 - Implement loading states
- [ ] 11.6 - Add confirmation messages (delete, reset, etc.)
- [ ] 11.7 - Implement useful keyboard shortcuts
- [ ] 11.8 - Form and field validations
- [ ] 11.9 - Final responsive design (mobile, tablet, desktop)
- [ ] 11.10 - Manual testing of complete workflows
- [ ] 11.11 - Polish tool, pan, and hover cursors across OS/Linux themes using consistent custom SVG data-URI cursors
- [ ] 11.12 - Render live visual mini-board preview (SVG thumbnail) inside each TimelineKeyframe card so users can visually identify formations at a glance
