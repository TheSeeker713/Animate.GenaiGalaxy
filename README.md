# GenAI Galaxy Animate

Browser-based creative suite for raster animation, vector graphics, character editing, and interactive story graphs. Projects run entirely in the client; data is stored in the browser (`localStorage` and IndexedDB).

**Repository:** [github.com/TheSeeker713/Animate.GenaiGalaxy](https://github.com/TheSeeker713/Animate.GenaiGalaxy)

## Live preview

Production build (Cloudflare Pages): [https://genai-galaxy-animate.pages.dev](https://genai-galaxy-animate.pages.dev)

A custom domain (`studio.genaigalaxy.com`) is planned; DNS is not pointed at Cloudflare yet, so use the Pages URL above.

## Studios

The dashboard creates and opens projects for four studio types. Routes are client-rendered from `app/page.tsx` and `app/[[...slug]]/page.tsx`.

| Studio | Route | Status (verified Dec 2026) |
|--------|--------|----------------------------|
| **Raster** | `/raster/:projectId` (onboarding at `/raster`) | Frame-by-frame drawing on a React Three Fiber viewport (Three.js WebGPU, WebGL 2 when WebGPU is unavailable). Timeline, onion skin, layers, playback, GIF and PNG export. Stylus pressure and tilt via Pointer Events on brush and eraser; mice use constant width. |
| **Vector** | `/vector/:projectId` | Shapes, pen polyline paths, grid/snap, single-frame SVG export. Each project keeps its own canvas. |
| **Character** | `/character/:projectId`, gallery at `/character/new` | Ten placeholder templates (emoji thumbnails, minimal layer content). Morph/bones UI, webcam panel, PNG and Spine-style JSON export. Face tracking loads MediaPipe from the network; puppeteering is partial, not a finished production pipeline. Saving a character stores it in IndexedDB and reopening that project loads it back. |
| **Story** | `/story/:projectId` | Branching graph (React Flow), node inspectors, asset search, preview, Dexie persistence. Optional local OpenAI-compatible assistant when `NEXT_PUBLIC_LOCAL_AI_URL` is set at build time. |

## Requirements

- **Node.js** 22 LTS (matches CI) or newer; Node 26 builds locally per [docs/MAC_AUDIT.md](docs/MAC_AUDIT.md)
- **npm** (lockfile present; use `npm ci` in CI)

## Install and scripts

```bash
npm install          # or npm ci
npm run dev          # Next.js dev server (default http://localhost:3000)
npm run build        # next build → out/
npm run preview      # serve the static export locally (http://127.0.0.1:4173)
npm run lint         # ESLint on src/ and app/
npm run test         # Vitest unit tests
npm run test:e2e     # Playwright (run npm run build first; install Chromium via npx playwright install chromium)
```

Continuous integration runs on **GitHub Actions** (lint, unit tests, build, Playwright smoke) on pushes and pull requests to `main`.

## Architecture (brief)

- **UI:** React 19.2, Next.js 16, Tailwind CSS 4, Lucide icons
- **Raster viewport:** React Three Fiber 10 and Three.js. The default renderer is `WebGPURenderer`, which uses WebGL 2 when WebGPU is not available. Vector and character canvases still use Konva until those studios move onto the same viewport. Pixi.js remains the character playback placeholder.
- **Story graph:** React Flow; rich text via TipTap
- **State:** Zustand (with persist where applicable); Immer in story history
- **Storage:** Dexie (stories, character payloads); project index and raster data in `localStorage`
- **Vision:** `@mediapipe/tasks-vision` for webcam face landmarks (CDN-fetched WASM and models)
- **Build:** Next.js static export, TypeScript 5.9. React is pinned to 19.2.9 so it stays inside the React Three Fiber 10 peer range.

```
app/                 Next.js routes (dashboard and client catch-all)
src/
├── studio/          client route shell
├── screens/         Dashboard, RasterStudio, VectorStudio, CharacterStudio, StoryBuilder
├── components/      raster/, vector/, character/, story/, viewport/, ui/
├── store/           project, animation, vector, character, story stores
└── utils/           exporters, storyDb, pressureInput, mediaPipe helpers
```

## Browser notes

- **Recommended:** Recent Chromium (Chrome or Edge) so the raster viewport can use WebGPU. Other browsers get the automatic WebGL 2 fallback. Pointer Event pressure works on the raster brush and eraser.
- **Safari / Firefox:** Supported for general use; iPad Safari exposes pen pressure on raster; vector drawing uses mouse events only today.
- **Data:** Clearing site data or switching browsers/devices does not sync projects; there is no account backend in this repository.
- **Offline:** Character face tracking requires network access to load MediaPipe assets unless those URLs are vendored later.

For stylus behavior, hosting constraints, and iPad limits, see [docs/IPAD_AND_FINAL_BUILD.md](docs/IPAD_AND_FINAL_BUILD.md).

## Documentation

| Document | Purpose |
|----------|---------|
| [docs/MAC_AUDIT.md](docs/MAC_AUDIT.md) | Install/build verification, what works, known bugs |
| [docs/IPAD_AND_FINAL_BUILD.md](docs/IPAD_AND_FINAL_BUILD.md) | Apple Pencil, Safari, and hosting notes |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Cloudflare Pages deployment |
| [docs/QA_CHECKLIST.md](docs/QA_CHECKLIST.md) | Manual QA after routing, stores, or canvas changes |
| [docs/README.md](docs/README.md) | Index of additional product and technical docs |

## Contributing

Issues and pull requests are welcome. Before opening a PR, run `npm run lint` and `npm run test`. For substantive UI or routing changes, follow [docs/QA_CHECKLIST.md](docs/QA_CHECKLIST.md).

## License

This project is licensed under the [MIT License](LICENSE). Anyone may use, copy, modify, and sell the code or a changed version of it, including in a commercial product. Copies and substantial portions must keep the copyright notice and license text.

SPDX identifier: `MIT`

---

GenAI Galaxy