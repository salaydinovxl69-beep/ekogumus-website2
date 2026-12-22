# Томат: листочек → сложный лист → куст с кистями и корнями
from lib import *


def leaflet(L=1.0, W=0.34, nu=46, nv=13, teeth=4, seed=0, curl=0.35):
    """листочек томата: крупные неровные доли, мягкие края, складка по жилке"""
    r = np.random.RandomState(seed)
    u = np.linspace(0, 1, nu)
    v = np.linspace(-1, 1, nv)
    U, Vv = np.meshgrid(u, v, indexing="ij")
    prof = np.sin(np.pi * np.clip(u, 0, 1) ** 0.62) ** 0.8 * (1 - 0.42 * u) * 1.18
    side = []
    for q in (0, 1):
        ph = r.rand() * 0.5
        k = teeth + r.normal(0, 0.35)
        c = (u * k + ph) % 1
        big = np.where(c < 0.72, (c / 0.72) ** 0.8, (1 - (c - 0.72) / 0.28) ** 0.7)
        c2 = (u * k * 2.3 + ph * 3) % 1
        side.append(
            prof * (1 - 0.34 * (1 - big) * np.sin(np.pi * u) ** 0.35 - 0.07 * (1 - c2) * np.sin(np.pi * u) ** 0.3)
        )
    w = W * np.where(Vv < 0, side[0][:, None], side[1][:, None])
    y = Vv * w
    x = U * L + np.abs(Vv) ** 1.5 * 0.09 * np.sin(np.pi * U) ** 0.8
    lat = (U * teeth * 1.7 - np.abs(Vv) * 1.1) % 1
    vein = np.exp(-(((lat - 0.5) / 0.10) ** 2)) * (np.abs(Vv) > 0.05) * 0.5 * (1 - 0.5 * np.abs(Vv))
    mid = np.exp(-((Vv / 0.06) ** 2))
    ve = np.maximum(vein * np.sin(np.pi * np.clip(U, 0.02, 0.98)), mid)
    wav = 0.035 * np.sin(U * 11 + seed % 7) * Vv**2 * np.sign(Vv + 0.01) + 0.022 * np.sin(
        U * 17 + seed % 5 + Vv * 2
    ) * np.abs(Vv)
    z = (
        0.42 * np.abs(y)
        - 0.30 * np.abs(y) ** 2 / W
        - curl * U**2 * L * 0.62
        + 0.020 * np.cos(lat * 2 * np.pi) * (1 - Vv**2) * np.sin(np.pi * U)
        + wav
        - 0.045 * np.abs(Vv) ** 4
    )
    P = np.stack([x, y, z], -1).reshape(-1, 3)
    return P, grid(nv, nu), ve.ravel(), np.stack([U.ravel(), Vv.ravel() * 0.5 + 0.5], 1)


def rot(a, b, c):
    return np.array(Euler((a, b, c)).to_matrix())


def compound(seed, mat, name, pairs=3, L=1.0, droop=0.55):
    r = np.random.RandomState(seed)
    V = []
    F = []
    A = []
    U = []
    n = 0
    t = np.linspace(0, 1, 24)
    rx = t * L
    rz = 0.10 * np.sin(t * 2.2) - droop * t**2 * 0.55
    ry = 0.05 * np.sin(t * 3 + seed)

    def add(P, f, a, uv):
        nonlocal n
        V.append(P)
        F.append(f + n)
        A.append(a)
        U.append(uv)
        n += len(P)

    # черешок
    sides = 6
    ang = np.linspace(0, math.tau, sides, endpoint=False)
    rr = 0.021 * (1 - 0.65 * t) + 0.004
    T = np.stack([rx, ry, rz], 1)
    ring = np.stack([np.zeros_like(ang), np.cos(ang), np.sin(ang)], 1)
    P = (T[:, None] + rr[:, None, None] * ring[None]).reshape(-1, 3)
    f = np.array(
        [
            (i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
            for i in range(23)
            for j in range(sides)
        ]
    )
    add(P, f, np.ones(len(P)), np.zeros((len(P), 2)))

    def put(at, yaw, size, k, teeth=4):
        P, f, a, uv = leaflet(
            1,
            0.30 + 0.07 * r.rand(),
            20 if size < 0.2 else 46,
            7 if size < 0.2 else 13,
            teeth,
            int(r.randint(1e6)),
            0.15 + 0.8 * r.rand(),
        )
        P = P * size
        M = rot(r.normal(0, 0.22), 0.30 + 0.35 * r.rand(), yaw)
        P = P @ M.T
        c = np.array([np.interp(at, t, rx), np.interp(at, t, ry), np.interp(at, t, rz)])
        add(P + c, f, a, uv)

    put(1.0, r.normal(0, 0.12), 0.46, 0, 4)
    for i in range(pairs):
        at = 0.93 - (i + 0.75) / (pairs + 0.35) * 0.72
        s = 0.37 * (1 - 0.12 * i) * (0.9 + 0.2 * r.rand())
        for sd in (1, -1):
            put(at + r.normal(0, 0.018), sd * (1.05 + 0.18 * r.rand()), s * (0.92 + 0.16 * r.rand()), i)
        if i < pairs:
            for sd in (1, -1):
                put(at - 0.085, sd * (1.25 + 0.2 * r.rand()), 0.11 + 0.05 * r.rand(), i, 2)
    P = np.vstack(V)
    m = mesh(name, P, np.vstack(F), uv=np.vstack(U), attrs={"vein": np.concatenate(A)})
    m.materials.append(mat)
    return bpy.data.objects.new(name, m)


def leaf_mats():
    good = mat_leafy("leafG", [(0.05, "#1d4417"), (0.4, "#2f6a22"), (0.7, "#4b8a2c"), (1, "#7aa83c")], 0.42, 0.42)
    bad = mat_leafy("leafB", [(0.05, "#7c6a2a"), (0.4, "#a08c3a"), (0.7, "#b9ad55"), (1, "#8a9a4a")], 0.35, 0.6)
    return good, bad


def leaf_cols(mat, tag, droop=0.55, n=6):
    return col_of(
        "leaf" + tag,
        [
            compound(100 + i + int(droop * 10), mat, f"lf{tag}{i}", 3 if i % 4 else 4, 1.0, droop * (0.7 + 0.6 * i / n))
            for i in range(n)
        ],
    )


def mat_stem(c="#4f7a30", c2="#86a858"):
    n = N("stem")
    b = n.bsdf(Roughness=0.5)
    n.l(n.ramp(n.noise(3, 3), [(0.3, c), (0.75, c2)]), b.inputs["Base Color"])
    b.inputs["Subsurface Weight"].default_value = 0.12
    b.inputs["Subsurface Radius"].default_value = (0.2, 0.3, 0.1)
    return n.m


def mat_tomato():
    n = N("tomato")
    b = n.bsdf(Roughness=0.2)
    at = n.a("ShaderNodeAttribute", attribute_name="tone", attribute_type="INSTANCER")
    n.l(
        n.ramp(
            at.outputs["Fac"], [(0, "#6f9a3a"), (0.25, "#c9a23a"), (0.45, "#d9541e"), (0.65, "#c8200f"), (1, "#a90f0a")]
        ),
        b.inputs["Base Color"],
    )
    b.inputs["Subsurface Weight"].default_value = 0.18
    b.inputs["Subsurface Radius"].default_value = (0.6, 0.15, 0.08)
    b.inputs["Coat Weight"].default_value = 0.4
    b.inputs["Coat Roughness"].default_value = 0.08
    return n.m


def tomato_col(stem):
    out = []
    mt = mat_tomato()
    for k in range(3):
        n = 48
        m2 = 28
        th = np.linspace(0, math.tau, n, endpoint=False)
        ph = np.linspace(0, math.pi, m2)
        T, Ph = np.meshgrid(th, ph)
        lob = 1 + 0.035 * np.cos(T * (5 + k)) * np.sin(Ph) ** 2
        R = 0.5 * lob * np.sin(Ph)
        Z = 0.45 * np.cos(Ph) - 0.10 * np.exp(-((Ph / 0.42) ** 2))
        V = np.stack([R * np.cos(T), R * np.sin(T), Z], -1).reshape(-1, 3)
        F = [
            (i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n)
            for i in range(m2 - 1)
            for j in range(n)
        ]
        nv = len(V)
        sv = []
        sf = []  # чашелистики
        for q in range(5):
            a = q / 5 * math.tau + 0.2
            for i in range(8):
                t = i / 7
                w = 0.075 * (1 - t) ** 0.7 + 0.004
                rr = 0.03 + t * 0.36
                zz = 0.36 + 0.07 * math.sin(t * 3.0) - 0.10 * t * t + (0.10 * t**3)
                for s in (-1, 1):
                    sv.append((rr * math.cos(a) - s * w * math.sin(a), rr * math.sin(a) + s * w * math.cos(a), zz))
            b = nv + q * 16
            sf += [(b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2) for i in range(7)]
        pn = nv + len(sv)
        pv = []
        for i in range(6):
            for j in range(6):
                a = j / 6 * math.tau
                pv.append((0.026 * math.cos(a) + 0.05 * (i / 5) ** 2, 0.026 * math.sin(a), 0.33 + i * 0.07))
        pf = [
            (pn + i * 6 + j, pn + i * 6 + (j + 1) % 6, pn + (i + 1) * 6 + (j + 1) % 6, pn + (i + 1) * 6 + j)
            for i in range(5)
            for j in range(6)
        ]
        m = mesh(f"tom{k}", np.vstack([V, sv, pv]), F + sf + pf)
        m.materials.append(mt)
        m.materials.append(stem)
        m.polygons.foreach_set("material_index", np.r_[np.zeros(len(F), int), np.ones(len(sf) + len(pf), int)])
        out.append(bpy.data.objects.new(f"tom{k}", m))
    return col_of("tomatoes", out)


def euler_from(x, up=(0, 0, 1), roll=0.0):
    x = Vector(x).normalized()
    y = Vector(up).cross(x)
    y = y.normalized() if y.length > 1e-4 else Vector((0, 1, 0))
    z = x.cross(y)
    return (Matrix((x, y, z)).transposed().to_3x3() @ Matrix.Rotation(roll, 3, "X")).to_euler()


def plant(
    at,
    h,
    leaves,
    stem,
    tomatoes=None,
    seed=1,
    vigor=1.0,
    nleaf=11,
    fruit=0.0,
    leafscale=0.62,
    dry=0.0,
    ripe=0.8,
    lean=0.0,
    turn=0.0,
):
    """at — основание, h — высота; fruit 0..1 — сколько кистей"""
    r = np.random.RandomState(seed)
    at = np.array(at, float)
    k = max(3, int(nleaf))
    C = [
        at
        + np.array(
            [r.normal(0, 0.02) * h * (i > 0) + lean * h * (i / 6) ** 1.6, r.normal(0, 0.015) * h * (i > 0), h * i / 6]
        )
        for i in range(7)
    ]
    P = catmull(C, 90)
    s = np.linspace(0, 1, 90)
    tube(f"stem{seed}", P, h * 0.0125 * vigor * (1 - 0.72 * s) + 0.02, stem, 10)
    pts = []
    ro = []
    sc = []
    tone = []
    fp = []
    fr = []
    fs = []
    ft = []
    for i in range(k):
        t = (i + 0.9) / (k + 0.1)
        t = 0.10 + 0.90 * t**0.92
        p = P[min(89, int(t * 89))]
        a = turn + i * 2.399 + r.normal(0, 0.2)
        age = 1 - t
        el = 0.95 - 1.25 * age - 0.75 * dry * (0.4 + age) + r.normal(0, 0.1)
        d = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)])
        z = (
            h
            * leafscale
            * (0.30 + 0.95 * math.sin(math.pi * min(1, (1 - t) * 1.05 + 0.14)) ** 0.8)
            * (0.9 + 0.2 * r.rand())
        )
        z = max(z, h * 0.18)
        pts.append(p)
        ro.append(tuple(euler_from(d, roll=r.normal(0, 0.2))))
        sc.append(z)
        tone.append(np.clip(0.75 * t + r.normal(0, 0.13) + 0.08, 0, 1))
    for q in range(3):
        a = turn + q * 2.1 + 0.6
        d = np.array([math.cos(a) * 0.6, math.sin(a) * 0.6, 0.85])
        pts.append(P[-1])
        ro.append(tuple(euler_from(d)))
        sc.append(h * leafscale * 0.36)
        tone.append(0.95)
    scatter(f"leaves{seed}", pts, ro, sc, leaves, tone=tone)
    if fruit > 0 and tomatoes:
        nb = max(1, round(4 * fruit))
        for b in range(nb):
            t = 0.24 + 0.52 * b / max(1, 3) + r.normal(0, 0.02)
            p = P[int(t * 89)]
            a = turn - math.pi / 2 + (-1) ** b * (0.55 + 0.25 * r.rand())
            d = np.array([math.cos(a), math.sin(a), 0])
            L = h * 0.20
            q = np.linspace(0, 1, 24)[:, None]
            B = p + d * L * q * 1.05 + np.array([0, 0, 1]) * L * (0.28 * q - 1.05 * q**2.2)
            tube(f"truss{seed}{b}", B, np.linspace(0.0062, 0.0035, 24) * h, stem, 7)
            m = int(5 + 2 * r.rand())
            for j in range(m):
                u = 0.45 + 0.55 * j / (m - 1)
                c = B[int(u * 23)]
                sd = (-1) ** j
                side = np.array([-d[1], d[0], 0]) * sd
                size = h * 0.088 * (1 - 0.28 * j / m) * (0.9 + 0.2 * r.rand())
                o = c + side * size * 0.62 + np.array([0, 0, -size * 0.5])
                fp.append(o)
                fr.append((r.normal(0, 0.3), r.normal(0, 0.3) + 0.2, r.rand() * 6))
                fs.append(size)
                ft.append(np.clip(ripe * 1.05 - 0.13 * j * (1 + 0.5 * b) + r.normal(0, 0.06) - 0.08 * b, 0, 1))
        scatter(f"fruit{seed}", fp, fr, fs, tomatoes, tone=ft)


def mat_root(c="#d9c4a0"):
    n = N("root")
    b = n.bsdf(Roughness=0.55)
    n.l(n.ramp(n.noise(2.5, 4), [(0.3, "#7d6242"), (0.7, c)]), b.inputs["Base Color"])
    b.inputs["Subsurface Weight"].default_value = 0.25
    b.inputs["Subsurface Radius"].default_value = (0.3, 0.2, 0.1)
    return n.m


def smooth(a, k=9):
    q = np.pad(a, (k, k), "edge")
    return np.convolve(q, np.ones(2 * k + 1) / (2 * k + 1), "valid")


def roots(at, depth, spread, mat, surf, n=9, seed=1, r0=0.075, lat=16, squeeze=1.0):
    """surf(x,z) → y поверхности разреза; корни стелются по ней"""
    r = np.random.RandomState(seed)
    at = np.array(at, float)
    for i in range(n):
        side = (i / (n - 1) * 2 - 1) if n > 1 else 0
        L = depth * (1 - 0.45 * abs(side)) * (0.75 + 0.35 * r.rand())
        m = 9
        a = side * 0.95 + r.normal(0, 0.08)
        x, z = at[0], at[2]
        C = []
        for j in range(m):
            C.append((x, 0, z))
            a = a * 0.80 + r.normal(0, 0.24)
            st = L / m
            x += math.sin(a) * st * spread / depth * 1.5
            z -= math.cos(a) * st
        P = catmull(C, 110)
        s = np.linspace(0, 1, 110)
        rr = r0 * (1 - 0.86 * s) * (0.75 + 0.5 * r.rand()) + 0.012
        P[:, 1] = smooth(surf(P[:, 0], P[:, 2])) - rr * 0.9 - 0.16 + 0.07 * np.sin(s * 15 + i) * (s > 0.15)
        tube(f"root{seed}_{i}", P, rr, mat, 8)
        for q in range(lat):
            u = 0.12 + 0.85 * r.rand()
            c = P[int(u * 109)]
            sd = 1 if r.rand() > 0.5 else -1
            l = depth * (0.10 + 0.22 * r.rand()) * (1.1 - u)
            b = a0 = sd * (0.9 + 0.5 * r.rand())
            x, z = c[0], c[2]
            D = []
            for j in range(6):
                D.append((x, 0, z))
                b = b * 0.86 + r.normal(0, 0.28)
                x += math.sin(b) * l / 6
                z -= math.cos(b) * l / 6
            Q = catmull(D, 40)
            s2 = np.linspace(0, 1, 40)
            r2 = r0 * 0.36 * (1 - u * 0.6) * (1 - 0.85 * s2) + 0.008
            Q[:, 1] = smooth(surf(Q[:, 0], Q[:, 2])) - r2 * 0.9 - 0.13 + 0.05 * np.sin(s2 * 9 + q)
            tube(f"lat{seed}_{i}_{q}", Q, r2, mat, 5)
