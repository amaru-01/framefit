# Frame assets (Blender)

## 1. Install Blender
1. Download Blender 4.x (LTS) from https://www.blender.org/download/ and install it.
2. Open Blender, create a cube, then **File > Export > glTF 2.0 (.glb)** and save `cube.glb`.
3. Drag `cube.glb` into https://gltf-viewer.donmccurdy.com to confirm it loads. The glTF exporter is built in.

## 2. Export settings (every frame)
Format **glTF Binary (.glb)**, +Y Up, **Apply Modifiers** on, Include: Selected Objects off (export the whole scene), Shape Keys on, Compression off at first, images as WebP/JPEG.

## 3. Folders
- `assets/frame-template.blend`: the template (see `CONTRACT.md`)
- `assets/frames/<id>.blend`: one file per frame
- `public/frames/<id>.glb`: exported files the app loads

## 4. Check a frame
`npm run validate:frames -- public/frames/*.glb`
