# UI rework plan

**Date:** 9 December 2026
**Status:** Plan only. No UI implementation in this document.
**Live page reviewed:** [https://genai-galaxy-animate.pages.dev](https://genai-galaxy-animate.pages.dev)
**Screenshot:** dashboard on a desktop browser. Dark page, four large cards (Raster, Vector, Character, Story) using emoji as icons, Settings and Help as text buttons, empty Recent Projects with a clapperboard glyph and the line "No projects yet".

This plan is a visual and interaction rework of the website that already exists. It is not a native rewrite.

## Verdict

The page in the screenshot is not ready to show as a product. It is a sparse launcher: emoji in place of icons, four unrelated card colors, and a Settings control that opens a paragraph. The studios behind it are more built than that launcher, and Raster already has a partial visual language, but they are desktop layouts. Fixed side panels, small hit targets, browser `prompt()` and `confirm()` dialogs, and no pen-aware touch behavior make an iPad session fail before the brush quality matters.

The drawing stack can stay. The shell, the icons, the touch model, and the dashboard have to change. A website already runs on Windows, Linux, Android, and Apple. Shipping a second codebase (React Native, Electron, or a PencilKit app) would not make this page usable on an iPad, and it would split the product that already reaches those operating systems through the browser.

Do not present the current site as an iPad drawing app until phase 3 below has been tried on an iPad with a Pencil. Pressure and tilt are available on the web. Squeeze, double-tap, haptics, and barrel roll are not. That limit is already written in [IPAD_AND_FINAL_BUILD.md](./IPAD_AND_FINAL_BUILD.md) and stays true after this rework.

## What is wrong

The screenshot and the source agree. Problems below are what a person hits, tied to the files that cause them.

### The front door does not look like a studio

`src/pages/Dashboard.tsx` is the page in the screenshot.

- Icons are emoji at `text-5xl` and `text-6xl` (palette, sparkles, masks, book, clapperboard). `lucide-react` is already a dependency and is used in the raster toolbar, not here.
- Settings and Help (`Dashboard.tsx` around the header buttons) open a short modal. Settings explains that data lives in the browser. There is no preference to change.
- Cards use four one-off gradients (cyan, green, purple, pink) and hover shadows. Touch has no hover, so the only pressed feedback is the browser's default.
- Empty Recent Projects is a bordered box, a glyph, and two lines. It does not offer a next action beyond the cards above it.
- Project thumbnails fall back to the same emoji when `thumbnail` is empty.
- Delete uses `window.confirm`.
- Layout is `px-8` (32px) inside `container`, with a four-column grid only at the `lg` breakpoint. That is a marketing page grid, not a workspace.

`index.html` still points the favicon at `/vite.svg`. `public/` contains that file and `public/_redirects` only.

### Four studios, four skins

`src/index.css` already defines a studio palette (`--studio-bg`, `--studio-accent`, Space Grotesk, `.tool-button`, `.studio-panel`). Raster uses some of it. The other surfaces do not.

| Surface | File | What it actually looks like |
| --- | --- | --- |
| Dashboard | `src/pages/Dashboard.tsx` | `bg-slate-950`, emoji, gradient cards |
| Raster | `src/pages/RasterStudio.tsx`, `src/components/raster/Toolbar.tsx` | Studio classes and Lucide tool icons, then emoji on Export, the timeline transport (`Timeline.tsx`), and the puppet toggle in `Toolbar.tsx` |
| Vector | `src/pages/VectorStudio.tsx`, `src/components/vector/VectorToolbar.tsx` | `bg-gray-200` / `dark:bg-gray-700` and `bg-blue-500`. Tools are unicode and emoji (pen, star, syringe), not Lucide |
| Character | `src/pages/CharacterStudio.tsx` | `bg-gray-800` header, emoji on Save, Export, and Test Live. Empty canvas state in `CharacterCanvas.tsx` is another emoji |
| Story | `src/pages/StoryBuilder.tsx` | `bg-slate-800` bar, book emoji next to the title, emoji on Save, Preview, and Export |
| Media library | `src/components/common/MediaLibrary.tsx` | White dialog (`bg-white`) on top of the dark studios |

There is no shared app shell, no shared button, and no shared dialog. Each page invents padding, color, and icon treatment.

### Desktop layout with no tablet mode

Studios are a column of header, then a row of canvas plus a fixed inspector, using `h-screen` (`100vh`).

| Panel | File | Width |
| --- | --- | --- |
| Raster layers | `src/components/raster/LayersPanel.tsx` | `w-72` (288px), always on |
| Vector properties | `src/components/vector/PropertiesPanel.tsx` | `w-64` (256px), always on |
| Character left and right | `src/pages/CharacterStudio.tsx` | two `w-80` asides (640px together) |
| Story palette and inspector | `src/components/story/NodePalette.tsx`, `NodeInspector.tsx` | `w-72` plus `w-80` (608px together) |

An 11-inch iPad in portrait is about 768 to 834 CSS pixels wide. Two 320px asides leave a sliver of canvas. Landscape is the only orientation where a desktop row can fit, and even then the canvas is what remains after the panels, the wrapped toolbar, and the timeline.

Nothing collapses. There is no bottom sheet, no single-panel mode, and no `min-width: 0` contract that prefers the canvas.

`src/index.css` sets `#root` to `width: 100vw; height: 100vh; overflow: hidden`. The dashboard is `min-h-screen` inside that. On a short iPad viewport, or once recent projects wrap, the launcher cannot scroll. `100vh` on iPad Safari is the large viewport, so the layout also sits under the browser chrome. There is no `100dvh`, no `viewport-fit=cover`, and no `env(safe-area-inset-*)` anywhere in `src/`.

`index.html` viewport is only `width=device-width, initial-scale=1.0`. There is no web app manifest, no `theme-color`, and no standalone display mode. Add to Home Screen is a bookmark in Safari chrome, which steals the height a canvas needs.

### Controls are sized and labeled for a mouse

`.tool-button` in `src/index.css` is `padding: 8px 10px` around an 18px Lucide icon. The hit area is roughly 34 by 38 CSS pixels. Apple's layout guidance asks for 44 by 44 pt, and WCAG 2.2 AAA asks for 44 by 44 CSS pixels. WCAG AA's floor is 24 pixels, which these buttons clear, and which is still small for a finger on a toolbar.

Hover styles move the button (`transform: translateY(-1px)`). That does nothing useful on touch and shifts the control under a stylus.

Story graph handles in `src/components/story/nodes/*.tsx` are `w-3 h-3` (12px). A finger cannot grab them. A Pencil might, unreliably.

Vector color chips (`VectorToolbar.tsx`) are `w-10 h-6` (40 by 24). Raster's native color input is `w-10 h-6` in `Toolbar.tsx`.

Raster's on-canvas hint (`Canvas.tsx`) tells the user to pan with middle-drag or Alt-drag and to zoom with the wheel or bracket keys. Those inputs do not exist on an iPad without a keyboard and a mouse.

Shortcuts are the real interface: Raster binds `B`, `E`, backtick, and a long list in `RasterStudio.tsx`. The buttons that mirror them are too small, and several are emoji with a `title` tooltip. Tooltips do not show on touch.

### Browser dialogs

`window.prompt` and `window.confirm` are the create, delete, and leave flows.

- New story name: `prompt('Enter story name:')` in `src/pages/StoryBuilder.tsx`. Cancel navigates away. On iPad this is the system dialog, easy to dismiss by accident, and it blocks the page.
- Raster text tool: `prompt('Enter text:')` in `src/components/raster/Canvas.tsx`.
- Delete project: `confirm` in `Dashboard.tsx`.
- Clear frame: `confirm` in `src/components/raster/Toolbar.tsx`.
- Leave story: `confirm('Save and return to dashboard?')` in `StoryBuilder.tsx`.
- More confirms in `storyStore.ts`, `PropertiesPanel.tsx`, `MediaLibrary.tsx`, and the story database panels.

The app already has `src/components/common/ToastContainer.tsx` and in-page modals (raster export, story shortcuts). New flows should use that pattern. System dialogs should not be the studio's voice.

### Pen input is only half present, and only in Raster

`src/components/raster/Canvas.tsx` listens with `onPointerDown`, `onPointerMove`, and `onPointerUp`. Pressure is stored and drawn by `src/components/raster/PressureLine.tsx` and `src/utils/pressureInput.ts`. That is the right API.

The same stage does not set `touch-action: none`. `preventDefault` on pointer down runs for middle-button and Alt-drag pan only (`Canvas.tsx`, `handlePointerDown`). A finger or Pencil can scroll the page, except `#root` is `overflow: hidden`, so the gesture is eaten and the stroke is wrong. Palm rejection (ignore `pointerType === "touch"` while a pen pointer is down) is not implemented. `tiltX` and `tiltY` are not read. Hover (`pointerType === "pen"` with no buttons) is not implemented. `getCoalescedEvents()` is not called. iPad Safari often does not supply coalesced or predicted events; Chromium does. The code should use them when they exist and not depend on them for the iPad stroke.

Vector does not use that path. `src/components/vector/VectorCanvas.tsx` binds `onMouseDown`, `onMouseMove`, and `onMouseUp`. A Pencil may still draw, because Safari synthesizes mouse events, at one width, with no pressure.

Story is the only surface that sets `touchAction: 'none'` (`src/components/story/StoryCanvas.tsx`). React Flow then owns both pan and node drag. That needs an explicit touch mode (two fingers pan, one finger acts on the tool or the node), not only the CSS property.

### Character templates are names without art

`src/data/characterTemplates.ts` lists ten templates ("Anime Girl", "Fantasy Elf", and the rest) with `layers: []`, empty skeletons, and thumbnails such as `/templates/anime-girl-casual.png`. Those files are not in `public/`. `TemplateGallery.tsx` draws a category emoji when the image fails. `PlaybackCanvas.tsx` comments that it shows a placeholder sprite until Spine assets exist, and the loading state is a clapperboard glyph plus "Initializing Pixi.js...".

The dashboard still marks Character Studio "In Development" while the other three say "Available now". Opening the studio does not match either label: the gallery looks like a catalog, and the rigs are empty. The rework should say so in the UI. It should not invent the missing art.

### What is not the problem

React, Vite, Tailwind, Konva, and Pointer Events are not why the screenshot looks unfinished. Raster's toolbar is the closest thing to a real tool rail, and the pressure utilities are the right foundation for a Pencil. The failure is that this language never became the product, and the layout never left the desktop.

## What to copy from reference products

Copy behavior and layout. Do not copy trademarks, icons, brushes, or marketing art.

### Procreate: the canvas is the product

Handbook: [Interface](https://help.procreate.com/procreate/handbook/interface-gestures/interface), [Preferences](https://help.procreate.com/procreate/handbook/actions/actions-preferences).

- Three zones only. Paint tools in one corner, document actions in the other, a slim sidebar for size, opacity, undo, and redo under the non-drawing hand.
- The sidebar can swap to the other side. Offer that. A right-handed person drawing on the right edge will cover a right-hand tool rail.
- Tap a tool once to select it. Tap the active tool again to open its options (brushes, in their app). Do not keep brush settings permanently open beside the canvas.
- Two-finger tap undoes. Pinch zooms. Two-finger drag pans. Full screen hides chrome and brings it back the same way.
- Dark chrome, low contrast against the art, so the picture is brighter than the UI.

Procreate's own sidebar sliders have been criticized for a too-small drag handle ([folio thread](https://folio.procreate.com/ideas-suggestions/27181)). Our size and opacity controls should use the full rail as the hit area, not a 14px thumb.

Pencil double-tap and squeeze in Procreate are native. They are out of scope here. See below.

### Adobe Fresco: a hold-to-modify control, and a phone layout that is not the tablet layout

[Workspace and touch shortcut](https://helpx.adobe.com/fresco/using/getting-started-with-user-interface.html), [intro](https://www.adobe.com/learn/fresco/web/intro-to-fresco), [iPhone layout](https://helpx.adobe.com/fresco/desktop/introduction/fresco-on-iphone.html).

- A vertical toolbar. Tap selects. Tap again or long-press reveals related tools. Tool options can undock and be dragged back.
- A floating touch-shortcut circle, held with the free hand, temporarily turns the brush into an eraser. Double-tap locks that mode so the user is not stuck holding one spot. Put one modifier control on the canvas, not a second toolbar.
- Two-finger tap undoes. Three-finger tap redoes. Pinch zooms and rotates. A full-screen toggle hides the chrome.
- On iPhone, Fresco does not keep the iPad toolbar. It uses a top bar, a compact tool switch, and a layer stack that can hide. Our phone layout should follow that idea: review and light edits, not the tablet desk.

### Krita: dock the panels, do not weld them on

[Navigation and dockers](https://docs.krita.org/en/user_manual/getting_started/navigation.html).

- The canvas is the center. Layers, palettes, and presets are dockers: show, hide, and dock to an edge. Save a workspace.
- A pop-up palette at the cursor (right-click on desktop, a defined gesture on a tablet) picks brush and color without a trip to the panel.
- Desktop can show more dockers. Tablet shows one.

Krita on a desktop monitor is a bad iPad layout if every docker is open. Copy the rule (panels are optional), not the default of "all panels visible".

### Concepts: pen draws, fingers navigate

[Manual](https://concepts.app/en/manual).

- Infinite canvas. Two fingers pan, pinch zoom, twist rotate.
- A tool wheel with a few slots, size, opacity, smoothing, undo, and redo. Tap the active tool again for the brush list.
- Stylus draws and finger pans, as a setting. That is the right default for this app on iPad: Pencil draws, one finger does not start a stroke while a pen is in use, two fingers pan and zoom.
- Two-finger tap undoes. Three-finger tap redoes.

Concepts ships on iOS, Android, Windows, and ChromeOS with one interaction model. That is the platform goal here, through the browser rather than four native apps.

### tldraw and Excalidraw: floating chrome on a full-bleed canvas

tldraw's own UI notes: [UI and menus](https://tldraw.dev/features/composable-primitives/ui-and-menus). A measured capture of the desktop chrome: [tldraw canvas reference](https://swipefile.design/ref/tldraw-canvas/). Excalidraw's ink math and the cost of rebuilding a whole stroke every move: [perfect-freehand](https://github.com/steveruizok/perfect-freehand), [Excalidraw stroke cost](https://github.com/excalidraw/excalidraw/issues/12620).

- The canvas is edge to edge. Toolbars, zoom, and properties are floating islands with one job each. They can hide without reflowing the document.
- Main tools sit in a bottom dock of about 40px icon buttons, with undo and redo in a smaller bar so history is not mixed into the tool list. Active tool is a filled tile, not a border-color change.
- Properties follow the selection. A shape shows stroke and fill. Empty canvas does not show a 288px inspector "just in case".
- Overflow is by priority: when the row runs out of room, low-priority tools move into a More menu. tldraw documents this as a layout system, not a set of breakpoints guessed per page.
- Menus on a coarse pointer get larger rows (around 40px). Do not use a 12px graph handle as the touch target.

Excalidraw draws variable-width ink by running pointer points through perfect-freehand and filling the outline. Long strokes get expensive if the entire outline is rebuilt on every move. If we adopt that math, cache the stable part of the stroke and recompute the tail.

### Figma: a tool rail and a properties column, on a large screen only

Figma's editor (left rail, canvas, right properties, layers) is the pattern for our desktop class. It is a poor iPad template: too many always-on columns, and the editor is still aimed at a pointer and a keyboard. Use it for the Windows, Linux, and Mac layout. Use tldraw's islands and Fresco's compact phone chrome everywhere else.

FigJam is closer to a touch canvas than the Figma design editor is. We do not need FigJam's product. We need its restraint: one tool dock, contextual properties, pinch zoom.

### Photopea: the cautionary desktop clone

[Photopea](https://www.photopea.com/) is a capable Photoshop-style editor in the browser: menu, options bar, left tool column, right docked panels, status bar. That proves a serious image editor can be a website on Windows, Linux, and Mac. It also shows what not to ship on an iPad. Many fixed panels, tiny tools, and a menu bar will not fit a tablet and will not feel like a pen app. Copy Photopea's idea that the tool and its options are separate rows. Do not copy the panel count.

### Touch, pen, safe area, and install

These are the standards behind the layout rules above.

- Pointer Events, including `pressure`, `tiltX`, `tiltY`, `pointerType`, `touch-action`, and coalesced events: [Pointer Events Level 3](https://www.w3.org/TR/pointerevents3/), [MDN Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events), [getCoalescedEvents](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/getCoalescedEvents). `touch-action: none` on the drawing surface is what stops the browser from taking the gesture for pan or zoom. The spec's drawing example uses it for that reason.
- Targets: 44 by 44 pt in Apple's layout guidance, 44 by 44 CSS pixels for WCAG 2.2 enhanced, 24 CSS pixels as the AA floor, 48 dp in Material. Use 44 on `(pointer: coarse)` and allow a denser rail on `(pointer: fine)`. [PWA touch and viewport](https://progressivewebapps.com/design/app-like-ux/), [Chrome form-factor guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/user-experience/form-factor-adaptation), [WCAG 2.2 target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- Safe area: `viewport-fit=cover`, then pad edge UI with `env(safe-area-inset-top)` and the other three insets. Same two sources as above. Do not disable pinch-zoom of the page (`user-scalable=no`). Lock gestures on the canvas with `touch-action`, not by breaking page zoom.
- Home-screen app: a manifest with `display: "standalone"`. On iPadOS that opens without Safari's toolbar. [WWDC23, What's new in web apps](https://developer.apple.com/videos/play/wwdc2023/10120/), [iOS PWA notes](https://firt.dev/notes/pwa-ios/), [web.dev PWA enhancements](https://web.dev/learn/pwa/enhancements). `apple-mobile-web-app-capable` is redundant once the manifest says standalone on current iOS. `display: fullscreen` is not what iPad uses; it falls back. Standalone plus safe-area padding is the setup.

Palm rejection is an application rule on top of whatever the OS already does: while a pointer with `pointerType === "pen"` is down, ignore `pointerType === "touch"`. Also ignore a large-radius touch that begins beside a pen. Two-finger gestures are navigation, not drawing.

## Target experience per device class

One site. The shell changes with the pointer and the viewport. Do not fork the product by operating system.

### Desktop, fine pointer

Windows, Linux, and macOS, with a mouse or trackpad. A pen tablet (Wacom, Surface Pen in a desktop browser) uses the same canvas path as the iPad Pencil.

- Persistent top bar: studio name, back to projects, undo, redo, export.
- A vertical or horizontal tool rail using the existing Lucide icons. Dense padding is acceptable. Keyboard shortcuts stay.
- One inspector on the trailing edge (layers in Raster, properties in Vector, the selected node in Story). It can hide. It is not required for the canvas to be usable.
- Raster timeline docked at the bottom, short, with transport that does not depend on emoji.
- Hover can show tool labels. Click targets may be 32px.

### Tablet with a pen, landscape first

iPad with Apple Pencil or Pencil Pro is the bar. Android tablets and Windows tablets with a stylus get the same shell, because they expose the same Pointer Events.

- Canvas gets the majority of the screen in landscape.
- Tool dock along one edge, 44px targets, scrollable if it overflows. Size and opacity as a slim rail on the opposite side from the drawing hand, switchable.
- One panel, closed by default while drawing, open as a sheet or a single column. Timeline is a filmstrip the user opens, not a block that always consumes the bottom.
- Pencil draws. Pressure changes width. Tilt can change width or opacity. Hover, when the browser sends pen moves with no buttons, previews the brush.
- One finger does not draw while a pen is down. Two fingers pan and pinch-zoom. Two-finger tap undoes.
- A modifier button on the canvas (Fresco's touch shortcut) toggles eraser for as long as it is held.
- Home-screen standalone so Safari's bars are gone. Pressure and tilt still work. Squeeze does not start working because of the manifest.

Portrait tablet uses the same tools. The inspector and the timeline become sheets. Do not leave two 320px columns on screen.

### Phone

iPhone and Android phones can open the site. They are for the dashboard, reviewing projects, scrubbing a story, and a quick sketch. They are not a four-panel animation desk.

- Dashboard is a single column of projects.
- Studios open with canvas full-bleed, a bottom tool dock, and panels as sheets.
- Story: pan with two fingers, tap a node, edit it in a sheet. Do not ask a thumb to hit a 12px handle.
- Raster on a phone can draw. Frame management can be a sheet. Do not promise onion-skin plus layers plus a timeline at once.

iPhone is realistic for review and for Story. It is not the device we lay the raster studio out for.

### Apple Pencil Pro, specifically

Available to the page, and in scope for phase 3:

- Contact, `pointerType: "pen"`, `pressure`, `tiltX`, `tiltY`.
- Hover on iPads that send it.
- Palm rejection in the app, as described above.

Not available to a page or a home-screen web app, and out of scope:

- Squeeze, double-tap on the barrel, haptics, and barrel roll (`twist` stays 0 in Safari unless WebKit turns an experimental mapping on).

A native PencilKit app is the only way to get those four. This plan does not build one. See [IPAD_AND_FINAL_BUILD.md](./IPAD_AND_FINAL_BUILD.md).

## Current stack and recommended stack

The site is already the cross-platform build. Change the smallest set of pieces that makes the studio usable in a browser, and add a home-screen manifest for iPad.

| Piece | Today | Decision |
| --- | --- | --- |
| React 19, Vite 8, TypeScript | `package.json` | Keep. UI work stays in this app. |
| React Router 7 | `src/App.tsx` | Keep. Routes are fine. `/` and `/dashboard` both render the dashboard. |
| Tailwind CSS 4 | `src/index.css` via `@tailwindcss/vite` | Keep. Stop inventing a second palette in class strings. The variables at the top of `index.css` become the only colors. |
| Studio CSS in `index.css` | Partial, Raster only | Keep and finish. This is the design system. It is not a new library. |
| `lucide-react` | Raster toolbar only | Keep. Replace emoji and unicode glyphs in chrome with these icons. |
| In-repo primitives | None shared | Add a small set: `IconButton`, `Dialog`, `Sheet`, `EmptyState`. No Material UI, Chakra, Ant Design, or similar. They fight a full-bleed canvas and add a second visual language. |
| Radix or Base UI | Not installed | Defer. Phase 1 dialogs can trap focus in a few dozen lines. Add a headless primitive later if menus need it. |
| Konva and react-konva | Raster, Vector, Character canvases | Keep for the stage: shapes, selection, transforms, layers, onion skin. |
| Ink outlines | Custom polygon in `PressureLine.tsx` | Add `perfect-freehand` for stroke outlines only. Render the polygon with the existing Konva shape. Set `simulatePressure: false` when the pointer reports real pressure. Do not replace Konva with a new scene graph. |
| WebGL brush engine | Pixi is a playback placeholder | Defer. A custom ink renderer is a new product. Excalidraw's cost problem is solved by not rebuilding the whole outline every frame, which we can do inside Konva. |
| Zustand, Dexie, Zod | Stores and local projects | Keep. This rework does not move storage. |
| React Flow (`reactflow`) | Story graph | Keep. Phase 4 adds a touch mode. Do not rewrite Story on another canvas. |
| TipTap | Story rich text | Keep. |
| MediaPipe | Character face tracking | Keep. Not a visual-system change. Pin the version if it is still floating; that is a dependency task, not a UI task. |
| Pixi and pixi-spine | `PlaybackCanvas.tsx` placeholder | Leave in place. Do not build the rework on Pixi. Do not spend the UI project importing Spine rigs. |
| Web app manifest, icons, `theme-color` | Absent | Add in phase 5. `display: "standalone"`. |
| Service worker | Absent | Defer. Home-screen install does not require offline. Add a shell cache only if we promise offline open. |
| React Native or Expo | Not used | Do not add. A native UI would not run the current Konva studios, and the website already opens on Windows, Linux, Android, and Apple. |
| Electron or Tauri | Not used | Do not add. Desktop browsers already cover Windows, Linux, and Mac. A wrapper does not help iPad, and it does not unlock Pencil squeeze. |
| Capacitor or a WKWebView shell | Not used | Defer until there is a store-distribution requirement. Wrapping this page does not enable squeeze, double-tap, haptics, or barrel roll. Those need PencilKit, which is a different app. |

Tailwind stays because the tokens and the utility classes are already how Raster is built. The work is to use one scale (space, radius, type, and a `--target-size` that is 44px under `@media (pointer: coarse)`) instead of `px-3 py-2` copied with a different palette on every page.

## Phased rework

Each phase ships on its own. Phase 1 does not restyle the studios. Phase 3 does not wait for Story and Character to be beautiful.

### Phase 1. Visual system and the dashboard

The screenshot is this phase.

- Treat `src/index.css` as the source of color, type, radius, and elevation. Map the existing `--studio-*` variables into Tailwind theme tokens so pages stop hard-coding `slate-950`, `gray-800`, and `blue-500` for the same roles.
- Add `--target-size: 32px`, and `44px` when `(pointer: coarse)`.
- Add `IconButton`, `Dialog`, and `EmptyState` under `src/components/ui/`. Icon button uses Lucide, a visible focus ring (the file already has `:focus-visible`), and an active state that does not translate the control.
- Rebuild `src/pages/Dashboard.tsx` on those pieces. Type marks for the four studios are icons, not emoji. One accent color for actions. Studio identity can be a small label, not a unique gradient theme per card.
- Recent projects: real empty state with a primary action, type shown as text plus icon, delete in a `Dialog`.
- Settings stays honest. If there is no preference yet, the control should not look like a gear that configures the app. A Help dialog can keep the current copy (local storage, how to get back from a studio).
- Replace the Vite favicon with a simple mark. Self-host Space Grotesk or fall back to the system UI stack so the first paint does not depend on Google Fonts.
- Dashboard scrolls inside the shell. Fixing `#root { overflow: hidden; height: 100vh }` is in phase 2 if the studios need it the same way; phase 1 must not trap the dashboard.

Done when the live dashboard, on a laptop and on an iPad, reads as one product: no emoji chrome, type and contrast that hold up in daylight, targets a thumb can hit, and an empty library that tells you what to do. The studios may still look like they do today. Say that in the release note so this phase is not asked to solve drawing.

### Phase 2. One app shell

- A shared frame: top bar (back, title, undo, redo, export), a slot for tools, a canvas region, and at most one inspector.
- Height is `100dvh`. Edge padding uses `max(12px, env(safe-area-inset-*))`. Viewport meta gains `viewport-fit=cover`.
- `#root` fills the dynamic viewport and does not clip the dashboard. Studios manage their own overflow inside the canvas slot.
- Below a tablet width, or in portrait, the inspector and the timeline are sheets. Landscape tablet and desktop may show one inspector.
- Put Raster on this frame first (`RasterStudio.tsx`, `LayersPanel.tsx`, `Timeline.tsx`), then Vector, Story, and Character at the layout level only. Do not redesign their tools in this phase.
- Replace `prompt` and `confirm` on the paths the shell touches: story name (`StoryBuilder.tsx`), delete project, clear frame, leave story, raster text entry (`Canvas.tsx`). Use `Dialog`.
- Toolbars that still use emoji (timeline transport, vector tools, character header, story header) switch to Lucide when that file is moved onto the shell. Vector's blue-gray buttons adopt `.tool-button`.

Done when an iPad in landscape can open Raster and see the canvas without two permanent side columns, and when creating a story does not call `prompt()`.

### Phase 3. Raster canvas for a pen

This is the iPad product test. It builds on [IPAD_AND_FINAL_BUILD.md](./IPAD_AND_FINAL_BUILD.md) and [PRESSURE_INPUT.md](./PRESSURE_INPUT.md).

- `touch-action: none` on the Konva stage container in `Canvas.tsx`.
- `preventDefault` on the pointer while a pen or a single drawing finger is down, so the page does not scroll. Keep wheel zoom on desktop.
- If a pen pointer is active, drop touch pointers (palm). Two-finger gesture pans and pinches. One finger, with no pen down, may draw or pan according to a visible setting. Default on a tablet with a pen: finger pans, pen draws. Default on a phone with no pen: finger draws, two fingers navigate.
- Read `tiltX` and `tiltY` into width or opacity. Preview on pen hover when the browser sends it.
- Call `getCoalescedEvents()` when the method exists (Chromium, some desktop browsers). If it returns nothing, use the event Safari already delivered. Do not block iPad on coalesced events.
- Run brush points through perfect-freehand (`simulatePressure: false` for real pens, velocity simulation for mouse) and fill the outline in Konva. Keep selection, shapes, fill, and text on the current nodes.
- Recompute the tail of an in-progress stroke, not the entire outline, once strokes get long.
- On-canvas hint text must describe the gesture that exists on that device. Hide "middle-drag" and "Alt-drag" on a coarse pointer.
- A hold-to-erase control on the canvas, reachable by the non-drawing hand.

Done when an iPad, landscape, Safari or a home-screen icon, can draw a pressure-varying stroke with Pencil Pro, rest a palm on the glass without a second mark, pan with two fingers, and not scroll the page. Verify on the device. A desktop browser cannot sign this phase off.

### Phase 4. The other studios

- Vector: move `VectorCanvas.tsx` from mouse events to the same pointer path. Do not pretend a mouse has pressure. Shapes stay in Konva.
- Story: two-finger pan, pinch zoom, tap to select, edit in the inspector sheet. Enlarge connector hit areas even if the drawn handle stays small. Remove the remaining emoji in `StoryBuilder.tsx`, `StoryPreview.tsx`, and the export modal.
- Character: one column of tools, canvas, and a single panel. `TemplateGallery.tsx` must not present missing PNGs and empty `layers` arrays as a finished cast. Empty state copy should say the rig has no artwork yet. Leave Pixi as the placeholder it already is.
- Media library: same dialog surface as the rest of the app, not a white window.

Done when Vector can be drawn on with a Pencil, Story can be edited without a mouse, and Character does not advertise art it does not contain.

### Phase 5. Home-screen install

- `manifest.webmanifest` with name, short name, `display: "standalone"`, `background_color` and `theme_color` from `--studio-bg`, and icons at the sizes Apple and Android actually use.
- Link it from `index.html`. Set `<meta name="theme-color">`.
- Confirm on an iPad: Add to Home Screen opens without Safari's toolbar, safe areas keep the tool dock clear of the home indicator, and a Pencil stroke still reports pressure. Standalone does not add squeeze or haptics.
- No service worker in this phase unless offline open is an explicit requirement.

Done when the iPad home-screen icon is the way we ask someone to try the studio.

## Out of scope

- Apple Pencil squeeze, barrel double-tap, haptics, and barrel roll. Native only. Do not promise them on the site or in the manifest.
- A React Native app, an Electron or Tauri shell, or a PencilKit client.
- Accounts, sign-in, cloud sync, collaboration, and paid tiers. Projects stay in the browser (local storage and IndexedDB), which is what Settings already tells people.
- New character illustration, Spine rigs, and a real puppet library. The UI may stop pretending they exist. Producing them is a content project.
- Replacing Konva, React Flow, or TipTap.
- Offline editing, push notifications, and a custom ink WebGL engine.
- Rewriting Raster's brush engine before the shell and `touch-action` fix are in. A better outline on a page that scrolls under the Pencil is still unusable.

## How to know the rework worked

A person who only saw the current dashboard should be able to do all of this without a keyboard:

1. Open the site on an iPad in landscape, add it to the Home Screen, and recognize it as one product.
2. Create a raster project from the dashboard without an emoji being the icon.
3. Draw with Pencil Pro. Line width follows pressure. A resting palm does not draw. Two fingers move the canvas. The page does not scroll.
4. Open layers from a sheet, not from a column that ate the canvas.
5. Start a story by typing its name in the app's own dialog.
6. On a Windows, Linux, or Mac browser, the same build still shows a tool rail, shortcuts, and an inspector.

Until step 3 has been done on an iPad, the studio is not ready to show as a pen app. The dashboard in the screenshot is not ready to show even before that.
