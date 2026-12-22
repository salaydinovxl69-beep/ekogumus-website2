# Первый экран: разрез земли, томаты, упаковка. 36×19 единиц, линия земли на 6 единиц выше низа.
import sys
from soilkit import *

W = 36.0
H = 19.0
G = 6.0


def surface(x):
    x = np.asarray(x, float)
    return (fbm(x + 20, x * 0 + 3, 0.12, 8) - 0.5) * 0.9


def worm_paths():
    """каждый червь выходит из земли, ползёт по срезу и уходит обратно"""
    return [
        dict(c=((-14.6, -2.0), (-13, -3.0), (-11, -2.5), (-9.2, -3.6), (-7.2, -3.0), (-5.6, -4.0)), r=0.27, L=7.4),
        dict(c=((-1.2, -4.6), (0.4, -3.6), (2.2, -4.0), (3.6, -3.0), (5.4, -3.5)), r=0.24, L=6.2),
        dict(c=((9.0, -4.2), (10.6, -5.0), (12.4, -4.1), (14.2, -4.7), (15.8, -3.4)), r=0.25, L=6.4),
    ]


def clear_label(name):
    """убирает листья, которые свесились на название мешка"""
    import bmesh

    me = bpy.data.objects[name].data
    rot, scl = me.attributes["rot"].data, me.attributes["scl"].data

    def tip(i):
        return me.vertices[i].co + Euler(rot[i].vector).to_matrix() @ Vector((1, 0, -0.2)) * scl[i].vector.x

    bad = [i for i in range(len(me.vertices)) if (lambda t: t.x > 5.9 and t.y < 4.2 and 3 < t.z < 10.5)(tip(i))]
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in bad], context="VERTS")
    bm.to_mesh(me)
    bm.free()


def build(worms=True, threads=0):
    sc = reset(3)
    if threads:
        sc.render.threads_mode = "FIXED"
        sc.render.threads = threads
    soil = mat_soil(dark="#150c07", mid="#321d11", light="#553622")
    surf, top, C = soil_wall(W + 4, G + 2.5, soil, surface=surface, stones=14, crumbs=(7600, 95000))
    f = ground(W + 6, 16, soil, top, C=C)
    keep = lambda x, y: ~(
        (np.abs(x - 10.1) < 2.9) & (np.abs(y - 2.6) < 1.1) | (np.abs(x - 14.3) < 1.7) & (np.abs(y - 1.9) < 0.9)
    )
    grass(W + 6, 15, f, 6500, (0.6, 2.2), mask=keep)
    grass(W + 30, 40, lambda x, y: 0 * x - 0.3, 9000, (1.2, 2.6), y0=13, seed=8)
    good, _ = leaf_mats()
    st = mat_stem()
    Lg = leaf_cols(good, "G")
    T = tomato_col(st)
    g = lambda x, y: (x, y, float(f(x, y)) - 0.2)
    plant(g(3.5, 4.4), 9.7, Lg, st, T, 4, 1.1, 19, 1.0, 0.45, 0, 0.95, -0.01)
    plant(g(4.0, 5.4), 7.6, Lg, st, None, 14, 0.8, 13, 0, 0.46, 0, 0.7, 0.07, 1.4)
    plant(g(17.2, 6.6), 9.0, Lg, st, T, 9, 1.0, 18, 0.8, 0.45, 0, 0.7, 0, 1.0)
    plant(g(17.6, 7.4), 7.0, Lg, st, None, 19, 0.8, 12, 0, 0.46, 0, 0.7, -0.05, 0.2)
    plant(g(0.1, 8.2), 5.0, Lg, st, None, 5, 1, 13, 0, 0.5)
    plant(g(12.2, 9.5), 7.4, Lg, st, None, 25, 0.9, 15, 0, 0.46, 0, 0.7, 0, 2.0)
    card("bag", TEX + "Eco_20.webp", (10.1, 2.2, float(f(10.1, 2.2)) - 0.12), 8.3, 0, -0.05, 0.13)
    card("can", TEX + "Nano_10.webp", (14.3, 1.5, float(f(14.3, 1.5)) - 0.1), 4.9, 0, -0.10, 0.16, 0.3)
    clear_label("leaves4")
    rm = mat_root("#bfa47c")
    roots((3.5, 0, 0.15), 5.4, 5.6, rm, surf, 9, 2, 0.06, 18)
    roots((16.6, 0, 0.1), 4.2, 3.6, rm, surf, 6, 5, 0.05, 12)
    world("#d5e4ee", 0.62)
    sun((-0.58, 0.45, -0.78), 4.0, 2.4)
    area((13, -26, 14), (4, 0, -1), 18, 2100, "#fff0dc")
    look(sc, "Medium High Contrast")
    d = 100
    camera((0, -d, 9), (0, 0, H / 2 - G), 36 * d / W * 1.0, 7, d + 1.5)
    return sc, surf, top


PH = (0.44, 0.64, 0.28)


def box(w, m=1.0):
    x = [c[0] for c in w["c"]]
    z = [c[1] for c in w["c"]]
    return min(x) - m, max(x) + m, min(z) - m, max(z) + m


if __name__ == "__main__":
    sc, surf, top = build()
    wm = mat_worm()
    for i, w in enumerate(worm_paths()):
        worm_at(None, *worm_line(w, surf), w, PH[i], wm)
    run(1200, 633, 20, OUT + "hero_t.png", True)
