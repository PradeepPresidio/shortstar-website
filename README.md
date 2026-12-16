# ShortStar

A fast, single-page rebuild of [Short Star](https://shortstar.org/): real, readable HTML sections with a handful of snappy, metallic 3D objects themed on cinema and retro photography: a playable turntable (drop the needle, scratch the record, swap films), a projector, a drag-to-spin film drum, a retro camera with a flash, a film reel and a clapperboard. They are joined by a ticker, film strip, polaroids and tilt cards in 2D. No fluid sim, no games, no post-processing, no external assets — all geometry and lighting are generated in code.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export to ./out
npm start        # serves ./out on :3000
npm run lint
npm test         # Playwright; serves ./out on :3100 (run `npm run build` first)
```

`NEXT_PUBLIC_FORM_ENDPOINT` — URL the contact form POSTs JSON to (`{name,email,topic,message,consent}`). Unset, the payload is logged and success is simulated.

## How it works

- `components/site/Site.tsx` — every section is plain HTML from `/content` (the single source of copy). In-page links are `#home #spotlight #discover #genres #film-search #worlds #about #journey #contact`; there are no other routes.
- `scene3d/Scene.tsx` — one fixed canvas behind the page. Each 3D piece is pinned to an empty `[data-anchor]` slot in the layout (`scene3d/rects.ts` measures them on layout changes only), so objects never sit behind text and off-screen pieces cost nothing.
- **Performance**: ~60 meshes, 6 shared standard materials, one procedural environment map rendered once (`frames={1}`), no post-processing, no transmission or reflection passes. DPR adapts automatically (`PerformanceMonitor`, 0.75–1.5). Measured on an Apple M4 Pro: ~120 fps at 2× DPR in every section while moving the mouse. `node tests/tools/perf.mjs <section> auto 2` repeats that (needs a real GPU).
- **Interaction**: hover pops an object, click gives it a spin impulse, objects tilt toward the pointer. `prefers-reduced-motion` freezes idle motion.
- Mobile: single column, 3D pieces sit in their own slots above/below the text, collapsible navigation.

## Tests (`tests/site.spec.ts`)

Four viewports (375×812, 768×1024, 1440×900, 2560×1080) with screenshots in `shots/e2e/`, no console/network errors, no image/model/audio requests, no horizontal overflow; every in-page link resolves and stays on the page; mobile menu; genre filter, search, Under 20 min and film detail; form validation and mocked submit; axe (no serious/critical); every `/content` string present.

`_archive/` holds the earlier fluid/physics "Star Deck" build; it is excluded from lint, type-check and the build.
