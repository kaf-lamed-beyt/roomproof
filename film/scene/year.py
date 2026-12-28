# the rewind: a year in the Lagos room, run backwards. built on rooms/lagos.py, so it lands on the exact move-in photo.
# year.py <out folder> <width> <samples> [frame ...]   no frames named means all of them
import sys, os, math, random, json
OUT, WIDTH, SAMPLES = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ONLY = [int(a) for a in sys.argv[4:]]
ROOMS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../rooms")
sys.argv = ["lagos.py", "before", str(WIDTH), str(SAMPLES), "/tmp/x.png"]
src = open(f"{ROOMS}/lagos.py").read().replace("bpy.ops.render.render(write_still=True)", "").replace("os.path.dirname(os.path.abspath(__file__))", repr(ROOMS))
exec(src)
random.seed(11)
FPS, NF = 30, 228            # 7.6 s
MOVE_IN, MOVE_OUT = 3, 360  # day of the year: 4 January and 27 December
S.render.resolution_x, S.render.resolution_y = WIDTH, WIDTH*9//16
S.render.use_persistent_data = os.environ.get('KEEP','1') == '1'; cy.denoising_use_gpu = os.environ.get('DN','cpu') == 'gpu'; pr.kernel_optimization_level = os.environ.get('KO','OFF'); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.max_bounces = 6; cy.diffuse_bounces = 4
S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 95
sash = [o for o in S.objects if o.type == "MESH" and abs(o.location.y-(RY+.1425)) < .003 and z0 < o.location.z < z1]

# ---- materials
def fabric(name, col, scale=420, b=.5): return mat(name, col, .95, bump=b, bscale=scale)
sofaM = fabric("sofa", (.055,.115,.10)); cushA = fabric("ca", (.62,.27,.07)); cushB = fabric("cb", (.70,.62,.48)); throw = fabric("throw", (.66,.55,.40), 200, .9)
card = mat("card", (.40,.255,.135), .85, bump=.1, bscale=300); tape = mat("tape", (.52,.40,.22), .3); oak = mat("oak", (.34,.18,.08), .4); blackM = mat("blk", (.02,.02,.022), .35); clay = mat("clay", (.45,.17,.08), .8)
leaf = mat("leaf", (.035,.13,.035), .45); pine_ = mat("pinet", (.02,.075,.03), .8); linen = fabric("linen", (.68,.60,.48), 260); sheer = fabric("cur", (.60,.47,.33), 300, .3); cloth1 = fabric("c1", (.10,.18,.36)); cloth2 = fabric("c2", (.72,.70,.66)); cloth3 = fabric("c3", (.55,.10,.08))
def glow(name, col, e):
    m = mat(name, col, .4); b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Color"].default_value = (*col,1); b.inputs["Emission Strength"].default_value = e; return m
shade = glow("shade", (1,.72,.42), 0); fairy = [glow(f"f{i}", c, 2.2) for i, c in enumerate([(1,.55,.15),(1,.12,.06),(.15,.5,1),(.2,1,.3)])]
rugM = mat("rug", rough=1, bump=.9, bscale=260); k = N(rugM); X, Y, Z = k.xyz(k.pos())[:3]
stripe = k.math("GREATER_THAN", k.math("FRACT", k.math("MULTIPLY", Y, 3.1)), .72); zig = k.math("GREATER_THAN", k.math("FRACT", k.math("ADD", k.math("MULTIPLY", Y, 3.1), k.math("MULTIPLY", k.math("PINGPONG", X, .12), 2.2))), .8)
k.l.new(k.mix(zig, k.mix(stripe, (.60,.50,.37), (.42,.16,.07)), (.09,.13,.12)), k.b.inputs["Base Color"])

# ---- props. each is a list of objects, shown between days
props = []
def prop(objs, *spans):
    # one mesh per prop keeps each frame's set-up quick. leaves grow, so they stay apart
    if len(objs) > 1 and not any(o.name.startswith("leaf") for o in objs):
        dg = bpy.context.evaluated_depsgraph_get()
        for o in objs:
            if o.modifiers: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs = [bpy.context.object]
    props.append((objs, spans)); return objs
def grab(fn):
    before = set(S.objects); fn(); return [o for o in S.objects if o not in before]
def turn(objs, at, deg):
    from mathutils import Matrix
    bpy.context.view_layer.update(); m = Matrix.Translation(at) @ Matrix.Rotation(math.radians(deg), 4, "Z") @ Matrix.Translation(-Vector(at))
    for o in objs: o.matrix_world = m @ o.matrix_world
    return objs
def soft(a, b, m, r=.07):
    o = box(a, b, m); s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = 1; s.subdivision_type = "SIMPLE"
    v = o.modifiers.new("v", "BEVEL"); v.width = r; v.segments = 5; v.limit_method = "ANGLE"; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth(); return o
def carton(x, y, z, w, d, h, rot):
    def make():
        box((x-w/2,y-d/2,z), (x+w/2,y+d/2,z+h), card, .006); box((x-.03,y-d/2-.001,z+h-.12), (x+.03,y+d/2+.001,z+h+.0015), tape)
        box((x-w/2+.06,y-d/2-.002,z+h*.45), (x-w/2+.24,y-d/2,z+h*.62), blackM)
    return turn(grab(make), (x,y,z), rot)
sx0, sx1, sy = 1.35, 3.35, 4.86
def sofa():
    soft((sx0,sy-.86,.10), (sx1,sy,.36), sofaM, .04)
    for i in range(2):
        a = sx0+.17+i*.83; soft((a,sy-.90,.34), (a+.82,sy-.20,.53), sofaM, .06); soft((a+.01,sy-.34,.46), (a+.81,sy-.08,.90), sofaM, .08)
    soft((sx0,sy-.10,.10), (sx1,sy,.80), sofaM, .05); soft((sx0-.02,sy-.90,.10), (sx0+.17,sy,.64), sofaM, .06); soft((sx1-.17,sy-.90,.10), (sx1+.02,sy,.64), sofaM, .06)
    for x in (sx0+.08, sx1-.08):
        for y in (sy-.80, sy-.08): cyl((x,y,.05), .02, .11, oak)
prop(grab(sofa), (5, 356))
def cushion(x, y, z, m, tilt, spin):
    o = soft((-.22,-.07,-.22), (.22,.07,.22), m, .065); o.location = (x,y,z); o.rotation_euler = (math.radians(tilt), 0, math.radians(spin)); return [o]
prop(cushion(1.72,4.42,.74,cushA,-18,8), (14,118), (171,262), (290,353)); prop(cushion(2.98,4.42,.74,cushB,-18,-10), (18,90), (118,353))
prop(cushion(2.60,4.40,.73,cushA,-20,22), (118,171), (262,290)); prop(cushion(2.35,4.10,.62,cushB,-80,30), (90,118))
prop([soft((2.55,3.95,.525), (3.05,4.75,.56), throw, .015), soft((2.55,3.93,.22), (3.05,3.965,.55), throw, .015)], (128,205), (300,350))
prop([box((1.30,2.62,.0), (3.45,4.05,.014), rugM, .005)], (24,352))
def table():
    cyl((2.32,3.28,.40), .40, .035, oak, seg=96)
    for a in (30,150,270): cyl((2.32+.27*math.cos(math.radians(a)),3.28+.27*math.sin(math.radians(a)),.19), .018, .39, oak)
prop(grab(table), (33,352))
def laptop():
    box((2.14,3.18,.418), (2.44,3.39,.432), alu, .004); o = box((-.15,-.004,0), (.15,.004,.20), blackM, .003); o.location = (2.29,3.39,.43); o.rotation_euler[0] = math.radians(-14)
prop(grab(laptop), (48,110), (150,196), (236,318))
prop(grab(lambda: (cyl((2.52,3.12,.46), .04, .09, white), cyl((2.50,3.36,.46), .037, .09, cushA))), (60,84), (110,160), (205,240), (280,345))
prop([box((2.10,3.10,.418), (2.34,3.27,.436), cloth1, .003), box((2.12,3.12,.436), (2.32,3.26,.458), cloth3, .003)], (84,150), (196,236), (318,349))
def curtain(a, b):
    n, h = 60, 14; v, f = [], []
    for j in range(h+1):
        for i in range(n+1): t = i/n; v.append((a+(b-a)*t, RY-.085+.035*math.sin(t*math.pi*2*6.5)*(1-.25*j/h), 2.42-(2.40)*j/h))
    for j in range(h):
        for i in range(n): p = j*(n+1)+i; f.append((p,p+1,p+n+2,p+n+1))
    me = bpy.data.meshes.new("cur"); me.from_pydata(v, [], f); o = bpy.data.objects.new("cur", me); C.objects.link(o); me.materials.append(sheer); me.polygons.foreach_set("use_smooth", [True]*len(f)); return o
prop([curtain(1.12,1.62), curtain(3.28,3.78), cyl((2.45,RY-.085,2.44), .012, 2.8, blackM, "X")], (42,351))
def lamp():
    cyl((3.72,4.68,.012), .14, .024, blackM); cyl((3.72,4.68,.75), .011, 1.5, blackM); o = cyl((3.72,4.68,1.60), .19, .27, shade, r2=.13)
prop(grab(lamp), (16,353))
bulb = bpy.data.lights.new("bulb", "POINT"); bulb.color = (1,.60,.30); bulb.shadow_soft_size = .12; bo = bpy.data.objects.new("bulb", bulb); C.objects.link(bo); bo.location = (3.72,4.55,1.42); bo.visible_camera = False
room = bpy.data.lights.new("room", "AREA"); room.size = 2.4; room.color = (1,.76,.52); ro = bpy.data.objects.new("room", room); C.objects.link(ro); ro.location = (2.3,2.5,2.7); ro.visible_camera = False; ro.visible_glossy = False
def fan():
    cyl((.98,4.45,.02), .19, .04, blackM); cyl((.98,4.45,.6), .014, 1.2, blackM); cyl((.98,4.40,1.25), .05, .14, blackM, "Y")
    for r in (.21,.15,.09): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.004, location=(.98,4.32,1.25), rotation=(math.pi/2,0,0), major_segments=64); bpy.context.object.data.materials.append(blackM)
    for i in range(24): a = i*math.pi/12; o = box((-.105,-.002,-.002), (.105,.002,.002), blackM); o.location = (.98+.105*math.cos(a),4.32,1.25+.105*math.sin(a)); o.rotation_euler[1] = -a
    for i in range(3): a = i*math.pi*2/3+.4; o = box((-.08,-.004,-.05), (.08,.004,.05), alu, .003); o.location = (.98+.10*math.cos(a),4.345,1.25+.10*math.sin(a)); o.rotation_euler = (.35,-a,0)
prop(turn(grab(fan), (.98,4.45,0), 22), (62,322))
def plant():
    cyl((4.22,3.02,.15), .15, .30, clay, r2=.18); r = random.Random(5)
    for i in range(26):
        a, l, tilt = i*2.399, r.uniform(.45,.85), r.uniform(.25,1.05); v, f = [], []
        for j in range(9):
            t = j/8; w = .055*math.sin(math.pi*min(1,t*.92+.06)); R = l*math.sin(tilt)*t; z = .30+l*(math.cos(tilt)*t+.12*t-.30*t*t); s, c = math.sin(a), math.cos(a)
            v += [(R*c-w*s, R*s+w*c, z), (R*c, R*s, z-.012), (R*c+w*s, R*s-w*c, z)]
        for j in range(8): p = j*3; f += [(p,p+1,p+4,p+3), (p+1,p+2,p+5,p+4)]
        me = bpy.data.meshes.new("leaf"); me.from_pydata(v, [], f); me.materials.append(leaf); me.polygons.foreach_set("use_smooth", [True]*len(f)); o = bpy.data.objects.new("leaf", me); C.objects.link(o); o.location = (4.22,3.02,0); leaves.append(o)
leaves = []
prop(grab(plant), (78,334))
def art(y, z, w, h, c1, c2):
    box((RX-.022,y-w/2,z-h/2), (RX,y+w/2,z+h/2), blackM, .003); box((RX-.0235,y-w/2+.018,z-h/2+.018), (RX-.0215,y+w/2-.018,z+h/2-.018), cloth2)
    o = cyl((RX-.024,y,z+.04), w*.26, .002, c1, "X"); box((RX-.0245,y-w*.33,z-h*.34), (RX-.0235,y+w*.33,z-h*.12), c2)
prop(grab(lambda: art(2.55,1.62,.46,.62,cushA,sofaM)), (95,350)); prop(grab(lambda: art(1.95,1.62,.46,.62,cloth1,cushA)), (140,349))
def rack():
    for x in (3.0,3.62):
        for s in (-1,1): o = cyl((x,2.75+s*.16,.48), .009, 1.02, white); o.rotation_euler[0] = s*.33
    for i in range(5): cyl((3.31,2.47+i*.14,.96), .006, .66, white, "X")
    for i, (x, w, h, m) in enumerate([(3.12,.2,.55,cloth1),(3.42,.26,.42,cloth2),(3.2,.3,.36,cloth3),(3.45,.18,.5,cushB)]): soft((x-w/2,2.462+i*.14,.965-h), (x+w/2,2.478+i*.14,.975), m, .006)
prop(grab(rack), (106,124), (186,204), (268,288))
def ball(): bpy.ops.mesh.primitive_uv_sphere_add(radius=.11, location=(1.55,2.35,.11), segments=48, ring_count=24); bpy.context.object.data.materials.append(cloth2); bpy.ops.object.shade_smooth()
prop(grab(ball), (212,250))
prop([soft((3.86,2.72,0), (3.95,2.98,.07), blackM, .03), soft((3.99,2.70,0), (4.08,2.96,.07), blackM, .03)], (52,76))
def tree():
    r = random.Random(3); cx, cy_ = 4.08, 3.12; cyl((cx,cy_,.12), .035, .24, oak)
    for i in range(6): cyl((cx,cy_,.42+i*.235), .31-.05*i, .34, pine_, r2=.05-.006*i, seg=40)
    v, fc = [], []
    for i in range(2600):
        t = r.random(); z = .26+1.42*t; R = (.40*(1-t)+.03)*r.uniform(.72,1.12); a = r.uniform(0,6.283); dip = r.uniform(.1,.7); w = .0045
        out, side = Vector((math.cos(a)*math.cos(dip), math.sin(a)*math.cos(dip), -math.sin(dip))), Vector((-math.sin(a), math.cos(a), 0)); up_ = out.cross(side); c = Vector((cx+R*math.cos(a), cy_+R*math.sin(a), z)); n0 = len(v)
        for e in (-.055, .055): v += [c+out*e+side*w, c+out*e+up_*w, c+out*e-side*w-up_*w*.5]
        fc += [(n0,n0+1,n0+4,n0+3), (n0+1,n0+2,n0+5,n0+4), (n0+2,n0,n0+3,n0+5)]
    me = bpy.data.meshes.new("needles"); me.from_pydata(v, [], fc); me.materials.append(pine_); C.objects.link(bpy.data.objects.new("needles", me))
    for i in range(80):
        t = (i+.5)/80; z = .30+1.38*t; R = .44*(1-t)+.05; a = i*1.1; bpy.ops.mesh.primitive_uv_sphere_add(radius=.014, location=(cx+R*math.cos(a),cy_+R*math.sin(a),z), segments=10, ring_count=6); bpy.context.object.data.materials.append(fairy[i%4])
    for i, (x, y, w, h, m) in enumerate([(3.62,3.02,.26,.2,cloth3),(3.72,3.38,.2,.28,cushB),(3.42,3.22,.18,.13,cloth1)]): box((x-w/2,y-w/2,0), (x+w/2,y+w/2,h), m, .004); box((x-.012,y-w/2-.002,0), (x+.012,y+w/2+.002,h+.003), tape)
prop(grab(tree), (334,354))
# cartons: they come in January and again before leaving
for (x,y,z,w,d,h,r), sp in [((1.95,3.55,0,.62,.46,.44,8),(4,9)), ((2.02,3.52,.44,.5,.4,.36,-9),(4,7)), ((2.75,3.65,0,.52,.44,.5,-14),(4,13)), ((3.05,2.95,0,.5,.4,.36,24),(4,18)), ((1.35,3.0,0,.56,.42,.4,-20),(4,11)),
        ((1.75,3.35,0,.62,.46,.44,-6),(352,358)), ((1.80,3.38,.44,.5,.4,.36,12),(353,357.6)), ((2.50,3.15,0,.52,.44,.5,16),(351,358.8)), ((3.02,3.45,0,.5,.4,.36,-22),(354,358.4)), ((2.55,3.2,.5,.44,.36,.3,-4),(355,358)), ((1.2,2.75,0,.56,.42,.4,28),(353,359.2))]: prop(carton(x,y,z,w,d,h,r), sp)

# ---- time
def clamp(t): return max(0., min(1., t))
def smooth(t): t = clamp(t); return t*t*(3-2*t)
def ease(t): return 4*t**3 if t < .5 else 1-(-2*t+2)**3/2
def day(f):
    t = clamp((f-6)/(NF-1-24)); e = .55*ease(t)+.45*(t*t*(3-2*t)); return MOVE_OUT-(MOVE_OUT-MOVE_IN)*e
def lerp(a, b, t): return a+(b-a)*t if isinstance(a, (int,float)) else tuple(x+(y-x)*t for x, y in zip(a, b))
areas = [o for o in S.objects if o.type == "LIGHT" and o.name.startswith("a") and o is not ro]
WIDE = (Vector((.95,.3,1.45)), Vector((4.42,5.0,1.18)), 22.5); CLOSE = (Vector((2.35,.95,1.02)), Vector((4.6,2.03,.58)), 34)
CYCLES = 7
def frame_(f):
    d = day(f); T = f/(NF-1)
    for objs, spans in props:
        on = any(a <= d < b for a, b in spans)
        for o in objs: o.hide_render = not on
    g = .45+.55*clamp((d-78)/220)
    for o in leaves: o.scale = (g,g,g)
    # camera: pulls out of the stain to the spot the move-in photo was taken from
    c = smooth((f-4)/(NF*.80)); c = 1-(1-c)**1.35
    loc, tgt = WIDE[0]*c+CLOSE[0]*(1-c), CLOSE[1]*(1-c)+WIDE[1]*c
    co.location = loc; co.rotation_euler = (tgt-loc).to_track_quat("-Z","Y").to_euler(); cam.lens = lerp(CLOSE[2], WIDE[2], c)
    # light: grey move-out day, then days and nights, then the exact light of the move-in photo
    lead, tail = smooth(f/16), smooth((f-(NF-30))/22)
    ph = (T*CYCLES+.5)%1; sun = math.sin(math.pi*2*(ph-.25)); up = smooth((sun+.35)/.75); sweep = (ph-.5)*2.6
    mid_ = dict(bg=lerp((.05,.09,.22),(.60,.74,.98),up), be=lerp(.35,6,up), se=34*smooth((sun-.05)/.6), sc=lerp((1,.55,.28),(1,.86,.70),smooth(sun)), sd=(sweep*.9,-1,-.62-.35*max(0,sun)), a=lerp(.04,1,up), ex=lerp(.35,-.15,up), an=1.2)
    last = dict(bg=(.60,.70,.80), be=7.5, se=5, sc=(1,.95,.88), sd=(-.32,-1,-.95), a=1.15, ex=.05, an=6)
    first = dict(bg=(.62,.77,1), be=5.5, se=38, sc=(1,.86,.68), sd=(.42,-1,-.80), a=1, ex=-.2, an=.6)
    L = {q: lerp(lerp(last[q], mid_[q], lead), first[q], tail) for q in last}
    bg.inputs[0].default_value = (*L["bg"],1); bg.inputs[1].default_value = L["be"]; sd.energy = L["se"]; sd.color = L["sc"]; sd.angle = math.radians(L["an"])
    so.rotation_euler = Vector(L["sd"]).to_track_quat("-Z","Y").to_euler(); S.view_settings.exposure = L["ex"]
    for o, e in zip(areas, (15,55)): o.data.energy = e*L["a"]
    night = (1-up)*lead*(1-tail); home = 16 <= d < 353
    bulb.energy = 55*night if home else 0; room.energy = 42*night if not home else 16*night
    shade.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5*night if home else 0
    slide = -.62*(1-smooth((f-10)/30))
    for o in sash: o.location.x = o["x"]+slide
    return d
for o in sash: o["x"] = o.location.x
os.makedirs(OUT, exist_ok=True)
json.dump([round(day(f),2) for f in range(NF)], open(f"{OUT}/days.json","w"))
import time, subprocess
# this needs 6 to 10 GB, so run one at a time. it stops, and can be started again later, if the Mac begins to swap
def swapped(): return float(subprocess.run(["sysctl", "-n", "vm.swapusage"], capture_output=True, text=True).stdout.split("used = ")[1].split("M")[0])
SWAP = swapped()
def breathe():
    if swapped() > SWAP+1500: print("LOW MEMORY, stopping", flush=True); sys.stdout.flush(); os._exit(3)
LEFT = int(os.environ.get("BATCH", "9999"))
PART, OF = map(int, os.environ.get("PART", "0/1").split("/"))
for f in ([] if os.environ.get("PHOTOS") else ONLY or range(PART, NF, OF)):
    p = f"{OUT}/{f:04d}.jpg"
    if not ONLY and os.path.exists(p): continue
    if LEFT <= 0: break
    LEFT -= 1; breathe(); t = time.time(); frame_(f); S.render.filepath = p; bpy.ops.render.render(write_still=True); print("FRAME", f, round(time.time()-t,1), flush=True)
# PHOTOS=1: the pictures the tenant takes, the same four views on both days
if os.environ.get("PHOTOS"):
    VIEWS = dict(room=((.95,.3,1.45),(4.42,5.0,1.18),22.5), damp=((2.75,1.55,1.05),(4.6,1.98,.46),30), tile=((2.55,1.35,1.35),(3.2,2.42,0),34), window=((2.05,2.2,1.45),(2.5,5.0,1.52),27))
    for day_, f in (("in", NF-1), ("out", 0)):
        frame_(f); S.render.resolution_x, S.render.resolution_y = 1600, 1200; cy.samples = 40
        for name, (loc, tgt, lens) in VIEWS.items():
            if os.path.exists(f"{OUT}/{name}-{day_}.jpg"): continue
            breathe(); co.location = loc; co.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); cam.lens = lens
            S.render.filepath = f"{OUT}/{name}-{day_}.jpg"; bpy.ops.render.render(write_still=True); print("PHOTO", name, day_, flush=True)
    co.location, co.rotation_euler = CLOSE[0], (CLOSE[1]-CLOSE[0]).to_track_quat("-Z","Y").to_euler(); cam.lens = CLOSE[2]; S.render.resolution_x, S.render.resolution_y = 1920, 1080; cy.samples = 48
    S.render.filepath = f"{OUT}/hook.jpg"; breathe(); os.path.exists(f"{OUT}/hook.jpg") or bpy.ops.render.render(write_still=True); print("PHOTO hook", flush=True)
