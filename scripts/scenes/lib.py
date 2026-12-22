# Общие кирпичики 3D-сцен. Единица = 1 см.
import bpy, math, random, os, sys, time
import numpy as np
from mathutils import Vector, Matrix, Euler, noise

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "tex", "")
OUT = os.path.join(os.environ.get("SCENES_OUT") or os.path.join(HERE, "out"), "")
os.makedirs(OUT, exist_ok=True)


def reset(seed=7):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    np.random.seed(seed)
    noise.seed_set(seed)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    c = sc.cycles
    c.device = "CPU"
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.03
    c.max_bounces = 6
    c.diffuse_bounces = 3
    c.glossy_bounces = 2
    c.transmission_bounces = 4
    c.transparent_max_bounces = 8
    c.caustics_reflective = False
    c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = "AgX"
    return sc


def look(sc, name):
    for l in (name, "AgX - " + name):
        try:
            sc.view_settings.look = l
            return
        except TypeError:
            pass


def link(o, col=None):
    (col or bpy.context.scene.collection).objects.link(o)
    return o


def mesh(name, v, f, smooth=True, uv=None, attrs=None):
    m = bpy.data.meshes.new(name)
    m.from_pydata([tuple(map(float, x)) for x in v], [], [tuple(map(int, x)) for x in f])
    if smooth:
        m.polygons.foreach_set("use_smooth", np.ones(len(m.polygons), bool))
    if uv is not None:
        l = m.uv_layers.new(name="UVMap")
        idx = np.empty(len(m.loops), int)
        m.loops.foreach_get("vertex_index", idx)
        l.data.foreach_set("uv", np.asarray(uv, float)[idx].ravel())
    for k, a in (attrs or {}).items():
        at = m.attributes.new(k, "FLOAT", "POINT")
        at.data.foreach_set("value", np.asarray(a, np.float32))
    m.update()
    return m


def grid(nx, ny):
    i = np.arange(nx * ny).reshape(ny, nx)
    return np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)


# --- шум на numpy (для полей высот) ---
def vnoise(x, y, s, seed):
    r = np.random.RandomState(seed)
    G = r.rand(256, 256)
    u = x * s
    v = y * s
    i = np.floor(u).astype(int)
    j = np.floor(v).astype(int)
    f = u - i
    g = v - j
    f = f * f * (3 - 2 * f)
    g = g * g * (3 - 2 * g)
    a = G[i % 256, j % 256]
    b = G[(i + 1) % 256, j % 256]
    c = G[i % 256, (j + 1) % 256]
    d = G[(i + 1) % 256, (j + 1) % 256]
    return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + d * f) * g


def fbm(x, y, s, seed, o=5, gain=0.5):
    t = 0
    a = 1
    n = 0
    for k in range(o):
        t = t + a * vnoise(x, y, s * 2**k, seed + k * 17)
        n += a
        a *= gain
    return t / n


# --- материалы ---
class N:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.t.nodes.clear()
        s.out = s.a("ShaderNodeOutputMaterial")

    def a(s, k, **kw):
        n = s.t.nodes.new(k)
        for a, b in kw.items():
            if a.startswith("i_"):
                n.inputs[a[2:].replace("_", " ")].default_value = b
            else:
                setattr(n, a, b)
        return n

    def l(s, a, b):
        s.t.links.new(a, b)
        return s

    def bsdf(s, **kw):
        n = s.a("ShaderNodeBsdfPrincipled")
        for k, v in kw.items():
            n.inputs[k.replace("_", " ")].default_value = v
        s.l(n.outputs[0], s.out.inputs[0])
        return n

    def ramp(s, fac, stops):
        r = s.a("ShaderNodeValToRGB")
        e = r.color_ramp.elements
        while len(e) > 1:
            e.remove(e[-1])
        e[0].position = stops[0][0]
        e[0].color = rgb(stops[0][1])
        for p, c in stops[1:]:
            q = e.new(p)
            q.color = rgb(c)
        s.l(fac, r.inputs[0])
        return r.outputs[0]

    def noise(s, scale, detail=4, rough=0.55, coord="Object", dist=0):
        c = s.a("ShaderNodeTexCoord")
        n = s.a("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        n.inputs["Distortion"].default_value = dist
        s.l(c.outputs[coord], n.inputs["Vector"])
        return n.outputs[0]

    def bump(s, h, b, strength=0.5, dist=0.1):
        n = s.a("ShaderNodeBump")
        n.inputs["Strength"].default_value = strength
        n.inputs["Distance"].default_value = dist
        s.l(h, n.inputs["Height"])
        s.l(n.outputs[0], b.inputs["Normal"])

    def math(s, op, a, b):
        n = s.a("ShaderNodeMath", operation=op)
        for i, x in enumerate((a, b)):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                s.l(x, n.inputs[i])
        return n.outputs[0]

    def mix(s, f, a, b, blend="MIX"):
        n = s.a("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        for i, x in ((0, f), (6, a), (7, b)):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            elif isinstance(x, str):
                n.inputs[i].default_value = rgb(x)
            else:
                s.l(x, n.inputs[i])
        return n.outputs[2]


def rgb(h):
    if not isinstance(h, str):
        return h
    h = h.lstrip("#")
    f = lambda v: (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return tuple(f(int(h[i : i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


def mat_soil(name="soil", dark="#1c0d07", mid="#3b2013", light="#5e3a24", wet=0.35):
    n = N(name)
    b = n.bsdf(Roughness=0.9)
    info = n.a("ShaderNodeObjectInfo")
    at = n.a("ShaderNodeAttribute", attribute_name="tone", attribute_type="INSTANCER")
    big = n.noise(1.6, 6, 0.65)
    fac = n.math("ADD", n.math("MULTIPLY", big, 0.75), n.math("MULTIPLY", at.outputs["Fac"], 0.42))
    fac = n.math("SUBTRACT", fac, 0.12)
    n.l(n.ramp(fac, [(0.12, dark), (0.5, mid), (0.92, light)]), b.inputs["Base Color"])
    n.l(n.ramp(n.noise(3.5, 3), [(0.3, "#a8a8a8"), (0.65, "#ffffff")]), b.inputs["Roughness"])
    b.inputs["Specular IOR Level"].default_value = wet * 0.6
    n.bump(n.noise(11, 7, 0.8), b, 1.0, 0.09)
    return n.m


def mat_stone():
    n = N("stone")
    b = n.bsdf(Roughness=0.65)
    at = n.a("ShaderNodeAttribute", attribute_name="tone", attribute_type="INSTANCER")
    f = n.math("ADD", n.math("MULTIPLY", n.noise(2.2, 6), 0.5), n.math("MULTIPLY", at.outputs["Fac"], 0.5))
    n.l(n.ramp(f, [(0.25, "#57483c"), (0.5, "#8d7a67"), (0.75, "#b9a994")]), b.inputs["Base Color"])
    n.bump(n.noise(9, 5), b, 0.35, 0.05)
    return n.m


def mat_worm(coat=0.5, rough=0.28):
    n = N("worm")
    b = n.bsdf(Roughness=rough)
    uv = n.a("ShaderNodeUVMap", uv_map="UVMap")
    sep = n.a("ShaderNodeSeparateXYZ")
    n.l(uv.outputs[0], sep.inputs[0])
    col = n.ramp(
        sep.outputs[0],
        [
            (0, "#6b2219"),
            (0.1, "#842d22"),
            (0.2, "#954032"),
            (0.235, "#cf8768"),
            (0.31, "#d39072"),
            (0.345, "#963c2e"),
            (0.7, "#9c4a3c"),
            (1, "#b87a62"),
        ],
    )
    ring = n.a("ShaderNodeTexWave", wave_type="BANDS", bands_direction="X")
    ring.inputs["Scale"].default_value = 36
    n.l(uv.outputs[0], ring.inputs["Vector"])
    dark = n.mix(n.math("MULTIPLY", ring.outputs[0], 0.26), col, "#4c1712")
    back = n.ramp(sep.outputs[1], [(0, "#000000"), (0.25, "#ffffff"), (0.5, "#000000")])
    c2 = n.mix(n.math("MULTIPLY", back, 0.45), dark, "#54170f")
    n.l(c2, b.inputs["Base Color"])
    b.inputs["Subsurface Weight"].default_value = 0.35
    b.inputs["Subsurface Radius"].default_value = (0.35, 0.12, 0.07)
    b.inputs["Subsurface Scale"].default_value = 0.5
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.16
    b.inputs["Specular IOR Level"].default_value = 0.4
    return n.m


def mat_leafy(name, stops, trans=0.35, rough=0.45, vein=True):
    n = N(name)
    at = n.a("ShaderNodeAttribute", attribute_name="tone", attribute_type="INSTANCER")
    f = n.math("ADD", n.math("MULTIPLY", n.noise(0.9, 4), 0.45), n.math("MULTIPLY", at.outputs["Fac"], 0.6))
    f = n.math("SUBTRACT", f, 0.03)
    col = n.ramp(f, stops)
    b = n.a("ShaderNodeBsdfPrincipled")
    b.inputs["Roughness"].default_value = rough
    n.l(col, b.inputs["Base Color"])
    t = n.a("ShaderNodeBsdfTranslucent")
    bright = n.a("ShaderNodeHueSaturation")
    bright.inputs["Saturation"].default_value = 1.15
    bright.inputs["Value"].default_value = 1.7
    n.l(col, bright.inputs["Color"])
    n.l(bright.outputs[0], t.inputs["Color"])
    mx = n.a("ShaderNodeMixShader")
    mx.inputs[0].default_value = trans
    n.l(b.outputs[0], mx.inputs[1])
    n.l(t.outputs[0], mx.inputs[2])
    n.l(mx.outputs[0], n.out.inputs[0])
    if vein:
        v = n.a("ShaderNodeAttribute", attribute_name="vein")
        n.bump(v.outputs["Fac"], b, 0.45, 0.05)
        c = n.mix(n.math("MULTIPLY", v.outputs["Fac"], 0.16), col, "#c9cf86")
        n.l(c, b.inputs["Base Color"])
    return n.m


# --- разброс экземпляров через Geometry Nodes ---
def col_of(name, objs):
    c = bpy.data.collections.new(name)
    for o in objs:
        c.objects.link(o)
    return c


def scatter(name, pts, rot, scale, variants, idx=None, tone=None):
    """pts Nx3, rot Nx3 (эйлер), scale N|Nx3, variants — коллекция объектов"""
    pts = np.asarray(pts, np.float32)
    n = len(pts)
    sc = np.asarray(scale, np.float32)
    sc = np.repeat(sc[:, None], 3, 1) if sc.ndim == 1 else sc
    m = bpy.data.meshes.new(name)
    m.vertices.add(n)
    m.vertices.foreach_set("co", pts.ravel())
    a = m.attributes.new("rot", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", np.asarray(rot, np.float32).ravel())
    a = m.attributes.new("scl", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", sc.ravel())
    k = len(variants.objects)
    a = m.attributes.new("vid", "INT", "POINT")
    a.data.foreach_set("value", np.asarray(idx if idx is not None else np.random.randint(0, k, n), np.int32))
    a = m.attributes.new("tone", "FLOAT", "POINT")
    a.data.foreach_set("value", np.asarray(tone if tone is not None else np.random.rand(n), np.float32))
    m.update()
    o = link(bpy.data.objects.new(name, m))
    t = bpy.data.node_groups.new(name, "GeometryNodeTree")
    t.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    t.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    nd = t.nodes
    I = nd.new("NodeGroupInput")
    O = nd.new("NodeGroupOutput")
    P = nd.new("GeometryNodeMeshToPoints")
    ci = nd.new("GeometryNodeCollectionInfo")
    ci.inputs["Collection"].default_value = variants
    ci.inputs["Separate Children"].default_value = True
    ci.inputs["Reset Children"].default_value = True
    ins = nd.new("GeometryNodeInstanceOnPoints")
    ins.inputs["Pick Instance"].default_value = True

    def attr(nm, ty):
        q = nd.new("GeometryNodeInputNamedAttribute")
        q.data_type = ty
        q.inputs[0].default_value = nm
        return q.outputs[0]

    e = nd.new("FunctionNodeEulerToRotation")
    L = t.links.new
    L(I.outputs[0], P.inputs[0])
    L(P.outputs[0], ins.inputs["Points"])
    L(ci.outputs[0], ins.inputs["Instance"])
    L(attr("vid", "INT"), ins.inputs["Instance Index"])
    L(attr("rot", "FLOAT_VECTOR"), e.inputs[0])
    L(e.outputs[0], ins.inputs["Rotation"])
    L(attr("scl", "FLOAT_VECTOR"), ins.inputs["Scale"])
    L(ins.outputs[0], O.inputs[0])
    md = o.modifiers.new("gn", "NODES")
    md.node_group = t
    return o


def rrot(n):
    return np.random.rand(n, 3) * math.tau


# --- модели ---
def clods(name, mat, n=9, rough=0.55, sub=3, flat=1.0):
    out = []
    for k in range(n):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=0.5)
        o = bpy.context.object
        o.name = f"{name}{k:02d}"
        off = Vector((k * 13.1, k * 7.7, 3.3))
        sq = Vector((1, random.uniform(0.7, 1), random.uniform(0.6, 0.95) * flat))
        for v in o.data.vertices:
            p = v.co.copy()
            d = (
                noise.fractal(p * 2.1 + off, 1.0, 2.0, 3) * rough * 0.55
                + noise.fractal(p * 6 + off, 0.9, 2.0, 3) * rough * 0.2
            )
            c = noise.cell(p * 3.2 + off) * rough * 0.12
            p *= 1 + d + c
            v.co = Vector((p.x * sq.x, p.y * sq.y, p.z * sq.z))
        o.data.polygons.foreach_set("use_smooth", np.ones(len(o.data.polygons), bool))
        o.data.materials.append(mat)
        bpy.context.scene.collection.objects.unlink(o)
        out.append(o)
    return col_of(name, out)


def blade_variants(mat, n=10):
    out = []
    for k in range(n):
        h = 1
        seg = 9
        bend = random.uniform(0.12, 0.75)
        w = random.uniform(0.026, 0.045)
        tw = random.uniform(-0.7, 0.7)
        V = []
        F = []
        U = []
        for i in range(seg + 1):
            t = i / seg
            a = bend * t * 1.5
            z = math.sin(a) / max(bend * 1.5, 1e-4) if bend else t
            x = (1 - math.cos(a)) / max(bend * 1.5, 1e-4)
            ww = w * (1 - t**2.2) * (0.75 + 0.5 * min(1, t * 4))
            c = math.cos(tw * t)
            s = math.sin(tw * t)
            for q, j in ((-1, 0), (0, 1), (1, 2)):
                V.append((x + ww * q * s * 0.4 + (0 if j != 1 else -0.12 * ww), ww * q * c, z))
                U.append((q * 0.5 + 0.5, t))
        for i in range(seg):
            for j in (0, 1):
                F.append((i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3))
        m = mesh(f"blade{k}", V, F, uv=U, attrs={"vein": [1 if i % 3 == 1 else 0 for i in range(len(V))]})
        m.materials.append(mat)
        out.append(bpy.data.objects.new(f"blade{k}", m))
    return col_of("blades", out)


def frames(P):
    """параллельный перенос вдоль линии"""
    P = np.asarray(P, float)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    u = np.cross(T[0], (0, 1, 0.01))
    u /= np.linalg.norm(u)
    U = [u]
    for i in range(1, len(P)):
        u = U[-1] - T[i] * np.dot(U[-1], T[i])
        U.append(u / np.linalg.norm(u))
    U = np.array(U)
    return T, U, np.cross(T, U)


def tube(name, P, R, mat, sides=16, ring=0, rings=0):
    P = np.asarray(P, float)
    n = len(P)
    T, U, W = frames(P)
    a = np.linspace(0, math.tau, sides, endpoint=False)
    s = np.linspace(0, 1, n)
    R = np.asarray(R, float) * (1 + ring * (np.abs(np.sin(s * math.pi * rings)) ** 0.6 - 1) if rings else 1)
    V = (
        P[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * U[:, None] + np.sin(a)[None, :, None] * W[:, None])
    ).reshape(-1, 3)
    F = [
        (i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
        for i in range(n - 1)
        for j in range(sides)
    ]
    F += [tuple(range(sides - 1, -1, -1)), tuple((n - 1) * sides + j for j in range(sides))]
    UV = np.stack([np.repeat(s, sides), np.tile(a / math.tau, n)], 1)
    m = mesh(name, V, F, uv=UV)
    m.materials.append(mat)
    return link(bpy.data.objects.new(name, m))


def worm_radius(n, r):
    s = np.linspace(0, 1, n)
    e = np.clip(np.minimum(s / 0.07, (1 - s) / 0.12), 0, 1)
    p = np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1))
    c = np.exp(-(((s - 0.27) / 0.045) ** 4)) * 0.14
    return r * np.maximum(p * (1 - 0.22 * s) + c * p, 0.03)


def catmull(C, n):
    C = np.asarray(C, float)
    C = np.vstack([2 * C[0] - C[1], C, 2 * C[-1] - C[-2]])
    t = np.linspace(0, len(C) - 3 - 1e-6, n * 6)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = C[i], C[i + 1], C[i + 2], C[i + 3]
    P = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    q = np.linspace(0, L[-1], n)
    return np.stack([np.interp(q, L, P[:, k]) for k in range(3)], 1)


# --- свет, камера, рендер ---
def area(loc, to, size, power, color="#ffffff", sy=None):
    l = bpy.data.lights.new("area", "AREA")
    l.energy = power
    l.size = size
    l.color = rgb(color)[:3]
    if sy:
        l.shape = "RECTANGLE"
        l.size_y = sy
    o = link(bpy.data.objects.new("area", l))
    o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def sun(direction, power, angle=2.5, color="#fff3df"):
    l = bpy.data.lights.new("sun", "SUN")
    l.energy = power
    l.angle = math.radians(angle)
    l.color = rgb(color)[:3]
    o = link(bpy.data.objects.new("sun", l))
    o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler()
    return o


def world(ambient="#cfe3f2", strength=0.7, back=None):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    t = w.node_tree
    t.nodes.clear()
    o = t.nodes.new("ShaderNodeOutputWorld")
    a = t.nodes.new("ShaderNodeBackground")
    a.inputs[0].default_value = rgb(ambient)
    a.inputs[1].default_value = strength
    if back is None:
        t.links.new(a.outputs[0], o.inputs[0])
        return
    b = t.nodes.new("ShaderNodeBackground")
    b.inputs[0].default_value = rgb(back)
    p = t.nodes.new("ShaderNodeLightPath")
    m = t.nodes.new("ShaderNodeMixShader")
    t.links.new(p.outputs["Is Camera Ray"], m.inputs[0])
    t.links.new(a.outputs[0], m.inputs[1])
    t.links.new(b.outputs[0], m.inputs[2])
    t.links.new(m.outputs[0], o.inputs[0])


def camera(loc, to, lens=85, fstop=None, focus=None, ortho=None):
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    c.clip_end = 5000
    c.clip_start = 0.5
    o = link(bpy.data.objects.new("cam", c))
    o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o
    if ortho:
        c.type = "ORTHO"
        c.ortho_scale = ortho
    if fstop:
        c.dof.use_dof = True
        c.dof.aperture_fstop = fstop
        c.dof.focus_distance = focus or (Vector(to) - Vector(loc)).length
    return o


def render(path, w, h, spp=64, alpha=False, fmt="PNG"):
    sc = bpy.context.scene
    r = sc.render
    r.resolution_x = w
    r.resolution_y = h
    r.resolution_percentage = 100
    r.film_transparent = alpha
    sc.cycles.samples = spp
    r.image_settings.file_format = fmt
    r.image_settings.color_mode = "RGBA" if alpha else "RGB"
    r.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"RENDER {os.path.basename(path)} {w}x{h} {spp}spp {time.time()-t:.1f}s", flush=True)


# --- движение червя: тело ползёт по линии, по нему бежит волна сжатия ---
def worm_line(W, surf, n=900, plunge=1.5):
    P = catmull([(x, 0, z) for x, z in W["c"]], n)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    S = d[-1]
    k = 14
    q = np.pad(surf(P[:, 0], P[:, 2]), (k, k), "edge")
    P[:, 1] = np.convolve(q, np.ones(2 * k + 1) / (2 * k + 1), "valid") - W["r"] * 0.62
    e = np.clip(np.minimum(d, S - d) / 1.5, 0, 1)
    P[:, 1] += (1 - e * e * (3 - 2 * e)) * plunge
    return P, d, S


def worm_at(o, P, d, S, W, phase, mat, sides=20, n=300, deep=(0, 0.7, 0)):
    """phase 0..1 — полный проход от полного укрытия до полного укрытия"""
    L = W["L"]
    u = np.linspace(0, 1, n)
    travel = (S + L) * phase
    k = 2.0
    m = round((S + L) / L * 2.2)
    w = math.tau * (k * u + m * phase)
    A = 0.015
    a = travel - L * u + L * A * np.sin(w)
    da = 1 - A * math.tau * k * np.cos(w)
    a0 = np.clip(a, 0, S)
    Q = np.stack([np.interp(a0, d, P[:, j]) for j in range(3)], 1)
    T0 = (P[3] - P[0]) / max(1e-6, d[3])
    T1 = (P[-1] - P[-4]) / max(1e-6, d[-1] - d[-4])
    lo = np.minimum(a, 0)[:, None]
    hi = np.maximum(a - S, 0)[:, None]
    Q = Q + T0 * lo + T1 * hi + np.array(deep) * (hi - lo)
    # голова ищет дорогу
    hd = np.exp(-((u / 0.13) ** 2)) * 0.10 * math.sin(math.tau * 3 * phase)
    Q[:, 2] += hd
    R = worm_radius(n, W["r"]) / np.sqrt(da)
    if o is not None:
        me = o.data
        bpy.data.objects.remove(o)
        bpy.data.meshes.remove(me)
    return tube("worm", Q, R, mat, sides, 0.055, 95)
