# iPad, Apple Pencil Pro, and the final build

**Date:** 9 December 2026  
**Companion:** [MAC_AUDIT.md](./MAC_AUDIT.md)

The Mac app is a desktop studio that happens to be a website. It can run in iPad Safari. It is not an iPad drawing app yet, and a website cannot be a full Apple Pencil Pro citizen. Hosting at `studio.genaigalaxy.com` is blocked on DNS, not on the Vite build.

## What a website can see from Apple Pencil Pro

iPad Safari speaks the Pointer Events API. For a Pencil that is touching the glass, a page can read:

| Signal | Web API | In this repo today |
| --- | --- | --- |
| Tip contact vs finger vs mouse | `pointerType` `"pen"` / `"touch"` / `"mouse"` | Raster only, via [`pressureInput.ts`](../src/utils/pressureInput.ts) |
| Pressure, 0 to 1 | `PointerEvent.pressure` | Raster brush and eraser. Stored on the stroke and drawn by [`PressureLine.tsx`](../src/components/raster/PressureLine.tsx). Not hardware-tested here (no stylus on this Mac). |
| Tilt | `tiltX`, `tiltY` (−90 to 90) | Not read. Listed as future work in [`PRESSURE_INPUT.md`](./PRESSURE_INPUT.md). |
| Hover (tip above the glass, Pencil Pro and some Pencil 2 iPads) | `pointermove` with `pointerType: "pen"` and no buttons | Not implemented. |
| Palm rejection while the pen is down | App rule: ignore `touch` while a `pen` pointer is active | Not implemented. The raster stage does not set `touch-action: none`. Story’s React Flow pane does (`StoryCanvas.tsx`). |
| High-rate samples | `getCoalescedEvents()` | Not used. iPad Safari does not provide coalesced or predicted events; Chromium does. Strokes on iPad will be the events Safari delivers (often 120 Hz on recent iPads) with no extra samples. |

These Pencil Pro features are not available to any web page, including a home-screen PWA, as of late 2026 WebKit behavior:

- Squeeze
- Double-tap
- Haptics
- Barrel roll as `PointerEvent.twist`

WebKit merged an experimental mapping from the Pencil’s roll angle to `twist` in September 2025 and left it off by default. Pages still see `twist === 0` in Safari. A native UIKit or PencilKit app is the only way to get squeeze, double-tap, haptics, and reliable barrel roll. Do not promise those on `studio.genaigalaxy.com`.

Safari on macOS is a different story from Safari on iPad: a pen attached to the Mac often does not pass pressure, tilt, or twist into Mac Safari. Chrome on this Mac is the desktop browser to use if a tablet is plugged in. iPad testing has to happen on the iPad.

Vector Studio will not see pressure even after an iPad test. It listens with mouse events only:

```713:715:src/components/vector/VectorCanvas.tsx
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
```

Safari may synthesize mouse events from the Pencil, so shapes can still be drawn, at one width.

## What will feel broken on an iPad before any new work

The layout is a desktop studio: `px-8` pages, side inspectors, a timeline, and keyboard shortcuts (`B`, `E`, backtick, `?`). There is no `100dvh`, no `viewport-fit=cover`, no `theme-color`, no web app manifest, and no `apple-mobile-web-app-capable` in [`index.html`](../index.html). The viewport meta is only `width=device-width, initial-scale=1.0`.

Expected on a first iPad visit, before layout work:

- The raster canvas can scroll the page under the finger or Pencil because the stage does not lock `touch-action` or call `preventDefault` on touch panning. Pointer handlers do `preventDefault` only for middle-click and Alt-drag pan.
- Side panels and the timeline will not fit a portrait iPad. Landscape with a keyboard is the only plausible desktop-like layout.
- Story’s infinite canvas already sets `touchAction: 'none'`, and React Flow will fight the browser for pan versus node drag. That needs a real touch pass, not just the CSS property.
- Character webcam needs a user gesture and HTTPS (or localhost). A parked HTTP host will not get a camera. Face tracking then downloads WASM and a model (see the audit). An iPad on a weak network will sit on “initializing”.
- `prompt()` and `confirm()` for new stories and “back to dashboard” are clumsy on iPad and were already a race on the Mac (see the audit).
- There is no PWA, so Add to Home Screen is a Safari bookmark, not an installed app. That is still the right delivery for Pencil pressure. A native wrapper does not unlock squeeze unless the shell is actually native PencilKit.

## Final-build sequence

Do these in order. Each one is usable without the later ones. The Mac audit’s data bugs (character reopen, shared vector document, story history crash, `blob:` media) should land before iPad polish, or iPad testing will chase storage bugs.

1. **Make the four studios tell the truth on one machine.** IndexedDB load for characters, per-project vector documents, story create without the revoked-proxy error, media bytes in IndexedDB. Pin MediaPipe instead of `@latest`.
2. **Raster on iPad.** `touch-action: none` on the stage, `preventDefault` on pen and one-finger touch while drawing, ignore palm `touch` while a pen is down, read `tiltX` / `tiltY` into stroke width or opacity, hover preview when `buttons === 0` and `pointerType === "pen"`. Keep using Pointer Events. Do not wait for `getCoalescedEvents` on Safari; optional-chain it for Chrome. Test on the iPad with Pencil Pro: pressure width, tilt, hover, finger-does-not-draw-while-pen-is-down, and page does not scroll.
3. **Vector on iPad.** Move `VectorCanvas` from mouse events to the same pointer path, still without pretending mouse has pressure.
4. **Shell for a tablet.** Safe areas, a single collapsing panel, timeline that doesn’t cover the canvas, `100dvh`, and a manifest so Add to Home Screen opens fullscreen. Landscape first. Portrait can be a later pass.
5. **Story and Character on iPad as second-class until the canvas feels right.** Story needs a touch mode for React Flow (pan with two fingers, tap to edit). Character webcam is already the right API; it needs the pinned model and a layout that leaves the face visible beside the puppet.
6. **Host it.** After DNS below. Not before the SPA fallback exists.
7. **Native shell only if squeeze, haptics, or barrel roll are product requirements.** That is an iPad app with PencilKit, or a thin native host that forwards those events into the page. It is not a Cloudflare deploy.

Explicitly out of the web product: squeeze-to-tool, double-tap eraser, Pencil haptics, collaboration, accounts, and the paid tiers in the master plan. Those need a backend or a native app. The master plan’s cloud sync and the README’s “optional cloud” stay future work.

## Deploy to studio.genaigalaxy.com

Checked on 9 December 2026:

- `genaigalaxy.com`, `www.genaigalaxy.com`, and `studio.genaigalaxy.com` all answer from `185.53.179.128`.
- Nameservers are `ns1.dyna-ns.net` and `ns2.dyna-ns.net`.
- `http://genaigalaxy.com` returns `410 Gone`. HTTPS did not return headers.
- The name is parked. It is not on Cloudflare. [`DEPLOY.md`](./DEPLOY.md) describes `animate.genaigalaxy.com` and a Pages project named `genai-galaxy-animate`. [`wrangler.toml`](../wrangler.toml) already sets `pages_build_output_dir = "dist"`.

`studio.genaigalaxy.com` is a hostname (a subdomain), not a path on `genaigalaxy.com`. Use the subdomain. A path such as `genaigalaxy.com/studio` would be a different site and a different Vite `base`.

Nothing in this pass logged into Cloudflare or changed DNS.

When you control the registrar:

1. Point the domain’s nameservers at Cloudflare (or otherwise create a proxied `CNAME` for `studio` once the zone is editable). Parking nameservers cannot host the app.
2. Fix the character and story bugs you care about on the first public URL, then `npm run build`.
3. Add `public/_redirects` containing `/*    /index.html   200` so client routes survive refresh on Pages. Commit it before the first deploy.
4. `npx wrangler pages deploy dist --project-name=genai-galaxy-animate` after `wrangler login`. Preview URL will be `https://genai-galaxy-animate.pages.dev` (or a branch preview).
5. In that Pages project, add custom domain `studio.genaigalaxy.com`. Cloudflare creates the proxied CNAME and the certificate.
6. Do not set `VITE_LOCAL_AI_URL` on the production build unless the endpoint is one you intend every visitor to call with their story text. Leave it unset so the assistant stays off.
7. Confirm on an iPad, on HTTPS: dashboard, one raster stroke with Pencil pressure, one vector shape, character template, story node, and a reload of each deep link.

Camera and face tracking will not work on the parked HTTP host. They need the HTTPS Pages URL.

## What “done” means

A finished web Studio is: the four editors save and reopen on one device, Raster and Vector take Pencil pressure (and Raster takes tilt and hover), the layout is usable in iPad landscape, and `https://studio.genaigalaxy.com` serves the SPA with deep links. Squeeze, barrel-roll calligraphy, and haptics stay a native follow-on, not a launch blocker for the site.
