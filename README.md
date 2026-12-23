# FrameFit

In-shop eyewear virtual try-on and frame configurator for optician shops.

A customer stands at the shop's tablet or laptop and sees prescription frames on their own face, live. The app suggests frames that suit their face shape and lets them switch material, texture and colour on the spot.

**Status:** design phase. No product code yet. See [`docs/superpowers/specs/`](docs/superpowers/specs/).

## Two paths

1. **Stock frames**: frames the shop already holds (or can order on demand), tried on from a catalog.
2. **Bespoke frames**: configure a custom frame (shape, material, texture, colour) and see it on your face before it is made.

## Planned stack

Vite + TypeScript + React, MediaPipe Face Landmarker (face tracking, face-shape ratios), Three.js (rendering), glTF frame models authored in Blender, JSON frame catalog (Neon later), hosted on Cloudflare.

## Privacy

Camera video is processed on the device. Nothing is uploaded or stored.

## Origin

Built from the maker's own difficulty choosing frames that suit his face.

## License

[MIT](LICENSE)

## Deploying (Cloudflare Workers, free workers.dev address)

The app is static files served by a Cloudflare Worker with static assets (`wrangler.jsonc`).

1. One time: `npx wrangler login` (opens a browser; sign in to Cloudflare).
2. `npm run deploy` builds and uploads. The address is printed, like `https://framefit.<your-subdomain>.workers.dev`.
3. `npm run check:deploy -- https://framefit.<your-subdomain>.workers.dev` checks HTTPS, the camera header, caching and that the models are served.
4. On the tablet, open the address, wait for it to load, then use Add to Home Screen. Add `?debug` to see fps.

Build output never includes `public/dev` (a test face photo). A custom domain can be added later in the Cloudflare dashboard.
