"""Build FrameFit sample frames in Blender (headless).

Run:  blender --background --python assets/blender/build_frames.py
Units: 1 Blender unit = 1 mm. Front of frame faces -Y (glTF +Z after export), temples run toward +Y.
Follows assets/CONTRACT.md.
"""
import math
import os
import bpy
import bmesh
from mathutils import Matrix, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BLEND_DIR = os.path.join(ROOT, "assets", "frames")
GLB_DIR = os.path.join(ROOT, "public", "frames")

RIM = 3.0        # rim thickness (mm)
DEPTH = 5.0      # rim depth front-to-back
BRIDGE = 20.0    # gap between lenses
TEMPLE_LEN = 140.0
TIP_LEN = 25.0
N = 56


def ellipse(rx, rz, f=None):
    pts = []
    for i in range(N):
        t = 2 * math.pi * i / N
        x, z = rx * math.cos(t), rz * math.sin(t)
        if f:
            x, z = f(t, x, z)
        pts.append((x, z))
    return pts


def rounded_rect(w, h, r):
    pts = []
    per = N // 4
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cz, a0 in corners:
        for k in range(per):
            a = math.radians(a0 + 90 * k / (per - 1))
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def aviator_f(t, x, z):
    """Teardrop: flat-ish top, widest high and outside, lower part sweeping in toward the nose."""
    s = math.sin(t)
    low = max(0.0, -s)
    x = x * (1 - 0.32 * low) - 9.0 * low * low
    z = math.copysign(abs(s) ** 0.85, s) * 25.0 * (1 + 0.28 * low)
    return x, z


def cateye_f(t, x, z):
    return x, z + 7.0 * max(0.0, math.cos(t)) ** 2 * max(0.0, math.sin(t) + 0.3)


SHAPES = {
    "round-01": dict(lw=46, outline=lambda: ellipse(23, 23), tags="round"),
    "rect-01": dict(lw=52, outline=lambda: rounded_rect(52, 34, 6), tags="rectangular"),
    "aviator-01": dict(lw=58, outline=lambda: ellipse(29, 25, aviator_f), tags="aviator", rim=1.8, double_bridge=True),
    "cateye-01": dict(lw=52, outline=lambda: ellipse(26, 18, cateye_f), tags="cat-eye"),
    "square-01": dict(lw=48, outline=lambda: rounded_rect(48, 44, 7), tags="square"),
}


def mat(name, color, rough, metal=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Alpha"].default_value = alpha
    if alpha < 1.0:
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    return m


def box(bm, center, size, rot_z=0.0):
    M = Matrix.Translation(center) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=M)


def add(bm, fn, idx):
    before = set(bm.faces)
    fn()
    for f in bm.faces:
        if f not in before:
            f.material_index = idx


def extrude_y(bm, faces, dy):
    ret = bmesh.ops.extrude_face_region(bm, geom=faces)
    verts = [e for e in ret["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, dy, 0), verts=verts)


def offset_inward(P, d):
    """Offset a closed 2D polygon inward by d (vertex-normal method; fine for these smooth shapes)."""
    n = len(P)
    area = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)) / 2
    out = []
    for i in range(n):
        x0, z0 = P[i - 1]
        x1, z1 = P[(i + 1) % n]
        tx, tz = x1 - x0, z1 - z0
        ln = math.hypot(tx, tz) or 1.0
        nx, nz = tz / ln, -tx / ln          # outward for clockwise polygons
        if area > 0:                         # counter-clockwise: flip
            nx, nz = -nx, -nz
        out.append((P[i][0] - nx * d, P[i][1] - nz * d))
    return out


def lens_parts(bm, pts, cx, rim=RIM):
    """Rim tube (material 0) and lens plate (material 1) centred at x=cx. pts are (x,z) for a right lens."""
    sign = 1 if cx > 0 else -1
    P = [(sign * x + cx, z) for x, z in pts]
    if sign < 0:
        P.reverse()
    Q = offset_inward(P, rim)
    n = len(P)

    def rim():
        loops = {}
        for name, pp, y in (("of", P, 0.0), ("if", Q, 0.0), ("ob", P, DEPTH), ("ib", Q, DEPTH)):
            loops[name] = [bm.verts.new((x, y, z)) for x, z in pp]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((loops["of"][i], loops["of"][j], loops["if"][j], loops["if"][i]))   # front ring
            bm.faces.new((loops["ob"][i], loops["ob"][j], loops["ib"][j], loops["ib"][i]))   # back ring
            bm.faces.new((loops["of"][i], loops["of"][j], loops["ob"][j], loops["ob"][i]))   # outer wall
            bm.faces.new((loops["if"][i], loops["if"][j], loops["ib"][j], loops["ib"][i]))   # inner wall

    add(bm, rim, 0)

    def plate():
        vs = [bm.verts.new((x, DEPTH * 0.5, z)) for x, z in Q]
        f = bm.faces.new(vs)
        extrude_y(bm, [f], 0.8)

    add(bm, plate, 1)


def build(frame_id):
    spec = SHAPES[frame_id]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.scale_length = 0.001
    sc.unit_settings.length_unit = "MILLIMETERS"

    lw = spec["lw"]
    pts = spec["outline"]()
    lcx = BRIDGE / 2 + lw / 2
    outer = BRIDGE / 2 + lw
    zt = 6.0  # temple height above lens centre line

    mats = [
        mat("frame", (0.08, 0.04, 0.025), 0.35),
        mat("lens", (0.55, 0.65, 0.7), 0.05, alpha=0.08),
        mat("temple_tips", (0.02, 0.02, 0.02), 0.5),
    ]
    splay = 8.0                                    # temples angle outward by 8 mm over their length
    ang = math.atan(splay / TEMPLE_LEN)

    def make(name, builder):
        bm = bmesh.new()
        builder(bm)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        for m in mats:                             # same slot order in every mesh: 0 frame, 1 lens, 2 temple_tips
            mesh.materials.append(m)
        obj = bpy.data.objects.new(name, mesh)
        sc.collection.objects.link(obj)
        add_shape_keys(obj, mesh)
        return obj

    rim = spec.get("rim", RIM)

    def front(bm):
        lens_parts(bm, pts, lcx, rim)
        lens_parts(bm, pts, -lcx, rim)
        add(bm, lambda: box(bm, (0, DEPTH / 2, 5.0), (BRIDGE + 2 * rim, 3.0, 3.0)), 0)
        if spec.get("double_bridge"):  # aviator brow bar above the nose bridge
            add(bm, lambda: box(bm, (0, DEPTH / 2, 17.0), (BRIDGE + 2 * rim, 2.4, 2.0)), 0)

    def temple(sg):
        def build(bm):
            def tx(y):
                return sg * (outer + 1.0 + splay * y / TEMPLE_LEN)
            y_main = (1 + TEMPLE_LEN - TIP_LEN) / 2
            add(bm, lambda: box(bm, (tx(y_main), y_main, zt), (3.0, (TEMPLE_LEN - TIP_LEN - 1) / math.cos(ang), 3.5), -sg * ang), 0)
            y_tip = TEMPLE_LEN - TIP_LEN / 2
            add(bm, lambda: box(bm, (tx(y_tip), y_tip, zt), (3.2, TIP_LEN / math.cos(ang), 3.7), -sg * ang), 2)
        return build

    # temples are separate objects so the app can decide per side whether the head hides them
    obj = make("frame_mesh", front)
    make("temple_R", temple(1))
    make("temple_L", temple(-1))

    for name, loc in (("anchor_bridge", (0, 0, 0)), ("anchor_ear_L", (-(outer + 1.0 + splay), TEMPLE_LEN, zt)), ("anchor_ear_R", (outer + 1.0 + splay, TEMPLE_LEN, zt))):
        e = bpy.data.objects.new(name, None)
        e.empty_display_type = "PLAIN_AXES"
        e.empty_display_size = 3
        e.location = loc
        sc.collection.objects.link(e)
    return obj


def add_shape_keys(obj, mesh):
    """Bespoke morphs (Plan 6). All meshes get the same three keys so they move together."""
    obj.shape_key_add(name="Basis")
    base = [v.co.copy() for v in mesh.vertices]

    def key(name, fn):
        k = obj.shape_key_add(name=name, from_mix=False)
        k.slider_min, k.slider_max = 0.0, 1.0
        k.value = 0.0
        for i, co in enumerate(base):
            k.data[i].co = fn(co.copy())

    key("bridge_width", lambda c: Vector((c.x + (6.0 if c.x > 0 else -6.0 if c.x < 0 else 0), c.y, c.z)))
    key("lens_height", lambda c: Vector((c.x, c.y, c.z * 1.25)))
    key("temple_length", lambda c: Vector((c.x, c.y + (20.0 if c.y > TEMPLE_LEN - TIP_LEN - 5 else 0.0), c.z)))


def export(frame_id, blend_path, glb_path):
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", export_yup=True, export_apply=False, export_morph=True, export_cameras=False, export_lights=False)


def main():
    os.makedirs(BLEND_DIR, exist_ok=True)
    os.makedirs(GLB_DIR, exist_ok=True)
    build("round-01")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "assets", "frame-template.blend"))
    for fid in SHAPES:
        build(fid)
        export(fid, os.path.join(BLEND_DIR, fid + ".blend"), os.path.join(GLB_DIR, fid + ".glb"))
        print("built", fid)


main()
