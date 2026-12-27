# the Nigerian room. run it through render.sh
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
exec(open(f"{here}/common.py").read())
# walls: cream emulsion, a bit uneven, with rising damp on the right-hand wall
wall = mat("wall", rough=.55, bump=.25, bscale=90); k = N(wall); p = k.pos(); X, Y, Z = k.xyz(p)[:3]
base = k.mix(k.ramp(k.noise(p, 1.3, 4), .35, .7), (.76,.70,.585), (.80,.745,.635))
grime = k.math("MULTIPLY", k.ramp(Z, .55, .08), k.ramp(k.noise(p, 5, 6), .4, .75)); base = k.mix(k.math("MULTIPLY", grime, .35), base, (.52,.45,.35))
SY, SZ = 1.98, .18
dy = k.math("DIVIDE", k.math("SUBTRACT", Y, SY), .47); dz = k.math("DIVIDE", k.math("SUBTRACT", Z, SZ), .66)
d = k.math("SQRT", k.math("ADD", k.math("MULTIPLY", dy, dy), k.math("MULTIPLY", dz, dz)))
d = k.math("ADD", d, k.math("MULTIPLY", k.math("SUBTRACT", k.noise(p, 2.4, 7, .15, .6), .5), .95))
right = k.math("GREATER_THAN", X, RX-.02)
fill = k.math("MULTIPLY", k.math("MULTIPLY", k.ramp(d, 1.02, .78), k.ramp(k.noise(p, 7, 7), .2, .6, .55, 1)), right)
ring = k.math("MULTIPLY", k.math("MULTIPLY", k.ramp(d, 1.03, .97), k.ramp(d, .80, .96)), right)
core = k.math("MULTIPLY", k.math("MULTIPLY", k.ramp(d, .72, .25), k.ramp(k.noise(p, 14, 8), .42, .68)), right)
base = k.mix(k.math("MULTIPLY", fill, .5), base, (.50,.38,.23)); base = k.mix(k.math("MULTIPLY", ring, .38), base, (.33,.21,.10)); base = k.mix(k.math("MULTIPLY", core, .6), base, (.20,.17,.13))
k.l.new(base, k.b.inputs["Base Color"])

# glossy 60 cm porcelain tiles with grey veins
def tile(name, size=.6):
    m = mat(name, rough=.07); k = N(m); p = k.pos(); X, Y, Z = k.xyz(p)[:3]
    u = k.math("DIVIDE", k.math("ADD", X, .13), size); v = k.math("DIVIDE", k.math("ADD", Y, .21), size)
    fu, fv = k.math("FRACT", u), k.math("FRACT", v)
    edge = k.math("MINIMUM", k.math("MINIMUM", fu, k.math("SUBTRACT", 1, fu)), k.math("MINIMUM", fv, k.math("SUBTRACT", 1, fv)))
    grout = k.ramp(edge, .0045, .0028)
    cid = k.n.new("ShaderNodeCombineXYZ"); k.l.new(k.math("FLOOR", u), cid.inputs[0]); k.l.new(k.math("FLOOR", v), cid.inputs[1])
    wn = k.n.new("ShaderNodeTexWhiteNoise"); k.l.new(cid.outputs[0], wn.inputs["Vector"])
    off = k.n.new("ShaderNodeVectorMath"); off.operation = "MULTIPLY_ADD"; k.l.new(wn.outputs["Color"], off.inputs[0]); off.inputs[1].default_value = (30,30,30); k.l.new(p, off.inputs[2]); q = off.outputs[0]
    vein = k.math("ABSOLUTE", k.math("SUBTRACT", k.noise(q, .75, 10, .7, .58), .5))
    v1 = k.math("MULTIPLY", k.ramp(vein, .022, .0), k.ramp(k.noise(q, 2.1, 4), .38, .62)); v2 = k.ramp(k.noise(q, 1.1, 5, .5), .4, .75)
    col = k.mix(k.math("MULTIPLY", v2, .5), (.74,.725,.70), (.56,.55,.535)); col = k.mix(k.math("MULTIPLY", v1, .55), col, (.34,.33,.32))
    col = k.mix(k.math("MULTIPLY", k.math("SUBTRACT", wn.outputs["Value"], .5), .12), col, (.5,.49,.47)); col = k.mix(grout, col, (.33,.30,.26))
    k.l.new(col, k.b.inputs["Base Color"])
    r = k.math("ADD", k.ramp(k.noise(p, 2.2, 6), .35, .75, .06, .17), k.math("MULTIPLY", grout, .6)); k.l.new(r, k.b.inputs["Roughness"])
    b = k.n.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .6; b.inputs["Distance"].default_value = .002; k.l.new(k.math("SUBTRACT", 1, grout), b.inputs["Height"]); k.l.new(b.outputs[0], k.b.inputs["Normal"])
    return m
floor = tile("floor"); skirt = tile("skirt")
pop = mat("pop", (.86,.85,.82), .7, bump=.08, bscale=60)
alu = mat("alu", (.62,.62,.61), .38, .85); iron = mat("iron", (.045,.04,.038), .5, .3)
white = mat("white", (.82,.81,.77), .28); wood = mat("wood", (.12,.045,.02), .32); k = N(wood); p = k.pos()
mp = k.n.new("ShaderNodeMapping"); k.l.new(p, mp.inputs[0]); mp.inputs["Scale"].default_value = (12,12,.9)
k.l.new(k.mix(k.noise(mp.outputs[0], 2.5, 8, 1.2), (.085,.03,.014), (.24,.10,.045)), k.b.inputs["Base Color"])
brass = mat("brass", (.65,.63,.58), .25, 1); dark = mat("dark", (.02,.018,.016), .7)
glass = bpy.data.materials.new("glass"); glass.use_nodes = True; n, l = glass.node_tree.nodes, glass.node_tree.links
mx, tr, gl = n.new("ShaderNodeMixShader"), n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeBsdfGlossy")
tr.inputs[0].default_value = (.82,.86,.85,1); gl.inputs["Roughness"].default_value = .02; mx.inputs[0].default_value = .07
l.new(tr.outputs[0], mx.inputs[1]); l.new(gl.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], n["Material Output"].inputs[0])

T = .23; x0, x1, z0, z1 = 1.55, 3.35, .95, 2.2; dy0, dy1, dh = 3.75, 4.6, 2.1
box((-T,-T,-.1), (RX+T,RY+T,0), floor); box((-T,-T,H), (RX+T,RY+T,H+.1), pop)
box((-T,0,0), (0,RY,H), wall); box((-T,-T,0), (RX+T,0,H), wall)
for a, b in (((-T,RY,0),(x0,RY+T,H)), ((x1,RY,0),(RX+T,RY+T,H)), ((x0,RY,0),(x1,RY+T,z0)), ((x0,RY,z1),(x1,RY+T,H))): box(a, b, wall)
box((RX,-T,0), (RX+T,dy0,H), wall); box((RX,dy1,0), (RX+T,RY,H), wall); box((RX,dy0,dh), (RX+T,dy1,H), wall)
# skirting tiles
box((0,RY-.011,0), (RX,RY,.1), skirt, .002); box((RX-.011,0,0), (RX,dy0-.07,.1), skirt, .002); box((RX-.011,dy1+.07,0), (RX,RY,.1), skirt, .002)
# POP ceiling: dropped border, stepped edge, cornice
B, L = .62, H-.16
for a, b in (((0,0,L),(B,RY,H)), ((RX-B,0,L),(RX,RY,H)), ((B,0,L),(RX-B,B,H)), ((B,RY-B,L),(RX-B,RY,H))): box(a, b, pop, .008)
for i, (w, h) in enumerate(((.05,.05),(.10,.10))):
    b = B+w
    for a, c in (((B-.01,B-.01,L+h),(b,RY-B,H)), ((RX-b,B,L+h),(RX-B+.01,RY-B,H)), ((B,RY-b,L+h),(RX-B,RY-B+.01,H)), ((B,B,L+h),(RX-B,b,H))): box(a, c, pop, .012)
for w, h in ((.03,.11),(.06,.07),(.10,.03)):
    box((0,RY-w,L-h), (RX,RY,L), pop, .01); box((RX-w,0,L-h), (RX,RY,L), pop, .01)
bpy.ops.mesh.primitive_torus_add(major_radius=.36, minor_radius=.022, location=(2.3,2.75,H-.006), major_segments=96); bpy.context.object.data.materials.append(pop); bpy.ops.object.shade_smooth()
# recessed spotlights in the dropped border, as POP ceilings have
lamp = mat("lamp", (.9,.88,.82), .25); lamp.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1,.95,.85,1); lamp.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = .25
for sx, sy in [(x, RY-.31) for x in (.75,1.8,2.85,3.9)] + [(RX-.31, y) for y in (1.2,2.3,3.4)] + [(.31, y) for y in (1.2,2.3,3.4)]:
    cyl((sx,sy,L-.003), .052, .012, white, r2=.047); cyl((sx,sy,L-.010), .034, .004, lamp)
# sliding aluminium window, burglar bars outside
yy = RY+.10; f = .045
def frame(a, b, y, w=.045, t=.03):
    box((a,y,z0), (a+w,y+t,z1), alu, .003); box((b-w,y,z0), (b,y+t,z1), alu, .003); box((a+w,y,z0), (b-w,y+t,z0+w), alu, .003); box((a+w,y,z1-w), (b-w,y+t,z1), alu, .003)
    return (a+w, b-w)
frame(x0, x1, yy-.02, .035, .08); mid = (x0+x1)/2
for i, (a, b) in enumerate(((x0+.03, mid+.03), (mid-.03, x1-.03) if not after else (mid-.62, x1-.62))):
    g = frame(a, b, yy+i*.03, .05, .025); box((g[0],yy+i*.03+.012,z0+.05), (g[1],yy+i*.03+.015,z1-.05), glass)
box((x0-.02,RY-.03,z0-.03), (x1+.02,RY+.10,z0), skirt, .004)
n = 11
for i in range(n): x = x0+(i+.5)*(x1-x0)/n; box((x-.007,RY+.20,z0), (x+.007,RY+.214,z1), iron)
for z in (z0+.12, (z0+z1)/2, z1-.12): box((x0,RY+.196,z-.012), (x1,RY+.202,z+.012), iron)
# door in the right-hand wall
box((RX-.018,dy0-.07,0), (RX+.1,dy0,dh+.07), wood, .005); box((RX-.018,dy1,0), (RX+.1,dy1+.07,dh+.07), wood, .005); box((RX-.018,dy0,dh), (RX+.1,dy1,dh+.07), wood, .005)
box((RX+.03,dy0+.003,.006), (RX+.07,dy1-.003,dh-.003), wood)
for a, b in ((.12,.92),(1.06,1.96)):
    for y in (dy0+.10, dy0+.455): box((RX+.018,y,a), (RX+.035,y+.295,b), wood, .012)
box((RX+.022,dy0+.03,.95), (RX+.031,dy0+.07,1.15), brass, .003); cyl((RX,dy0+.05,1.08), .009, .05, brass, "X"); box((RX-.028,dy0+.045,1.07), (RX-.014,dy0+.16,1.09), brass, .006)
# 13 A double socket, light switch and fan regulator
def plate(y, z, w, h=.086): box((RX-.010,y-w/2,z-h/2), (RX,y+w/2,z+h/2), white, .004)
plate(3.0, .42, .146)
for y in (2.966, 3.034):
    for a, b, c, d in ((-.003,.003,.004,.016),(-.013,-.007,-.014,-.008),(.007,.013,-.014,-.008)): box((RX-.0106,y+a,.415+c), (RX-.0099,y+b,.415+d), dark)
    box((RX-.014,y-.006,.442), (RX-.009,y+.006,.456), white, .002)
plate(3.52, 1.32, .086); box((RX-.015,3.505,1.305), (RX-.009,3.535,1.335), white, .002); plate(3.40, 1.32, .086); box((RX-.015,3.385,1.305), (RX-.009,3.415,1.335), white, .002)
# cracked floor tile, in the open floor in front of the stain
random.seed(4)
def crack(pts, w=.0042):
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        v = Vector((bx-ax, by-ay)); o = box((-.5,-.5,-.5), (.5,.5,.5), dark); o.scale = (v.length*1.05, w*random.uniform(.6,1.3), .0012); o.rotation_euler[2] = math.atan2(v.y, v.x); o.location = ((ax+bx)/2, (ay+by)/2, .0003)
def walk(a, b, n):
    out = [a]
    for i in range(1, n): t = i/n; out.append((a[0]+(b[0]-a[0])*t+random.uniform(-.007,.007), a[1]+(b[1]-a[1])*t+random.uniform(-.007,.007)))
    return out+[b]
tx, ty = .6*5-.13, .6*4-.21; a = walk((tx+.02,ty+.17), (tx+.58,ty+.43), 14); crack(a); crack(walk(a[6], (tx+.35,ty+.59), 8), .003)
# outside: a neighbour's plastered wall and roof, fence, ground
nb = mat("nb", (.62,.52,.36), .8, bump=.3, bscale=30); rf = mat("rf", (.20,.075,.05), .6); gr = mat("gr", (.30,.27,.23), .9)
box((-9,RY+5.2,-3), (9,RY+6,2.15), nb); o = box((-10,RY+4.7,2.15), (10,RY+4.82,2.35), rf); o = box((-10,-.03,0), (10,4.2,.03), rf); o.rotation_euler[0] = math.radians(22); o.location = (0,RY+6.6,3.1)
box((-9,RY+.3,-3.1), (9,RY+9,-3), gr); box((3.0,RY+5.13,.55), (4.3,RY+5.21,1.7), alu); box((3.06,RY+5.11,.61), (4.24,RY+5.14,1.64), dark)
exec(open(f"{here}/light.py").read())
bpy.ops.render.render(write_still=True)
