# extra.py good|bad|turf|g0..g4 ширина spp потоки [файл]
import sys
from soilkit import *

what, WW, spp, th = sys.argv[1], *map(int, sys.argv[2:5])
out = OUT + (sys.argv[5] if len(sys.argv) > 5 else "x_" + what) + ".png"
sc = reset(4)
sc.render.threads_mode = "FIXED"
sc.render.threads = th


def light():
    world("#d5e4ee", 0.62)
    sun((-0.58, 0.45, -0.78), 4.0, 2.4)
    area((13, -26, 14), (4, 0, -1), 18, 2100, "#fff0dc")
    look(sc, "Medium High Contrast")


def surface(x):
    x = np.asarray(x, float)
    return (fbm(x + 60, x * 0 + 7, 0.12, 8) - 0.5) * 0.7


PX = (-14.4, -7.2, 0, 7.2, 14.4)
if what in ("good", "bad"):
    W, H, G = 36.0, 16.8, 7.0
    if what == "good":
        soil = mat_soil(dark="#150c07", mid="#321d11", light="#553622")
        surf, top, C = soil_wall(W + 4, G + 2.5, soil, surface=surface, stones=8, crumbs=(8200, 105000), seed=2)
        f = ground(W + 6, 16, soil, top, C=C)
        grass(W + 6, 14, f, 3600, (0.4, 1.5))
        grass(W + 30, 40, lambda x, y: 0 * x - 0.3, 8000, (0.8, 1.9), y0=13, seed=8)
        good, _ = leaf_mats()
        st = mat_stem()
        Lg = leaf_cols(good, "G")
        T = tomato_col(st)
        rm = mat_root("#c4aa82")
        for i, x in enumerate(PX):
            h = 7.3 + [0.2, -0.4, 0.3, -0.1, 0.1][i]
            plant((x, 2.4, float(f(x, 2.4)) - 0.2), h, Lg, st, T, 30 + i, 1.05, 17, 1.0, 0.40, 0, 0.95, 0, i * 1.3)
            plant(
                (x + 0.5, 3.2, float(f(x + 0.5, 3.2)) - 0.2),
                h * 0.78,
                Lg,
                st,
                None,
                50 + i,
                0.8,
                11,
                0,
                0.42,
                0,
                0.7,
                0.05,
                i * 2.1,
            )
            roots((x, 0, 0.1), 6.2, 5.4, rm, surf, 10, 60 + i, 0.062, 20)
        wm = mat_worm()
        for i, (c, r) in enumerate(
            (
                (((-12.2, -3.4), (-11, -4.6), (-9.4, -3.8), (-7.8, -5.0)), 0.24),
                (((-4.6, -5.2), (-3.4, -4.2), (-1.8, -5.0), (-0.4, -4.4)), 0.23),
                (((2.6, -2.6), (3.6, -3.6), (5.0, -3.0), (6.0, -4.4)), 0.24),
                (((9.4, -4.6), (10.8, -5.4), (12.2, -4.4), (13.6, -5.2)), 0.23),
            )
        ):
            P = catmull([(a, 0, b) for a, b in c], 400)
            P[:, 1] = smooth(surf(P[:, 0], P[:, 2]), 14) - r * 0.62
            tube(f"w{i}", P, worm_radius(400, r), wm, 20, 0.055, 95)
    else:
        soil = mat_soil("dry", dark="#7d6046", mid="#a5835f", light="#cbaa84", wet=0.15)
        res = 22
        nx = int((W + 4) * res)
        nz = int((G + 2.5) * res)
        xs = np.linspace(-W / 2 - 2, W / 2 + 2, nx)
        tp = surface(xs)
        zz = np.linspace(0, 1, nz)
        Z = -(G + 2.5) + (tp[None] + G + 2.5) * zz[:, None]
        X = np.repeat(xs[None], nz, 0)
        dep = tp[None] - Z
        # глыбы: ячейки Вороного, трещины сверху шире
        r = np.random.RandomState(3)
        n = 230
        cx = r.uniform(-W / 2 - 3, W / 2 + 3, n)
        cz = -r.rand(n) ** 1.25 * (G + 3)
        wx = X + (fbm(X + 5, Z + 5, 0.9, 2) - 0.5) * 1.1
        wz = Z + (fbm(X + 25, Z + 5, 0.9, 4) - 0.5) * 1.1
        f1 = np.full(X.shape, 9e9)
        f2 = f1.copy()
        idx = np.zeros(X.shape, int)
        for i in range(n):
            d = np.hypot((wx - cx[i]) * 1.25, (wz - cz[i]) * 0.8)
            m = d < f1
            f2 = np.where(m, f1, np.minimum(f2, d))
            f1 = np.where(m, d, f1)
            idx = np.where(m, i, idx)
        e = f2 - f1
        wd = np.clip(0.30 - 0.030 * dep, 0.05, 0.30)
        crack = np.clip(1 - e / wd, 0, 1) ** 0.6
        blk = r.rand(n)[idx]
        D = (
            (blk - 0.5) * 0.42
            + crack * 1.5 * np.clip(1.1 - dep * 0.09, 0.25, 1)
            + (fbm(X + 50, Z + 50, 1.6, 7) - 0.5) * 0.35
            + np.clip(1 - dep / 0.5, 0, 1) ** 2 * 0.5
        )
        m = mesh("wall", np.stack([X, D, Z], -1).reshape(-1, 3), grid(nx, nz))
        m.materials.append(soil)
        link(bpy.data.objects.new("wall", m))
        topf = lambda q: np.interp(q, xs, tp)
        C = clods("clod", soil, 12, 0.6, 3)
        surf = lambda px, pz: D[
            np.clip((np.asarray(pz) + G + 2.5) / (np.interp(px, xs, tp) + G + 2.5) * (nz - 1), 0, nz - 1).astype(int),
            np.clip((np.asarray(px) - xs[0]) / (xs[-1] - xs[0]) * (nx - 1), 0, nx - 1).astype(int),
        ]
        k = 5200
        px = r.uniform(-W / 2 - 2, W / 2 + 2, k)
        pz = topf(px) - r.rand(k) * (G + 2.4)
        q = 0.05 + 0.3 * r.rand(k) ** 3
        scatter("dc", np.stack([px, surf(px, pz) - q * 0.1, pz], 1), rrot(k), q, C)
        f = ground(W + 6, 16, soil, topf, C=C, n=2600, smax=0.7)
        dry = [(0, "#8a7440"), (0.5, "#b59c62"), (1, "#d2bf8c")]
        grass(W + 6, 13, f, 560, (0.4, 1.3), stops=dry)
        grass(W + 30, 40, lambda x, y: 0 * x - 0.3, 2600, (0.5, 1.4), y0=13, seed=8, stops=dry)
        _, bad = leaf_mats()
        st = mat_stem("#8f8748", "#b5a868")
        Lb = leaf_cols(bad, "B", 0.95)
        rm = mat_root("#a88f68")
        for i, x in enumerate(PX):
            plant(
                (x, 2.4, float(f(x, 2.4)) - 0.15),
                4.9 + [0.3, -0.5, 0.1, -0.2, 0.2][i],
                Lb,
                st,
                None,
                30 + i,
                0.75,
                8,
                0,
                0.40,
                0.8,
                0.7,
                0.04 * (-1) ** i,
                i * 1.3,
            )
            roots((x, 0, 0.05), 2.2, 2.0, rm, surf, 5, 60 + i, 0.05, 7)
    light()
    d = 100
    camera((0, -d, 9), (0, 0, H / 2 - G), 36 * d / W, 7, d + 1.5)
    run(WW, round(WW * H / W), spp, out, True)
elif what in ("turf", "edge"):
    W, H = 48.0, 4.4
    soil = mat_soil(dark="#150c07", mid="#321d11", light="#553622")
    surf, top, C = soil_wall(
        W + 4, 1.0, soil, surface=lambda x: surface(x) * 0.7, stones=0, crumbs=(700, 14000), seed=6
    )
    n = 9000
    px = np.random.uniform(-W / 2 - 1, W / 2 + 1, n)
    q = np.random.rand(n) ** 2.6
    pz = -0.75 - q * (0.55 + 1.0 * vnoise(px + 9, px * 0, 0.45, 3))
    s = (0.07 + 0.46 * np.random.rand(n) ** 2.2) * (1 - q * 0.55)
    scatter("hang", np.stack([px, np.random.uniform(-0.2, 0.5, n), pz], 1), rrot(n), s, C)
    f = ground(W + 6, 10, soil, top, C=C)
    what == "turf" and grass(W + 6, 10, f, 8200, (0.5, 1.9), seed=12)
    light()
    d = 100
    camera((0, -d, 9), (0, 0, H / 2 - 2.3), 36 * d / W, None)
    run(WW, round(WW * H / W), spp, out, True)
else:
    g = int(what[1])
    W, H = 12.0, 14.0
    soil = mat_soil(dark="#150c07", mid="#321d11", light="#553622")
    C = clods("clod", soil, 14, 0.75, 3)
    good, _ = leaf_mats()
    st = mat_stem()
    Lg = leaf_cols(good, "G")
    T = tomato_col(st)
    n = 5200
    r = np.sqrt(np.random.rand(n))
    a = np.random.rand(n) * math.tau
    h = lambda r: 1.0 * (1 - r**2.2)
    q = 0.10 + 0.62 * np.random.rand(n) ** 2.6
    scatter(
        "mound",
        np.stack([r * np.cos(a) * 3.5, r * np.sin(a) * 2.0, h(r) * np.random.rand(n) ** 0.3 - 0.1], 1),
        rrot(n),
        q,
        C,
    )
    HT = (1.6, 3.6, 6.0, 8.2, 9.6)[g]
    NL = (3, 7, 12, 16, 19)[g]
    plant(
        (0, 0, 0.75),
        HT,
        Lg,
        st,
        T if g > 2 else None,
        70 + g,
        (1.7, 1.3, 1.1, 1.05, 1.05)[g],
        NL,
        (0, 0, 0, 0.6, 1.0)[g],
        (0.75, 0.56, 0.46, 0.42, 0.40)[g],
        0,
        (0, 0, 0, 0.35, 1.0)[g],
        0,
        0.4 + g,
    )
    if g > 1:
        plant((0.45, 0.8, 0.7), HT * 0.74, Lg, st, None, 90 + g, 0.85, int(NL * 0.65), 0, 0.44, 0, 0.7, 0.05, 1.9 + g)
    light()
    d = 100
    camera((0, -d, 9), (0, 0, H / 2 - 0.8), 36 * d / H)
    run(round(WW), round(WW * H / W), spp, out, True)
