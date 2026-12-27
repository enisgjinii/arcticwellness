# Arctic Wellness — Interactive Space Designer

An interactive 3D sales-demo concept: a visitor designs an outdoor sauna + ice bath space, then prepares a qualified project enquiry.

> **This is a proof of concept by ANEN Builds. It is not an official Arctic Wellness application**, implies no partnership, and does not modify or replace arcticwellness.ie. Prepared for a presentation to Arctic Wellness founder Jonathan (27 October 2026).

## What it does

- **3D scene** (React Three Fiber): timber deck, slatted garden boundary, hedging, planting, trees, procedural Nordic-style sauna and plunge baths, soft shadows, PBR wood / metal / glass / water, Day · Sunset · Evening lighting.
- **Configuration**
  - Sauna: Nordic / Ember
  - Ice bath: Fjell / Fjell Black / Fjord
  - Sauna exterior: Natural timber / Dark timber / Charcoal (colour glides between finishes)
  - Space: width 6–14 m, length 5–12 m (deck, fence and planting resize live)
  - Drag the sauna or ice bath on the deck, rotate in 90° steps (button, `R` key, or the pill above a selected object), collision-aware
  - Reset everything (button in the panel)
- **Project summary** (collapsible): selections, space, installation context (residential / commercial), project notes.
- **Request My Custom Design**: validated enquiry form → *prefilled email to jonathan@arcticwellness.ie*, plus downloadable `.txt` summary, copy-to-clipboard, and PNG screenshot export of the 3D view. There is **no backend**: nothing is sent from the page, and the UI says so.
- **Camera**: orbit / zoom / pan, camera toolbar (overview, sauna, ice bath, top view, auto-orbit, zoom, screenshot). Selecting a product frames it automatically.
- **Responsive**: desktop = floating left configuration panel + collapsible right summary + bottom camera toolbar; below 1024 px = full-screen scene, top camera toolbar, tabbed bottom sheet. Touch: one-finger orbit, pinch zoom, touch-drag objects.

## Stack

Next.js (App Router) · TypeScript · React Three Fiber · three · @react-three/drei · Tailwind CSS v4 · shadcn/ui (base-nova) · Framer Motion · zustand.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint
```

## Deploy to Vercel

The repo needs no special configuration (framework preset: Next.js, no environment variables, no backend).

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # production
```

or import the repository in the Vercel dashboard.

## Placeholder assets & limitations

- **All 3D models are procedural stand-ins** built from primitives and extrusions in code. They are approximations inspired by the product names; they are **not** manufacturer assets and **not** exact representations of any Arctic Wellness product. Nordic, Ember, Fjell, Fjell Black and Fjord share only names and general character with the real range.
- **All textures are generated at runtime** on a canvas (wood grain, gravel, lawn, water normal map) — no image downloads, no licensed assets. Sky, stars and moon are shader/geometry.
- **No official dimensions, specifications or prices** appear anywhere. Internal footprints used for placement and collision are arbitrary demo values and are never displayed. The space width/length sliders describe the *customer's* available area only.
- **No backend / no lead capture.** The enquiry flow opens the visitor's own email client with a prefilled message; the visitor must press send. A real integration (e.g. a Route Handler + email/CRM) would be the next step.
- The brand mark on the landing/loader is a generic mountain-in-circle drawn for this demo, not the Arctic Wellness logo. No testimonials, reviews or partnership claims are included.
- Evening glow uses emissive materials and a few point lights (no post-processing bloom) to keep mobile performance predictable.
- The browser console may show one `THREE.Clock … deprecated` warning; it originates inside `@react-three/fiber` (latest release at time of writing) with three r186 and is harmless.
- Screenshot export captures the 3D canvas only (not the UI) at the current device pixel ratio.

## Performance & robustness notes

- The 3D bundle is lazy-loaded (`next/dynamic`, `ssr: false`) behind a loading state; the page itself is statically prerendered.
- Device pixel ratio is capped (2 desktop / 1.5 mobile) and a `PerformanceMonitor` lowers it if frames drop; shadow map is 2048 px desktop / 1024 px mobile.
- Foliage, fence slats, grasses, rocks and logs are instanced meshes; geometry is shared and disposed with its owner.
- WebGL is feature-detected before mounting the canvas; context loss is given 6 s to restore before a graceful "3D preview unavailable" screen appears (configuration and enquiry still work).
- Dev only: `window.__store` / `window.__aw` are exposed for testing when `NODE_ENV !== "production"`.

## Project layout

```
src/app                  layout, page, global tokens
src/lib                  config (demo options), zustand store, summary/mailto helpers
src/components/scene     Scene, Landscape, Sauna, IceBath, Item (drag), Lighting, CameraRig, textures
src/components/ui-app    config panel, summary, enquiry dialog, camera toolbar, mobile sheet, landing
src/components/ui        shadcn primitives
```

---

## Author & maintainer

**Enis Gjini** — Full-Stack Engineer & founder of [ANEN Builds](https://anenbuilds.com)  
Kosovo · Available worldwide

I build software for products that don't fit into templates — real-time 3D configurators, custom commerce platforms, business software and AI-powered tools — from the first interface to the infrastructure behind it.

**Arctic Wellness — Interactive Space Designer** is part of my project portfolio. It is built with Next.js, React, Three.js, Tailwind, TypeScript. See [AUTHOR.md](AUTHOR.md) for my full profile.

[GitHub](https://github.com/enisgjinii) · [Portfolio](https://enis-gjini.framer.website/) · [ANEN Builds](https://anenbuilds.com) · [LinkedIn](https://linkedin.com/in/enisgjinii) · [hello@enis.dev](mailto:hello@enis.dev)
