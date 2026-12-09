# Mac audit — Animate.GenaiGalaxy

**Date:** 9 December 2026  
**Machine:** Apple silicon Mac, macOS 27.2.1, Node v26.8.2, npm 11.19.1  
**Repo:** cloned to `~/Developer/Animate.GenaiGalaxy` from `TheSeeker713/Animate.GenaiGalaxy` (`main`)  
**Browser used:** Cursor’s Chromium tab against `http://127.0.0.1:5173`, plus Playwright Chromium against the production preview. Safari was not exercised.

This app runs on this Mac. Nothing in install, lint, unit tests, the production build, or basic studio use required a source change. The failures below are product bugs, not Mac incompatibilities.

## Toolchain

| Check | Result |
| --- | --- |
| `npm ci` | Passed. 522 packages. `esbuild` 0.27.4 runs. npm warned that `esbuild` and `fsevents` install scripts are not on the allow-list; the binary was still present and Vite built. |
| `npm run lint` | Passed with 15 warnings, 0 errors (hooks deps, unused story DB args). |
| `npm run test` | 8/8 Vitest tests passed. |
| `npm run build` | Passed on Node 26. `tsc` and Vite 8.0.1. One Node deprecation: `module.register()` is deprecated; use `module.registerHooks()`. CI still pins Node 22. |
| `npm run test:e2e` | 2/2 passed after the Playwright browsers were on disk. |

`npx playwright install chromium` stalled on this Mac. Node’s unzipper sat idle in `kevent` after the Chrome zip finished downloading, with only a few dozen files written. Extracting that zip with `ditto`, and downloading `chrome-headless-shell` the same way, let `npm run test:e2e` pass (dashboard loads; dismissing the story-name prompt returns to the dashboard). Headless Playwright looks for `chromium_headless_shell-1208`, not the full Chrome for Testing build.

Dev server for manual checks: `npm run dev -- --host 127.0.0.1 --port 5173`.

## What works

**Dashboard.** Create cards for all four studios render. Recent projects list raster, vector, and character entries after they are created. Settings and Help open as in-page notes, not real settings.

**Raster Studio.** Creating a 1920×1080, 24 fps project opens the studio. A brush stroke painted on the artboard (black pixels increased). Adding a frame enabled the previous-frame control and showed Frame 1 and Frame 2. After a reload, both frames and the stroke were still there (`localStorage` key `animate-project-<id>`). GIF export downloaded `animation-2026-12-09T23-02-37.gif`. Tools present in the UI: brush, eraser, select, transform, rectangle, ellipse, line, text, fill, eyedropper, onion skin, layers with blend modes, playback.

**Vector Studio.** Creating a project opens the studio. A rectangle drag produced a path, and Export SVG downloaded a file whose body is a 340×220 `<rect>` with a black stroke. Pen, ellipse, polygon, star, text, grid, and snap controls are in the toolbar.

**Character Studio.** `/character/new` opens a gallery of 10 templates (not the 50+ in the master plan). Choosing Chibi loaded a canvas, properties, morphs, undo/redo, and Save / Export / Test Live. Save wrote `character-char-1796857413945-Otqly0dl` into IndexedDB (`keyval-store`) and added a dashboard card. Export modal code offers PNG, a GIF of the current pose, and Spine JSON. Playback mode is a Pixi.js placeholder sprite, not a loaded Spine skeleton (`PlaybackCanvas.tsx`). `pixi-spine` is a dependency and is not imported.

**Story Builder.** Naming a story creates a graph with a Start node and navigates to `/story/<id>`. Adding Dialogue puts a second node on the canvas. After the 2-second autosave, a full reload restored Start and Dialogue. IndexedDB database `StoryBuilderDB` is created. Local AI controls are present and stay idle unless `VITE_LOCAL_AI_URL` is set. There is no `.env` in the repo.

**Webcam path.** Clicking Enable Webcam called `getUserMedia`. This automated browser returned `NotAllowedError: Permission denied`, and the button stayed “Enable Webcam”. The handler exists and fails closed. A real camera on this Mac was not confirmed.

## What does not work, or works only inside one session

**Saved characters do not reopen.** Save prefers IndexedDB and only falls back to `localStorage` when that write fails. Open does the opposite: [`CharacterStudio.tsx`](../src/pages/CharacterStudio.tsx) reads `localStorage` key `character-${characterId}` and, if that is missing, shows “No Character Loaded”. Confirmed by opening `/character/char-1796857413945-Otqly0dl` after a successful save. The URL also stays on `/character/new` after save, so refresh of that tab does not know the id. `loadFromIndexedDB` in [`storageManager.ts`](../src/utils/storageManager.ts) is never called from the page.

**Every vector project shares one canvas.** [`vectorStore.ts`](../src/store/vectorStore.ts) persists under the single key `genai-galaxy-vector`. [`VectorStudio.tsx`](../src/pages/VectorStudio.tsx) only checks that the project id exists, then shows that shared store. A second vector project will show the first project’s shapes.

**New stories log “Story not found”, then throw.** Creating a story navigates to its id immediately. The route effect then calls `loadStory` before the IndexedDB write is visible, which logged `Story not found: story-EeODGtmrgQz9_58e7op_W`. About 500 ms later, debounced history in [`storyStore.ts`](../src/store/storyStore.ts) (`throttledAddToHistory` → `addHistoryEntry`) threw `TypeError: Cannot perform 'get' on a proxy that has been revoked`. Immer drafts cannot be reused after the producer finishes; lodash `throttle` calls `addHistoryEntry` later with the dead draft. The story still autosaved and survived reload, so this is a console error on create, not data loss. React Flow also warns that `nodeTypes` / `edgeTypes` are recreated each render.

**Story media URLs are tab-scoped.** [`mediaManager.ts`](../src/utils/mediaManager.ts) stores `URL.createObjectURL` results. Those `blob:` URLs die when the document is discarded. Uploaded images will not come back after a reload unless something else writes bytes into IndexedDB.

**Character face tracking needs the network.** The JS bundle includes `vision_bundle` (~148 KB gzip 44 KB). WASM is loaded from `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm` and the face model from `https://storage.googleapis.com/mediapipe-models/.../face_landmarker.task`. The same URLs are hardcoded in [`mediaPipeSingleton.ts`](../src/utils/mediaPipeSingleton.ts), [`faceTracker.ts`](../src/utils/faceTracker.ts), and [`WebcamPuppet.tsx`](../src/components/WebcamPuppet.tsx). `@latest` is not pinned. Offline, and on a locked-down iPad, tracking will not start.

**Raster pressure is unused with a mouse.** That is correct. [`pressureInput.ts`](../src/utils/pressureInput.ts) keeps mouse strokes at constant width. This Mac has no stylus, so variable width was not hardware-tested. Vector drawing uses `onMouseDown` / `onMouseMove` / `onMouseUp` only ([`VectorCanvas.tsx`](../src/components/vector/VectorCanvas.tsx)), so a pen’s pressure never reaches vector strokes.

**Docs disagree with the app.** [`MASTER_PLAN.md`](./MASTER_PLAN.md) (10 February 2026) still says Story Builder is starting. The README and the running app have a story MVP. The README tech stack says both Vite 8 and, at the bottom, Vite 7. [`DEPLOY.md`](./DEPLOY.md) targets `animate.genaigalaxy.com`. The README says MIT; there is no `LICENSE` file.

## Fix now vs later

No source edit was required to install or use the studios on this Mac. The next code changes, in the order they block real use:

1. Load characters from IndexedDB (and navigate to `/character/<id>` on save).
2. Stop the story history throttle from touching an Immer draft after the producer returns, and don’t call `loadStory` for an id that `newStory` just created but has not finished writing.
3. Give each vector project its own persisted document, keyed by project id.
4. Store story media bytes in IndexedDB, not `blob:` URLs.
5. Pin the MediaPipe WASM and model, and ship them with the app if iPad offline use matters.
6. Add `public/_redirects` with `/* /index.html 200` before any Cloudflare Pages deploy. Without it, `/raster/:id`, `/vector/:id`, `/character/:id`, and `/story/:id` 404 on a refresh.
7. Add a `LICENSE` file if the MIT claim is intentional.

## Security

This is a static client. There is no account system and no server in this repo. Projects live in `localStorage` and IndexedDB on that one browser profile. Clearing site data, or switching device, loses the work. That is the main data risk.

**Story HTML is rendered without the sanitizer.** [`sanitizeHtml`](../src/utils/validators.ts) allows only `b`, `i`, `em`, `strong`, and `br`, and tests cover `sanitizeText`. Story preview and the choice inspector do not use it. They set `dangerouslySetInnerHTML` from [`tiptapToHTML`](../src/utils/tiptapConverter.ts) output:

- [`StoryPreview.tsx`](../src/components/story/StoryPreview.tsx) renders dialogue and choice HTML.
- [`ChoiceNodeInspector.tsx`](../src/components/story/inspectors/ChoiceNodeInspector.tsx) renders `choice.textHTML || choice.text`.
- [`storyPlayer.ts`](../src/utils/storyPlayer.ts) assigns `innerHTML` for both the HTML path and the plain-text path (plain text is concatenated, not escaped).
- [`storyExporter.ts`](../src/utils/storyExporter.ts) embeds the same HTML in the exported player.

`tiptapToHTML` escapes text nodes, then interpolates `mark.attrs.color` into `style="color: …"` and `node.attrs.level` into `<h${level}>` with no check. A story JSON file (or a crafted TipTap mark) with a color of `red"><img src=x onerror=alert(1)>` or a heading level that is not 1–6 breaks out of the markup. TipTap’s own editor is a second path: `prosemirror-view` has a published paste XSS advisory, and TipTap is how story text is edited. Treat imported stories as untrusted and run the HTML through `sanitizeHtml` (or an expanded allow-list that still drops event handlers and URLs) before `innerHTML`.

**Local AI sends story text wherever the build points.** [`localAiClient.ts`](../src/utils/localAiClient.ts) POSTs dialogue and premise to `${VITE_LOCAL_AI_URL}/v1/chat/completions` with no auth header and no host allow-list. Fine for `http://127.0.0.1:11434`. Unsafe if a hosted build sets that variable to a third-party URL: the value is compiled into the public JS, and every visitor’s story text goes there.

**MediaPipe supply chain.** Unpinned `@latest` on jsDelivr means a republished package can change the WASM this app executes. Pin a version and, for production, vendor the files.

**Uploads.** Images are limited to 10 MB and to JPEG, PNG, WebP, GIF, MP4, and WebM, checked via `file.type` (the browser’s declared type, not the bytes). They stay local. There is no server to store them.

**`npm audit` (9 December 2026): 34 issues (3 critical, 19 high, 11 moderate, 1 low).** Most are dev-server or Windows-only and do not ship to visitors:

- Critical `vitest` / `tinypool`: arbitrary file read and a prototype-pollution gadget if the Vitest UI server is exposed. Do not run `vitest --ui` on a public interface. Not in the production bundle.
- Critical `cross-spawn`: Windows command injection. Not the production path.
- High `vite`, `ws`, `postcss`, `esbuild`-adjacent tooling: dev-server path traversal and file reads. Do not expose `npm run dev` beyond localhost.
- High `dompurify`: the installed 3.3.x line has published bypasses (`FORBID_TAGS` with a function `ADD_TAGS`, `SAFE_FOR_TEMPLATES`, prototype issues). This app’s config is a small allow-list and does not use those modes, and the preview path above skips DOMPurify entirely. Upgrade DOMPurify when a patched release is out, and actually call it on every HTML sink.
- High `prosemirror-view` and `@tiptap/core`: paste XSS and markdown ReDoS. Real for the story editor. Upgrade TipTap’s ProseMirror stack.
- High `lodash-es`: `_.template` code injection and prototype pollution in `_.unset` / `_.omit`. This app uses `debounce` / `throttle`, not those functions. Still worth upgrading so a later import cannot pick up the bad paths.
- High `react-router`: the serious advisories are the server RSC / turbo-stream decoder. This app only uses `BrowserRouter` in the browser. The client router is not that server decoder. Don’t add the unstable RSC APIs.
- High `zod`: memory blow-up on huge constrained collections. Story node schema is small; don’t feed it unbounded imported arrays without a size cap (there is already `enforceLimit` for some lists).
- High `nanoid`: infinite loop if a custom generator is called with a negative size. Call sites use the default.

No secrets are in the repo. `.env` and `*.local` are gitignored. `wrangler.toml` has no account id or tokens.

## Production bundle (for later iPad and hosting notes)

Largest chunks from `npm run build`:

| Chunk | Size | Gzip |
| --- | --- | --- |
| `pixi` | 835 KB | 238 KB |
| `StoryBuilder` | 766 KB | 232 KB |
| `ReactKonva` | 306 KB | 93 KB |
| `projectStore` | 263 KB | 84 KB |
| `index` | 193 KB | 61 KB |
| `CharacterStudio` | 150 KB | 36 KB |
| `vision_bundle` | 148 KB | 44 KB |
| `RasterStudio` | 75 KB | 21 KB |

Pixi is loaded only when playback mode runs. Story is one lazy route and is still a quarter-megabyte gzipped before images. MediaPipe weights are extra and come from Google at runtime.
