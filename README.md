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
