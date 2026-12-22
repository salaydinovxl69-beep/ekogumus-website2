# still.py plate|nobag потоки spp [ширина] — первый экран с упаковкой и без неё
import sys
from soilkit import *

what = sys.argv[1]
th = int(sys.argv[2])
import hero

sc, surf, top = hero.build(threads=th)
w = int(sys.argv[4]) if len(sys.argv) > 4 else 2400
h = round(w * hero.H / hero.W)
if what == "nobag":
    for n in ("bag", "can"):
        bpy.data.objects[n].visible_camera = False
    r = sc.render
    r.use_border = True
    r.use_crop_to_border = False
    r.border_min_x = 0
    r.border_max_x = 1
    r.border_min_y = 0.28
    r.border_max_y = 1
run(w, h, int(sys.argv[3]), OUT + f"hero_{what}.png", True)
