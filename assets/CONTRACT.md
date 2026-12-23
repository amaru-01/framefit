# Frame contract

Every frame GLB must follow this so the app can place and style it.

- **Units:** 1 unit = 1 mm. Origin at `anchor_bridge`.
- **Anchor empties (nodes):**
  - `anchor_bridge`: centre of the nose bridge, where the frame rests.
  - `anchor_ear_L`, `anchor_ear_R`: tips of the left and right temple (where they meet the ears).
- **Material names (exactly these, each used once):** `frame`, `lens`, `temple_tips`.
- **Width:** distance between `anchor_ear_L` and `anchor_ear_R` along X must be 110-160 mm.
- **Size:** file under 1 MB; textures power-of-two (warning otherwise).
- **Shape keys (for bespoke, Plan 6):** `bridge_width`, `lens_height`, `temple_length` (0 to 1).

```
        anchor_ear_L ----- [lens][bridge][lens] ----- anchor_ear_R
                                ^ anchor_bridge (origin)
```
