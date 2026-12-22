from plant import *


def soil_wall(
    W, H, mat, res=20, seed=1, amp=1.0, x0=0.0, crumbs=(4200, 60000), C=None, stones=26, surface=None, buried=0.3
):
    """стенка разреза + россыпь крошек; surface(x) — рельеф верхнего края. Возвращает surf(x,z)"""
    nx = int(W * res)
    nz = int(H * res)
    xs = np.linspace(x0 - W / 2, x0 + W / 2, nx)
    top = surface(xs) if surface else np.zeros(nx)
    zz = np.linspace(0, 1, nz)
    Z = -H + (top[None] + H) * zz[:, None]
    X = np.repeat(xs[None], nz, 0)
    D = ((fbm(X + 50, Z + 50, 0.22, seed) - 0.5) * 2.4 + (fbm(X + 50, Z + 50, 1.1, seed + 3) - 0.5) * 0.9) * amp
    # верхняя кромка заворачивается вглубь, а не режется ножом
    D += np.clip(1 - (top[None] - Z) / 0.7, 0, 1) ** 2 * 0.8
    m = mesh("wall", np.stack([X, D, Z], -1).reshape(-1, 3), grid(nx, nz))
    m.materials.append(mat)
    link(bpy.data.objects.new("wall", m))

    def surf(px, pz):
        px = np.asarray(px, float)
        pz = np.asarray(pz, float)
        i = np.clip((px - (x0 - W / 2)) / W * (nx - 1), 0, nx - 1).astype(int)
        t = top[i]
        j = np.clip((pz + H) / (t + H) * (nz - 1), 0, nz - 1).astype(int)
        return D[j, i]

    topf = lambda px: np.interp(px, xs, top)
    C = C or clods("clod", mat, 14, 0.75, 3)
    n1, n2 = crumbs
    # размеры: много пыли, мало крупных комков, комки собраны в гнёзда
    for n, lo, hi, p, cl in ((n1, 0.16, 0.85, 2.6, 0.9), (n2, 0.05, 0.24, 1.7, 0.0)):
        px = x0 + np.random.uniform(-W / 2, W / 2, n)
        t = topf(px)
        pz = t - np.random.rand(n) * (H + t)
        keep = vnoise(px + 70, pz + 70, 0.55, seed + 9) > np.random.rand(n) * cl
        px, pz = px[keep], pz[keep]
        k = len(px)
        s = lo + (hi - lo) * np.random.rand(k) ** p
        scatter(f"cr{n}", np.stack([px, surf(px, pz) - s * (0.42 - buried) * np.random.rand(k), pz], 1), rrot(k), s, C)
    # крошки по верхней кромке
    n = int(W * 46)
    px = x0 + np.random.uniform(-W / 2, W / 2, n)
    s = 0.06 + 0.42 * np.random.rand(n) ** 3
    scatter("rim", np.stack([px, np.random.uniform(-0.15, 1.3, n) + 0.5, topf(px) + s * 0.12 - 0.06], 1), rrot(n), s, C)
    if stones:
        st = clods("stone", mat_stone(), 7, 0.22, 4, 0.72)
        px = x0 + np.random.uniform(-W / 2, W / 2, stones)
        pz = topf(px) - 0.8 - np.random.rand(stones) * (H - 1)
        s = 0.18 + np.random.rand(stones) ** 3 * 0.75
        scatter("st", np.stack([px, surf(px, pz) - s * 0.22, pz], 1), rrot(stones), s, st)
    return surf, topf, C


def ground(W, depth, mat, topf, x0=0.0, y0=0.6, seed=5, C=None, n=3000, res=9, smax=0.5):
    nx = int(W * res)
    ny = int(depth * res * 0.6)
    gx = np.linspace(x0 - W / 2, x0 + W / 2, nx)
    gy = y0 + np.linspace(0, 1, ny) ** 1.4 * depth
    X, Y = np.meshgrid(gx, gy)
    Zg = (fbm(X + 9, Y + 9, 0.3, seed) - 0.5) * 1.2 * np.clip((Y - y0) / 2, 0, 1) + topf(X) - 0.05
    m = mesh("top", np.stack([X, Y, Zg], -1).reshape(-1, 3), grid(nx, ny))
    m.materials.append(mat)
    link(bpy.data.objects.new("top", m))
    f = lambda x, y: (fbm(x + 9, y + 9, 0.3, seed) - 0.5) * 1.2 * np.clip((y - y0) / 2, 0, 1) + topf(x) - 0.05
    if n:
        px = x0 + np.random.uniform(-W / 2, W / 2, n)
        py = y0 + np.random.rand(n) ** 1.8 * depth
        s = 0.06 + smax * np.random.rand(n) ** 3
        scatter("gcr", np.stack([px, py, f(px, py)], 1), rrot(n), s, C)
    return f


def grass(W, depth, f, n, h=(1.2, 4.2), x0=0.0, y0=0.35, mask=None, seed=3, stops=None):
    r = np.random.RandomState(seed)
    g = mat_leafy(
        "grass",
        stops or [(0.0, "#26440f"), (0.35, "#3f6b1c"), (0.65, "#6f9333"), (0.9, "#a8a956"), (1, "#c2b277")],
        0.5,
        0.38,
    )
    B = blade_variants(g, 14)
    px = x0 + r.uniform(-W / 2, W / 2, n)
    py = y0 + r.rand(n) ** 1.25 * depth
    d = fbm(px + 31, py + 31, 0.35, seed + 4)
    keep = d > 0.36 + 0.22 * r.rand(n)
    if mask is not None:
        keep &= mask(px, py)
    px, py, d = px[keep], py[keep], d[keep]
    k = len(px)
    hh = h[0] + (h[1] - h[0]) * r.rand(k) ** 1.7 * np.clip((d - 0.3) * 3.2, 0.25, 1.2)
    ro = np.stack([r.normal(0, 0.22, k), r.normal(0, 0.22, k), r.rand(k) * math.tau], 1)
    sc = np.stack([hh, hh * 0.62, hh], 1)
    return scatter("grass", np.stack([px, py, f(px, py) - 0.12], 1), ro, sc, B, tone=np.clip(r.beta(2, 3, k), 0, 1))


def card(name, png, at, h, ratio, yaw=0.0, bulge=0.12, rough=0.38):
    """фото упаковки на выпуклой поверхности: объём, блик и тень настоящие"""
    img = bpy.data.images.load(png)
    w, hh = img.size
    a = np.empty(w * hh * 4, np.float32)
    img.pixels.foreach_get(a)
    A = a.reshape(hh, w, 4)[..., 3] > 0.5
    nx = 90
    ny = 120
    W = h * w / hh
    ix = np.clip((np.linspace(0, 1, nx) * (w - 1)).astype(int), 0, w - 1)
    iy = np.clip((np.linspace(0, 1, ny) * (hh - 1)).astype(int), 0, hh - 1)
    M = A[np.ix_(iy, ix)].astype(float)
    X, Zz = np.meshgrid(np.linspace(-W / 2, W / 2, nx), np.linspace(0, h, ny))
    # выпуклость от расстояния до края силуэта
    dl = np.zeros_like(M)
    for j in range(ny):
        q = np.where(M[j] > 0)[0]
        if len(q):
            c = (q[0] + q[-1]) / 2
            hw = max(1, (q[-1] - q[0]) / 2)
            dl[j] = np.clip(1 - ((np.arange(nx) - c) / hw) ** 2, 0, 1) ** 0.5
    v = np.linspace(0, 1, ny)[:, None]
    B = dl * np.clip(np.minimum(v / 0.10, (1 - v) / 0.10), 0, 1) ** 0.5
    Y = -B * bulge * h * 1.3
    m = mesh(
        name,
        np.stack([X, Y, Zz], -1).reshape(-1, 3),
        grid(nx, ny),
        uv=np.stack([(X / W + 0.5).ravel(), (Zz / h).ravel()], 1),
    )
    n = N(name)
    t = n.a("ShaderNodeTexImage", interpolation="Cubic")
    t.image = img
    b = n.a("ShaderNodeBsdfPrincipled")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = 0.3
    n.l(t.outputs[0], b.inputs["Base Color"])
    n.l(t.outputs[0], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 0.22
    tr = n.a("ShaderNodeBsdfTransparent")
    mx = n.a("ShaderNodeMixShader")
    n.l(t.outputs[1], mx.inputs[0])
    n.l(tr.outputs[0], mx.inputs[1])
    n.l(b.outputs[0], mx.inputs[2])
    n.l(mx.outputs[0], n.out.inputs[0])
    m.materials.append(n.m)
    o = link(bpy.data.objects.new(name, m))
    o.location = at
    o.rotation_euler = (0, 0, yaw)
    return o


def run(W, H, spp, path, alpha=True, exposure=0.0):
    bpy.context.scene.view_settings.exposure = exposure
    render(path, W, H, spp, alpha)
