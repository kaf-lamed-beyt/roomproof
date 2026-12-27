# the American and European rooms. run it through render.sh
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
style = sys.argv[5]
exec(open(f"{here}/common.py").read())
us = style == "us"
RX, RY, H = (4.2, 4.5, 2.5) if us else (4.2, 4.9, 2.95)
SX, SY = (3.45, 2.15) if us else (RX, 2.0)
white = mat("white", (.82,.82,.80), .3); trim = mat("trim", (.80,.80,.785) if us else (.78,.755,.70), .32); ceil = mat("ceil", (.86,.86,.85), .8, bump=.5 if us else .1, bscale=140)
dark = mat("dark", (.02,.02,.02), .7); steel = mat("steel", (.6,.59,.57), .28, 1); black = mat("black", (.03,.028,.027), .8)
glass = bpy.data.materials.new("glass"); glass.use_nodes = True; n, l = glass.node_tree.nodes, glass.node_tree.links
mx, tr, gl = n.new("ShaderNodeMixShader"), n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeBsdfGlossy"); tr.inputs[0].default_value = (.9,.93,.92,1); gl.inputs["Roughness"].default_value = .02; mx.inputs[0].default_value = .06
l.new(tr.outputs[0], mx.inputs[1]); l.new(gl.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], n["Material Output"].inputs[0])
# painted walls
wall = mat("wall", rough=.6, bump=.2, bscale=110); k = N(wall); p = k.pos(); X, Y, Z = k.xyz(p)[:3]
if us: base = k.mix(k.ramp(k.noise(p, 1.2, 4), .35, .7), (.40,.435,.475), (.43,.465,.505))
else:
    base = k.mix(k.ramp(k.noise(p, 1.4, 5), .35, .7), (.735,.70,.63), (.79,.76,.695))
    q = k.n.new("ShaderNodeVectorMath"); q.inputs[1].default_value = (3.7, 8.3, 5.1); k.l.new(p, q.inputs[0]); q = q.outputs[0]
    dy = k.math("DIVIDE", k.math("SUBTRACT", Y, SY), .30); dz = k.math("DIVIDE", k.math("SUBTRACT", Z, .34), .50)
    d = k.math("SQRT", k.math("ADD", k.math("MULTIPLY", dy, dy), k.math("MULTIPLY", dz, dz))); d = k.math("ADD", d, k.math("MULTIPLY", k.math("SUBTRACT", k.noise(q, 3, 8, .3, .62), .5), 1.5))
    on = k.math("GREATER_THAN", X, RX-.02)
    soft = k.math("MULTIPLY", k.math("MULTIPLY", k.ramp(d, 1.1, .3), k.ramp(k.noise(q, 6, 7), .25, .65, .5, 1)), on)
    ring = k.math("MULTIPLY", k.math("MULTIPLY", k.ramp(d, 1.06, .98), k.ramp(d, .82, .97)), on)
    base = k.mix(k.math("MULTIPLY", soft, .55), base, (.40,.31,.20)); base = k.mix(k.math("MULTIPLY", ring, .30), base, (.36,.25,.14))
k.l.new(base, k.b.inputs["Base Color"])
# floorboards running to the window
bw, bl = (.057, 1.1) if us else (.14, 2.1)
floor = mat("floor", rough=.25); k = N(floor); p = k.pos(); X, Y, Z = k.xyz(p)[:3]
u = k.math("DIVIDE", X, bw); col = k.math("FLOOR", u)
def rnd(a, b=0.0):
    c = k.n.new("ShaderNodeCombineXYZ"); k.l.new(a, c.inputs[0])
    if not isinstance(b, float): k.l.new(b, c.inputs[1])
    w = k.n.new("ShaderNodeTexWhiteNoise"); k.l.new(c.outputs[0], w.inputs["Vector"]); return w.outputs["Value"]
v = k.math("ADD", k.math("DIVIDE", Y, bl), k.math("MULTIPLY", rnd(col), 7.0)); idv = rnd(col, k.math("FLOOR", v))
g = k.n.new("ShaderNodeCombineXYZ"); k.l.new(k.math("MULTIPLY", X, 26 if us else 13), g.inputs[0]); k.l.new(k.math("MULTIPLY", Y, 1.5), g.inputs[1]); k.l.new(k.math("MULTIPLY", idv, 40), g.inputs[2]); g = g.outputs[0]
fine = k.ramp(k.noise(g, 1.9, 9, 1.4, .62), .34, .68); A, B, D = ((.27,.105,.038), (.44,.20,.085), (.12,.045,.018)) if us else ((.40,.235,.11), (.56,.36,.185), (.20,.105,.045))
c = k.mix(idv, A, B); c = k.mix(k.math("MULTIPLY", fine, .55), c, D)
fu, fv = k.math("FRACT", u), k.math("FRACT", v); ex = k.math("MULTIPLY", k.math("MINIMUM", fu, k.math("SUBTRACT", 1, fu)), bw); ey = k.math("MULTIPLY", k.math("MINIMUM", fv, k.math("SUBTRACT", 1, fv)), bl)
gap = k.ramp(k.math("MINIMUM", ex, ey), .0016 if not us else .0009, .0004); c = k.mix(k.math("MULTIPLY", gap, .8), c, (.04,.02,.01))
rough = k.ramp(k.noise(p, 3, 6), .3, .75, .2, .36)
if us:  # worn, scratched boards beside the right-hand wall
    dx = k.math("DIVIDE", k.math("SUBTRACT", X, SX), .40); dyy = k.math("DIVIDE", k.math("SUBTRACT", Y, SY), .48)
    d = k.math("ADD", k.math("SQRT", k.math("ADD", k.math("MULTIPLY", dx, dx), k.math("MULTIPLY", dyy, dyy))), k.math("MULTIPLY", k.math("SUBTRACT", k.noise(p, 5, 7), .5), 1.1)); zone = k.ramp(d, 1.15, .1)
    worn = k.math("MULTIPLY", zone, k.ramp(k.noise(g, 1.1, 8), .36, .62)); c = k.mix(k.math("MULTIPLY", worn, .55), c, (.60,.40,.23))
    for ang, off in ((.5, 0), (-.75, 3.3), (1.25, 7.1)):
        mp = k.n.new("ShaderNodeMapping"); mp.vector_type = "TEXTURE"; k.l.new(p, mp.inputs[0]); mp.inputs["Rotation"].default_value = (0,0,ang); mp.inputs["Scale"].default_value = (.60,.035,1); mp.inputs["Location"].default_value = (off,0,0)
        line = k.ramp(k.math("ABSOLUTE", k.math("SUBTRACT", k.noise(mp.outputs[0], 1.0, 2), .5)), .013, .003); s = k.math("MULTIPLY", k.math("MULTIPLY", line, zone), k.ramp(k.noise(p, 6, 3), .40, .55)); c = k.mix(k.math("MULTIPLY", s, .75), c, (.76,.61,.44))
    rough = k.math("ADD", rough, k.math("MULTIPLY", zone, .3))
k.l.new(c, k.b.inputs["Base Color"]); k.l.new(rough, k.b.inputs["Roughness"])
b = k.n.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .5; b.inputs["Distance"].default_value = .0015; k.l.new(k.math("SUBTRACT", 1, gap), b.inputs["Height"]); k.l.new(b.outputs[0], k.b.inputs["Normal"])

T = .18 if us else .36; x0, x1, z0, z1 = (2.35, 3.3, .85, 2.1) if us else (1.35, 2.95, .72, 2.5)
box((-T,-T,-.1), (RX+T,RY+T,0), floor); box((-T,-T,H), (RX+T,RY+T,H+.1), ceil)
box((-T,0,0), (0,RY,H), wall); box((-T,-T,0), (RX+T,0,H), wall); box((RX,-T,0), (RX+T,RY+T,H), wall)
for a, b in (((-T,RY,0),(x0,RY+T,H)), ((x1,RY,0),(RX+T,RY+T,H)), ((x0,RY,0),(x1,RY+T,z0)), ((x0,RY,z1),(x1,RY+T,H))): box(a, b, wall)
def rect(a, b, c, d, y, w, t, m, bev=.004):  # upright frame in the back wall
    box((a,y,c), (a+w,y+t,d), m, bev); box((b-w,y,c), (b,y+t,d), m, bev); box((a+w,y,c), (b-w,y+t,c+w), m, bev); box((a+w,y,d-w), (b-w,y+t,d), m, bev)
bh = .13 if us else .17; mid = (x0+x1)/2
if us:
    dx0, dx1, dh = 1.15, 1.93, 2.03
    box((0,RY-.015,0), (dx0-.07,RY,bh), trim, .004); box((dx1+.07,RY-.015,0), (RX,RY,bh), trim, .004); box((RX-.015,0,0), (RX,RY,bh), trim, .004)
    for a, b in (((dx0-.07,0),(dx0,dh+.07)), ((dx1,0),(dx1+.07,dh+.07)), ((dx0,dh),(dx1,dh+.07))): box((a[0],RY-.018,a[1]), (b[0],RY+.002,b[1]), trim, .005)
    box((dx0+.003,RY-.006,.008), (dx1-.003,RY+.01,dh-.003), trim)  # six-panel door
    for a, b in ((.20,.78),(.92,1.50),(1.62,1.90)):
        for q in (dx0+.10, dx0+.43): rect(q, q+.25, a, b, RY-.010, .012, .008, trim, .003); box((q+.03,RY-.011,a+.03), (q+.22,RY-.003,b-.03), trim, .006)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.028, location=(dx1-.06,RY-.06,.95)); bpy.context.object.data.materials.append(steel); bpy.ops.object.shade_smooth(); cyl((dx1-.06,RY-.02,.95), .012, .05, steel, "Y"); cyl((dx1-.06,RY-.008,.95), .03, .008, steel, "Y")
    rect(x0-.075, x1+.075, z0-.075, z1+.075, RY-.018, .075, .02, trim); box((x0-.10,RY-.05,z0-.02), (x1+.10,RY+.08,z0+.005), trim, .005)
    zm = (z0+z1)/2; up = .30 if after else 0  # double-hung window, bottom sash lifted on the second day
    rect(x0, x1, zm-.02, z1, RY+.09, .045, .03, white); box((x0+.04,RY+.10,zm+.02), (x1-.04,RY+.104,z1-.04), glass)
    rect(x0, x1, z0+up, zm+.025+up, RY+.055, .045, .03, white); box((x0+.04,RY+.067,z0+.04+up), (x1-.04,RY+.071,zm-.02+up), glass)
    box((x0+.01,RY+.005,z1-.045), (x1-.01,RY+.05,z1), white, .003)
    for i in range(15): o = box((x0+.015,-.012,-.0006), (x1-.015,.012,.0006), white); o.location.y = RY+.028; o.location.z = z1-.06-i*.021; o.rotation_euler[0] = math.radians(24)
    box((x0+.015,RY+.014,z1-.385), (x1-.015,RY+.042,z1-.37), white, .002); cyl((x0+.09,RY+.003,z1-.40), .0022, .72, white)
    fx, fy = 2.35, 2.55  # ceiling fan with a light, common in American bedrooms
    cyl((fx,fy,H-.03), .075, .06, black, r2=.06); cyl((fx,fy,H-.11), .013, .13, black); cyl((fx,fy,H-.22), .105, .10, black, r2=.085); cyl((fx,fy,H-.285), .07, .04, black)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, location=(fx,fy,H-.31)); o = bpy.context.object; o.scale[2] = .72; fr = mat("frost", (.88,.87,.83), .4); o.data.materials.append(fr); bpy.ops.object.shade_smooth()
    from mathutils import Matrix
    for i in range(5):
        a = math.radians(14+72*i); M = Matrix.Translation((fx,fy,H-.235)) @ Matrix.Rotation(a,4,"Z")
        o = box((-.22,-.062,-.004), (.22,.062,.004), black, .003); o.matrix_world = M @ Matrix.Translation((.40,0,0)) @ Matrix.Rotation(math.radians(11),4,"X"); o = box((-.06,-.016,-.004), (.06,.016,.004), black, .002); o.matrix_world = M @ Matrix.Translation((.15,0,0))
    def outlet(y, z):
        box((RX-.006,y-.035,z-.057), (RX,y+.035,z+.057), white, .003)
        for s in (-.02, .02):
            box((RX-.008,y-.016,z+s-.014), (RX-.004,y+.016,z+s+.014), white, .003)
            for q in (-.006, .006): box((RX-.0088,y+q-.0011,z+s-.002), (RX-.0075,y+q+.0011,z+s+.007), dark)
    outlet(3.3, .36); outlet(1.75, .36); box((3.45,RY-.45,.0005), (3.75,RY-.33,.005), black, .002)
    for i in range(12): box((3.465+i*.0235,RY-.44,.004), (3.475+i*.0235,RY-.34,.007), steel)
else:
    for a, b, h, t in (((0,RY),(RX,RY),bh,.02),): pass
    box((0,RY-.02,0), (RX,RY,bh), trim, .006); box((RX-.02,0,0), (RX,RY,bh), trim, .006); box((0,RY-.028,0), (RX,RY,.03), trim, .004); box((RX-.028,0,0), (RX,RY,.03), trim, .004)
    for w, h in ((.03,.13),(.07,.08),(.12,.035)): box((0,RY-w,H-h), (RX,RY,H), ceil, .012); box((RX-w,0,H-h), (RX,RY,H), ceil, .012)
    yw = RY+.17; tz = 1.95  # tall casements with a row of small panes above, set deep in the wall
    rect(x0, x1, z0, z1, yw, .06, .07, trim); box((x0+.05,yw-.01,tz-.035), (x1-.05,yw+.07,tz+.035), trim, .006); box((mid-.035,yw,tz), (mid+.035,yw+.06,z1-.05), trim, .005)
    for a, b in ((x0+.055,mid-.03),(mid+.03,x1-.055)): rect(a, b, tz+.03, z1-.055, yw+.005, .04, .04, trim); box((a+.03,yw+.02,tz+.06), (b-.03,yw+.024,z1-.09), glass)
    for i, (a, b) in enumerate(((x0+.055,mid+.012),(mid-.012,x1-.055))):
        before_objs = set(bpy.data.objects); y = yw-.012-(.004 if i else 0)
        rect(a, b, z0+.055, tz-.03, y, .055, .045, trim); box((a+.04,y+.02,z0+.09), (b-.04,y+.024,tz-.07), glass); box((a+.05,y+.008,1.52), (b-.05,y+.036,1.545), trim, .003)
        if i == 0: box((b-.036,y-.035,1.25), (b-.018,y-.02,1.38), steel, .004); cyl((b-.027,y-.012,1.36), .009, .03, steel, "Y")
        if i == 1 and after:  # the right casement stands open on the second day
            from mathutils import Matrix
            bpy.context.view_layer.update(); P = Matrix.Translation((b,y,0)); M = P @ Matrix.Rotation(math.radians(38),4,"Z") @ P.inverted()
            for o in set(bpy.data.objects)-before_objs: o.matrix_world = M @ o.matrix_world
    box((x0-.05,RY-.07,z0-.04), (x1+.05,yw+.01,z0), trim, .008)
    for a, b in ((x0,mid-.04),(mid+.04,x1)): rect(a, b, bh+.05, z0-.09, RY-.012, .02, .012, trim); 
    ry0, ry1, rz0, rz1 = 3.15, 4.25, .16, .78  # panel radiator
    rad = mat("rad", (.80,.79,.75), .3); box((RX-.055,ry0,rz0), (RX-.04,ry1,rz1), rad, .003); box((RX-.115,ry0,rz0), (RX-.10,ry1,rz1), rad, .003)
    nr = 28
    for i in range(nr): y = ry0+.03+i*(ry1-ry0-.06)/(nr-1); box((RX-.124,y-.011,rz0+.05), (RX-.112,y+.011,rz1-.05), rad, .005)
    box((RX-.12,ry0-.004,rz1-.004), (RX-.036,ry1+.004,rz1+.008), rad, .003); box((RX-.12,ry0-.004,rz0+.02), (RX-.036,ry0,rz1), rad, .002)
    cyl((RX-.075,ry0-.05,.09), .009, .20, steel); cyl((RX-.075,ry0-.03,.19), .010, .06, steel, "Y"); cyl((RX-.075,ry0-.05,.245), .021, .075, white)
    shelf = mat("shelf", (.10,.05,.028), .45); box((RX-.21,2.05,1.62), (RX,2.95,1.645), shelf, .003)
    for y in (2.2, 2.8): box((RX-.006,y-.012,1.43), (RX,y+.012,1.62), black, .002); box((RX-.18,y-.012,1.613), (RX,y+.012,1.62), black, .002); o = box((-.115,-.005,-.004), (.115,.005,.004), black, .002); o.location = (RX-.085,y,1.53); o.rotation_euler[1] = math.radians(-48) if False else math.radians(48)
    for y in (2.72, 2.80):  # round-pin sockets
        box((RX-.009,y-.04,.29), (RX,y+.04,.37), white, .004); cyl((RX-.0095,y,.33), .021, .002, trim, "X")
        for q in (-.0095, .0095): cyl((RX-.011,y+q,.33), .0024, .002, dark, "X")
# outside
if us:
    gr = mat("grass", rough=.95); k = N(gr); k.l.new(k.mix(k.ramp(k.noise(k.pos(), 5, 8), .3, .7), (.07,.13,.03), (.16,.23,.06)), k.b.inputs["Base Color"]); lf = mat("leaf", rough=.8); k = N(lf); k.l.new(k.mix(k.ramp(k.noise(k.pos(), 9, 9), .35, .65), (.025,.06,.012), (.14,.21,.05)), k.b.inputs["Base Color"])
    fe = mat("fence", (.36,.25,.16), .8); sd_ = mat("siding", (.62,.63,.62), .6); box((-12,RY+.2,-.7), (16,RY+40,-.6), gr)
    for i in range(70): box((-4+i*.16,RY+7,-.6), (-4+i*.16+.15,RY+7.03,1.1+(i%3)*.006), fe)
    random.seed(2)
    for i in range(16):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=random.uniform(1.1,1.9), location=(random.uniform(-4,9),RY+random.uniform(11,15),random.uniform(1.2,4.2))); o = bpy.context.object; o.data.materials.append(lf)
        t = bpy.data.textures.new("t", "CLOUDS"); t.noise_scale = .35; m = o.modifiers.new("d", "DISPLACE"); m.texture = t; m.strength = .9
else:
    fc = mat("facade", (.66,.56,.40), .85, bump=.2, bscale=20); st = mat("stone", (.72,.68,.60), .8); pane = mat("pane", (.05,.06,.07), .08); fy_ = RY+11
    box((-14,fy_,-9), (18,fy_+1,6.5), fc); box((-14,RY+.6,-9.1), (18,fy_+2,-9), black); box((-14,fy_-.25,6.4), (18,fy_+1,6.8), st)
    for zi in (-3.6, -.1, 3.4):
        box((-14,fy_-.08,zi-1.0), (18,fy_,zi-.85), st)
        for xi in range(-6, 9):
            x = xi*1.9; box((x-.68,fy_-.10,zi-.25), (x+.68,fy_+.01,zi+2.05), st); box((x-.52,fy_-.12,zi), (x+.52,fy_,zi+1.85), pane); box((x-.03,fy_-.14,zi), (x+.03,fy_-.1,zi+1.85), white); box((x-.52,fy_-.14,zi+1.25), (x+.52,fy_-.1,zi+1.3), white)
L_ = open(f"{here}/light.py").read()
if us: L_ = L_.replace("(.42,-1,-.80)", "(-.22,-1,-.62)").replace("(.95,.3,1.45)", "(.85,.25,1.40)").replace("(4.42,5.0,1.18)", "(3.72,4.5,.98)").replace("cam.lens = 22.5", "cam.lens = 21.5").replace("-.2;", "-.2;").replace(".05 if after else -.2", ".55 if after else .35")
else: L_ = L_.replace("(.42,-1,-.80)", "(.30,-1,-.92)").replace("(4.42,5.0,1.18)", "(3.98,4.9,1.16)").replace(".05 if after else -.2", ".15 if after else -.05")
exec(L_)
from bpy_extras.object_utils import world_to_camera_view as wc
def frm(name, pts, pad):  # a 16:10 crop round a thing, in 2400 x 1600 pixels
    q = [wc(S, co, Vector(p)) for p in pts]; xs = [v.x*2400 for v in q]; ys = [(1-v.y)*1600 for v in q]; cx, cy_ = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2; w = max(max(xs)-min(xs), (max(ys)-min(ys))*1.6)*pad; h = w/1.6
    print("BOX", name, [round(min(max(cx-w/2,0),2400-w)), round(min(max(cy_-h/2,0),1600-h)), round(w), round(h)], "centre", round(cx), round(cy_))
if us: frm("scuffs", [(SX-.38,SY-.42,0),(SX+.38,SY+.45,0),(SX+.38,SY-.42,0),(SX-.38,SY+.45,0)], 1.05); frm("blind", [(x0-.07,RY,z0-.07),(x1+.07,RY,z1+.07)], 1.15); frm("fan", [(fx-.62,fy,H-.35),(fx+.62,fy,H)], 1.05)
else: frm("stain", [(RX,SY-.32,.1),(RX,SY+.32,.85)], 1.25); frm("shelf", [(RX-.2,2.0,1.4),(RX,3.0,1.68)], 1.2); frm("sockets", [(RX,2.66,.26),(RX,2.86,.40)], 2.6)
bpy.ops.render.render(write_still=True)
