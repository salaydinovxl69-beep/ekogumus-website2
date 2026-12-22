# seq.py сцена k P ширина spp шаг папка — кадры i%P==k; рисуется только область движения
import sys
from soilkit import *
from bpy_extras.object_utils import world_to_camera_view as w2c

name, k, P, WW, spp, step, out = sys.argv[1], *map(int, sys.argv[2:7]), sys.argv[7]
os.makedirs(out, exist_ok=True)


def lighten(b):
    # для червя нужна только земля вокруг него: трава, кусты и дальние комки не видны
    import bmesh

    for o in list(bpy.data.objects):
        n = o.name
        if o.type == "MESH" and o.users_scene and not n.startswith(("wall", "cr", "rim", "st")) or n.startswith("stem"):
            bpy.data.objects.remove(o)
    for n in [
        o.name
        for o in bpy.data.objects
        if o.users_scene and o.type == "MESH" and o.name.startswith(("cr", "rim", "st"))
    ]:
        me = bpy.data.objects[n].data
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.delete(
            bm, geom=[v for v in bm.verts if not (b[0] < v.co.x < b[1] and b[2] < v.co.z < b[3])], context="VERTS"
        )
        bm.to_mesh(me)
        bm.free()


if name.startswith("hero"):
    import hero

    i = int(name[4:])
    sc, surf, top = hero.build(threads=1)
    w = hero.worm_paths()[i]
    lighten(hero.box(w, 3.0))
    wm = mat_worm()
    L = hero.worm_line(w, surf)
    st = {"o": None}
    N = 144
    HH = round(WW * hero.H / hero.W)

    def frame(f):
        st["o"] = worm_at(st["o"], *L, w, (hero.PH[i] + f / N) % 1, wm)

    x0, x1, z0, z1 = hero.box(w)
    pts = [(x, 0, z) for x in (x0, x1) for z in (z0, z1)]
    alpha = True
else:
    import proc

    s = proc.ALL[name](1)
    sc = s.sc
    N = s.N
    HH = round(WW * 9 / 16)
    frame = s.frame
    a, b, z0, z1 = proc.REG[name]
    pts = [(proc.CX + x, 0, z) for x in (a, b) for z in (z0, z1)]
    alpha = False
bpy.context.view_layer.update()
q = [w2c(sc, sc.camera, Vector(p)) for p in pts]
r = sc.render
cl = lambda v: min(1, max(0, v))
r.border_min_x = cl(min(p.x for p in q))
r.border_max_x = cl(max(p.x for p in q))
r.border_min_y = cl(min(p.y for p in q))
r.border_max_y = cl(max(p.y for p in q))
if k == 0:
    open(out + "/box.txt", "w").write(
        " ".join(map(str, (WW, HH, round(r.border_min_x * WW), HH - round(r.border_max_y * HH))))
    )
sc.cycles.max_bounces = 4
sc.cycles.diffuse_bounces = 2
sc.cycles.adaptive_threshold = 0.05
if k == 0 and not name.startswith("hero") and not os.path.exists(out + "/plate.png"):
    frame(0)
    run(WW, HH, spp, out + "/plate.png", False)
r.use_border = True
r.use_crop_to_border = True
for j, f in enumerate(range(0, N, step)):
    if j % P != k:
        continue
    p = f"{out}/{f:04d}.png"
    if os.path.exists(p):
        continue
    frame(f)
    run(WW, HH, spp, p, alpha)
print("DONE", name, k, flush=True)
