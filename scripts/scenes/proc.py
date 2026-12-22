# «Путь листа»: одна камера, один свет, одно место на столе — четыре сцены.
import sys
from soilkit import *

W = 36.0
CX = 6.8
BG = "#000000"
FPS = 24


def heap(x, y, h=5.4, R=7.4, p=1.25):
    r = np.hypot((x - CX), y * 1.05)
    q = np.clip(1 - r / R, 0, 1)
    return h * (q**p * (1.35 - 0.35 * q)) + (fbm(x + 40, y + 40, 0.35, 6) - 0.5) * 1.1 * np.clip(q * 3, 0, 1)


def stage(threads=0):
    sc = reset(11)
    if threads:
        sc.render.threads_mode = "FIXED"
        sc.render.threads = threads
    soil = mat_soil(dark="#130a06", mid="#2f1b10", light="#543623")
    C = clods("clod", soil, 14, 0.8, 3)
    X, Y = np.meshgrid(np.linspace(-40, 50, 360), np.linspace(-30, 70, 300))
    Z = (fbm(X + 9, Y + 9, 0.25, 5) - 0.5) * 0.5
    m = mesh("floor", np.stack([X, Y, Z], -1).reshape(-1, 3), grid(360, 300))
    m.materials.append(soil)
    link(bpy.data.objects.new("floor", m))
    n = 26000
    r = np.random.rand(n) ** 0.7 * 26
    a = np.random.rand(n) * math.tau
    px = CX + r * np.cos(a)
    py = r * np.sin(a)
    s = 0.05 + 0.42 * np.random.rand(n) ** 3.2
    scatter("fl", np.stack([px, py, (fbm(px + 9, py + 9, 0.25, 5) - 0.5) * 0.5 + s * 0.1], 1), rrot(n), s, C)
    world("#7c8f9c", 0.05, BG)

    def spot(loc, to, power, ang, color, soft=2.0):
        l = bpy.data.lights.new("spot", "SPOT")
        l.energy = power
        l.spot_size = math.radians(ang)
        l.spot_blend = 1
        l.shadow_soft_size = soft
        l.color = rgb(color)[:3]
        o = link(bpy.data.objects.new("spot", l))
        o.location = loc
        o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    spot((CX - 20, 14, 30), (CX, 0, 3), 330000, 40, "#ffe6c4", 3)
    spot((CX + 22, 20, 16), (CX, 0, 3), 230000, 42, "#dfe8ff", 3)
    area((CX - 6, -34, 20), (CX, 0, 3), 22, 9500, "#ffeeda")
    look(sc, "Medium High Contrast")
    d = 95
    V = 30.0
    cx = CX - 0.175 * V
    camera((cx, -d, 20), (cx, 0, 5.7), 36 * d / V, 5.6, d + 2)
    return sc, soil, C


def heap_mesh(mat, **k):
    X, Y = np.meshgrid(np.linspace(CX - 8.5, CX + 8.5, 260), np.linspace(-8.5, 8.5, 260))
    m = mesh("heap", np.stack([X, Y, heap(X, Y, **k) - 0.12], -1).reshape(-1, 3), grid(260, 260))
    m.materials.append(mat)
    link(bpy.data.objects.new("heap", m))


def on_heap(n, R=7.4, front=0.35, **k):
    r = np.sqrt(np.random.rand(n)) * R
    a = np.random.rand(n) * math.tau
    x = CX + r * np.cos(a)
    y = r * np.sin(a)
    y = np.where((y > 1.5) & (np.random.rand(n) > front), -y, y)
    return x, y, heap(x, y, R=R, **k)


def slope(x, y, e=0.15, **k):
    return -(heap(x + e, y, **k) - heap(x - e, y, **k)) / (2 * e), -(heap(x, y + e, **k) - heap(x, y - e, **k)) / (
        2 * e
    )


# --- 1. листья ---
def ovate(seed, L=1.0, W=0.36):
    r = np.random.RandomState(seed)
    nu, nv = 26, 11
    u = np.linspace(0, 1, nu)
    v = np.linspace(-1, 1, nv)
    U, Vv = np.meshgrid(u, v, indexing="ij")
    w = W * np.sin(np.pi * u**0.75) ** 0.9 * (1 - 0.2 * u) * (1 + 0.05 * np.sin(u * 40 + seed))
    y = Vv * w[:, None]
    lat = (U * 8 - np.abs(Vv) * 1.2) % 1
    ve = np.maximum(np.exp(-(((lat - 0.5) / 0.1) ** 2)) * 0.6 * (np.abs(Vv) > 0.05), np.exp(-((Vv / 0.06) ** 2)))
    f = r.uniform(0.1, 0.9)
    c = r.uniform(-0.7, 0.9)
    tw = r.uniform(-0.5, 0.5)
    z = (
        f * np.abs(y)
        - c * (U - 0.5) ** 2 * 0.9
        + tw * (U - 0.5) * y * 1.6
        + 0.03 * np.sin(U * 13 + seed) * Vv
        + 0.012 * np.cos(lat * 6.28)
    )
    P = np.stack([U * L - 0.5, y, z], -1).reshape(-1, 3)
    k = len(P)
    s = np.linspace(0, 1, 8)
    st = np.concatenate(
        [np.stack([-0.5 - s * 0.28, q * 0.012 * np.ones(8), c * -0.22 - s * 0.10 + 0.01], 1) for q in (-1, 1)]
    )
    F = np.vstack([grid(nv, nu), [(k + i, k + i + 1, k + 8 + i + 1, k + 8 + i) for i in range(7)]])
    return np.vstack([P, st]), F, np.r_[ve.ravel(), np.ones(16)]


def leaf_set(mat, n=10, tag="o"):
    out = []
    for i in range(n):
        P, F, a = ovate(i * 7 + 1, 1, 0.25 + 0.05 * (i % 4))
        m = mesh(f"{tag}{i}", P, F, attrs={"vein": a})
        m.materials.append(mat)
        out.append(bpy.data.objects.new(f"{tag}{i}", m))
    return col_of("leaves_" + tag, out)


FALL = [(0, "#2f5c1a"), (0.3, "#4c7f26"), (0.5, "#8a9a2f"), (0.68, "#c99a2c"), (0.85, "#a8622a"), (1, "#6b3f22")]


class Leaves:
    N = 64

    def __init__(s, threads=0):
        s.sc, soil, C = stage(threads)
        L = leaf_set(mat_leafy("fall", FALL, 0.4, 0.5))
        np.random.seed(5)
        heap_mesh(soil, h=4.6)
        n = 1500
        x, y, z = on_heap(n, h=4.6)
        sx, sy = slope(x, y, h=4.6)
        rot = np.stack(
            [
                np.random.normal(0, 0.45, n) - sy * 0.8,
                np.random.normal(0, 0.45, n) + sx * 0.8,
                np.random.rand(n) * 6.28,
            ],
            1,
        )
        scatter("pile", np.stack([x, y, z + np.random.rand(n) * 0.7], 1), rot, 1.1 + 1.1 * np.random.rand(n), L)
        B = blade_variants(mat_leafy("straw", [(0, "#7d6236"), (0.5, "#a58b55"), (1, "#c9b380")], 0.3, 0.5, False), 6)
        n = 230
        x, y, z = on_heap(n, R=6.2, h=4.6)
        sx, sy = slope(x, y, h=4.6)
        a = np.arctan2(y, x - CX) + np.random.normal(1.57, 0.5, n)
        d = np.stack([np.cos(a), np.sin(a), -(sx * np.cos(a) + sy * np.sin(a))], 1)
        ro = [tuple(Vector(q).to_track_quat("Z", "Y").to_euler()) for q in d]
        scatter("straw", np.stack([x, y, z + 0.45 + np.random.rand(n) * 0.3], 1), ro, 1.3 + np.random.rand(n) * 1.5, B)
        n = 130
        s.n = n
        x, y, z = on_heap(n, R=6.4, front=0.15, h=4.6)
        s.end = np.stack([x, y, z + 0.75], 1)
        s.rot = np.stack([np.random.normal(0, 0.4, n), np.random.normal(0, 0.4, n), np.random.rand(n) * 6.28], 1)
        s.t0 = np.sort(np.random.rand(n)) ** 0.8 * 1.25 - 0.55
        s.dur = 1.15 + 0.5 * np.random.rand(n)
        s.ph = np.random.rand(n) * 6.28
        s.am = 0.9 + 1.3 * np.random.rand(n)
        s.dir = np.random.rand(n) * 6.28
        s.sp = np.random.normal(0, 1, (n, 3))
        s.o = scatter("fly", s.end, s.rot, 1.3 + 0.9 * np.random.rand(n), L, tone=np.random.rand(n))

    def frame(s, i):
        t = i / FPS
        k = np.clip((t - s.t0) / s.dur, 0, 1)
        rem = 1 - k
        ez = 1 - (1 - k) ** 1.25
        h = 15.5 * (1 - ez)
        sw = np.sin(s.ph + k * 9.5) * s.am * rem**0.8
        p = s.end.copy()
        p[:, 0] += np.cos(s.dir) * sw + rem * s.sp[:, 0] * 1.2
        p[:, 1] += np.sin(s.dir) * sw
        p[:, 2] += h + np.abs(np.cos(s.ph + k * 9.5)) * s.am * 0.22 * rem**0.8
        e = rem**1.1
        rot = s.rot + np.stack(
            [np.cos(s.ph + k * 9.5) * 0.95 * e, np.sin(s.ph * 1.7 + k * 9.5) * 0.7 * e, s.sp[:, 2] * 1.6 * e], 1
        )
        m = s.o.data
        m.vertices.foreach_set("co", p.astype(np.float32).ravel())
        m.attributes["rot"].data.foreach_set("vector", rot.astype(np.float32).ravel())
        m.update()


# --- 2. черви в компосте ---
class Worms:
    N = 132

    def __init__(s, threads=0):
        s.sc, soil, C = stage(threads)
        np.random.seed(6)
        heap_mesh(soil)
        n = 5200
        x, y, z = on_heap(n, front=0.3)
        q = 0.14 + 0.75 * np.random.rand(n) ** 2.8
        scatter("hc", np.stack([x, y, z], 1), rrot(n), q, C)
        n = 26000
        x, y, z = on_heap(n, front=0.3)
        q = 0.05 + 0.2 * np.random.rand(n) ** 1.6
        scatter("hd", np.stack([x, y, z], 1), rrot(n), q, C)
        L = leaf_set(mat_leafy("rot", [(0, "#2a1a0f"), (0.5, "#4d3018"), (0.8, "#6b4a22"), (1, "#5d6a2a")], 0.15, 0.7))
        n = 190
        x, y, z = on_heap(n)
        sx, sy = slope(x, y)
        scatter(
            "rl",
            np.stack([x, y, z + 0.05], 1),
            np.stack(
                [
                    np.random.normal(0, 0.35, n) - sy * 0.9,
                    np.random.normal(0, 0.35, n) + sx * 0.9,
                    np.random.rand(n) * 6.28,
                ],
                1,
            ),
            0.7 + 0.9 * np.random.rand(n),
            L,
        )
        s.mat = mat_worm(0.28, 0.34)
        s.w = []
        for c, r, L, ph in (
            (((-5.4, -2.2), (-3.4, -3.4), (-1.6, -2.4), (0.2, -3.6), (2.0, -2.9)), 0.29, 6.6, 0.50),
            (((4.8, -1.6), (3.2, -3.0), (1.4, -1.7), (-0.4, -1.6), (-2.2, -0.8)), 0.27, 6.2, 0.74),
            (((-1.6, -5.2), (0.2, -4.6), (1.8, -5.4), (3.6, -4.4), (5.2, -3.6)), 0.26, 6.0, 0.28),
            (((-3.6, -0.6), (-2.4, -1.2), (-1.2, -0.4), (0.2, -0.6), (1.6, 0.4)), 0.24, 5.0, 0.92),
            (((-5.8, -3.6), (-4.4, -4.4), (-3.0, -4.2), (-1.8, -5.0), (-0.4, -5.6)), 0.23, 5.0, 0.10),
        ):
            P = catmull([(CX + a, b, 0) for a, b in c], 700)
            d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
            z = heap(P[:, 0], P[:, 1])
            k = 14
            z = np.convolve(np.pad(z, (k, k), "edge"), np.ones(2 * k + 1) / (2 * k + 1), "valid") + r * 0.75
            e = np.clip(np.minimum(d, d[-1] - d) / 1.4, 0, 1)
            P[:, 2] = z - (1 - e * e * (3 - 2 * e)) * 1.5
            s.w.append(dict(P=P, d=d, S=d[-1], W=dict(r=r, L=L), ph=ph, o=None))

    def frame(s, i):
        for w in s.w:
            w["o"] = worm_at(w["o"], w["P"], w["d"], w["S"], w["W"], (w["ph"] + i / s.N) % 1, s.mat, deep=(0, 0, -0.7))


# --- 3. сито ---
class Sieve:
    N = 60

    def __init__(s, threads=0):
        s.sc, soil, C = stage(threads)
        np.random.seed(7)
        gr = mat_soil("gran", dark="#120905", mid="#2a180e", light="#4b301e", wet=0.5)
        G = clods("gran", gr, 10, 0.35, 3)
        s.hk = dict(h=4.4)
        heap_mesh(soil, **s.hk)
        n = 24000
        x, y, z = on_heap(n, front=0.3, **s.hk)
        scatter("hg", np.stack([x, y, z], 1), rrot(n), 0.20 + 0.24 * np.random.rand(n) ** 1.6, G)
        wd = N("wood")
        b = wd.bsdf(Roughness=0.45)
        wd.l(
            wd.ramp(wd.noise(0.6, 8, 0.7, dist=1.5), [(0.2, "#a87642"), (0.55, "#bf8d55"), (1, "#cfa06a")]),
            b.inputs["Base Color"],
        )
        st = N("steel")
        st.bsdf(Metallic=1.0, Roughness=0.32, Base_Color=rgb("#b8b2a6"))
        s.g = link(bpy.data.objects.new("sieve", None))
        s.R = 5.6
        R = s.R
        a = np.linspace(0, math.tau, 121)
        pr = [(R, 0), (R + 0.32, 0), (R + 0.32, 1.7), (R, 1.7)]
        V = [(q[0] * math.cos(t), q[0] * math.sin(t), q[1]) for t in a[:-1] for q in pr]
        F = [
            (i * 4 + j, ((i + 1) % 120) * 4 + j, ((i + 1) % 120) * 4 + (j + 1) % 4, i * 4 + (j + 1) % 4)
            for i in range(120)
            for j in range(4)
        ]
        m = mesh("rim", V, F, False)
        m.materials.append(wd.m)
        o = link(bpy.data.objects.new("rim", m))
        bv = o.modifiers.new("b", "BEVEL")
        bv.width = 0.07
        bv.segments = 3
        o.parent = s.g
        for ax in (0, 1):
            for q in np.linspace(-R + 0.12, R - 0.12, 58):
                l = math.sqrt(R * R - q * q)
                P = (
                    [(q, -l, 0.1 + 0.0), (q, 0, 0.1), (q, l, 0.1)]
                    if ax
                    else [(-l, q, 0.12), (0, q, 0.12), (l, q, 0.12)]
                )
                tube("wire", P, [0.022] * 3, st.m, 5).parent = s.g
        n = 9000
        r = np.sqrt(np.random.rand(n)) * (R - 0.25)
        t = np.random.rand(n) * 6.28
        h = 0.25 + 1.55 * np.clip(1 - (r / R) ** 2, 0, 1) * np.random.rand(n)
        o = scatter(
            "in", np.stack([r * np.cos(t), r * np.sin(t), h], 1), rrot(n), 0.16 + 0.42 * np.random.rand(n) ** 2.5, C
        )
        o.parent = s.g
        n = 1150
        s.n = n
        r = np.sqrt(np.random.rand(n)) * (R - 0.4)
        t = np.random.rand(n) * 6.28
        s.x = CX + r * np.cos(t)
        s.y = r * np.sin(t)
        s.z0 = 9.35
        s.x1 = CX + (s.x - CX) * 0.93 + np.random.normal(0, 0.3, n)
        s.y1 = s.y * 0.93 + np.random.normal(0, 0.3, n)
        s.z1 = heap(s.x1, s.y1, **s.hk)
        s.ph = np.random.rand(n)
        s.rot = rrot(n)
        s.spin = np.random.randint(-2, 3, (n, 3))
        s.sz = 0.15 + 0.17 * np.random.rand(n)
        s.hop = np.random.rand(n) * 0.55
        s.ha = np.random.rand(n) * 6.28
        s.o = scatter("fall", np.stack([s.x, s.y, s.y * 0], 1), s.rot, s.sz, G)

    def frame(s, i):
        t = i / s.N
        s.g.location = (CX + 0.28 * math.sin(math.tau * 2 * t), 0, s.z0 + 0.05 * math.sin(math.tau * 4 * t))
        s.g.rotation_euler = (0.05, 0.035 * math.sin(math.tau * 2 * t + 0.6), 0)
        k = (s.ph + t) % 1
        f = np.clip(k / 0.80, 0, 1)
        q = 0.35 * f + 0.65 * f * f
        z = s.z0 - 0.05 + (s.z1 - s.z0) * q
        x = s.x + (s.x1 - s.x) * f
        y = s.y + (s.y1 - s.y) * f
        b = np.clip((k - 0.80) / 0.20, 0, 1)
        z += s.hop * 4 * b * (1 - b) - b * 0.12
        x += np.cos(s.ha) * b * s.hop * 1.3
        y -= np.abs(np.sin(s.ha)) * b * s.hop * 1.1
        sc = s.sz * np.clip(k / 0.03, 0, 1) * np.clip((1 - k) / 0.02, 0, 1)
        m = s.o.data
        m.vertices.foreach_set("co", np.stack([x, y, z], 1).astype(np.float32).ravel())
        m.attributes["rot"].data.foreach_set(
            "vector", (s.rot + s.spin * math.tau * k[:, None]).astype(np.float32).ravel()
        )
        m.attributes["scl"].data.foreach_set("vector", np.repeat(sc.astype(np.float32), 3))
        m.update()


# --- 4. мешок ---
class Bag:
    N = 46

    def __init__(s, threads=0):
        s.sc, soil, C = stage(threads)
        np.random.seed(8)
        gr = mat_soil("gran", dark="#120905", mid="#2a180e", light="#4b301e", wet=0.5)
        G = clods("gran", gr, 10, 0.35, 3)
        s.hk = dict(h=1.5, R=8.2, p=0.9)
        heap_mesh(soil, **s.hk)
        n = 24000
        x, y, z = on_heap(n, front=0.3, **{**s.hk})
        scatter("hg", np.stack([x, y, z], 1), rrot(n), 0.20 + 0.24 * np.random.rand(n) ** 1.6, G)
        s.bag = card("bag", TEX + "Eco_20.webp", (CX, -0.6, 0), 11.2, 0, -0.10, 0.13)
        s.base = 0.95
        s.G = G
        n = 520
        s.n = n
        a = np.random.rand(n) * 6.28
        r = 3.1 + np.random.rand(n) * 1.1
        s.p0 = np.stack([CX + r * np.cos(a) * 1.05, -0.6 + r * np.sin(a) * 0.42, np.full(n, 1.25)], 1)
        v = 2.2 + 3.6 * np.random.rand(n) ** 1.4
        s.v = np.stack([np.cos(a) * v * 0.62, np.sin(a) * v * 0.5 - 0.8, v * 1.15], 1)
        s.rot = rrot(n)
        s.sp = np.random.normal(0, 5, (n, 3))
        s.sz = 0.11 + 0.16 * np.random.rand(n)
        s.o = scatter("burst", s.p0, s.rot, s.sz, G)

    def frame(s, i):
        T0 = 10
        t = i / FPS
        if i < T0:
            z = 9.5 * (1 - (i / T0) ** 2)
            sq = 1.0
        else:
            k = (i - T0) / FPS
            z = 0
            sq = 1 - 0.075 * math.exp(-k * 7.5) * math.cos(k * 24)
        s.bag.location = (CX, -0.6, s.base + z)
        s.bag.scale = (1 + (1 - sq) * 0.7, 1, sq)
        s.bag.rotation_euler = (0, 0.05 * (z / 9.5), -0.10)
        k = max(0, (i - T0) / FPS)
        g = 13.0
        p = s.p0 + s.v * k
        p[:, 2] -= g * k * k / 2
        h = heap(p[:, 0], p[:, 1], **s.hk) + 0.03
        land = p[:, 2] < h
        if k > 0:
            tl = (s.v[:, 2] + np.sqrt(s.v[:, 2] ** 2 + 2 * g * np.maximum(0.02, s.p0[:, 2] - h))) / g
            q = s.p0 + s.v * np.minimum(k, tl)[:, None]
            q[:, 2] -= g * np.minimum(k, tl) ** 2 / 2
            p = np.where(land[:, None], q, p)
            p[:, 2] = np.maximum(p[:, 2], heap(p[:, 0], p[:, 1], **s.hk) + 0.02)
        sc = s.sz if k > 0 else s.sz * 0
        m = s.o.data
        m.vertices.foreach_set("co", p.astype(np.float32).ravel())
        m.attributes["rot"].data.foreach_set("vector", (s.rot + s.sp * np.minimum(k, 0.7)).astype(np.float32).ravel())
        m.attributes["scl"].data.foreach_set("vector", np.repeat(np.asarray(sc, np.float32), 3))
        m.update()


ALL = dict(leaves=Leaves, worms=Worms, sieve=Sieve, bag=Bag)
REG = dict(leaves=(-9.6, 9.6, -9, 15), worms=(-7.6, 7.6, -7, 6.2), sieve=(-7.6, 7.6, -6, 13), bag=(-6.6, 6.6, -6, 15))
if __name__ == "__main__":
    which = sys.argv[1]
    fr = int(sys.argv[2])
    s = ALL[which](int(sys.argv[3]) if len(sys.argv) > 3 else 0)
    s.frame(fr)
    run(960, 540, 10, OUT + f"p_{which}_{fr}.png", False)
