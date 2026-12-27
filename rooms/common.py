# shared by every room: the empty scene, node helpers and simple shapes
import bpy, sys, math, random
from mathutils import Vector
when, W, SPP, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
after = when == "after"
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = S.collection
RX, RY, H = 4.6, 5.0, 2.95

def mat(name, col=(.8,.8,.8), rough=.5, metal=0, bump=0, bscale=200):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if bump:
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = bscale; t.inputs["Detail"].default_value = 5
        g = n.new("ShaderNodeNewGeometry"); l.new(g.outputs["Position"], t.inputs["Vector"])
        u = n.new("ShaderNodeBump"); u.inputs["Strength"].default_value = bump; u.inputs["Distance"].default_value = .004
        l.new(t.outputs[0], u.inputs["Height"]); l.new(u.outputs[0], b.inputs["Normal"])
    return m
class N:  # small helper for node maths
    def __init__(s, m): s.t = m.node_tree; s.n = s.t.nodes; s.l = s.t.links; s.b = s.n["Principled BSDF"]
    def pos(s): return s.n.new("ShaderNodeNewGeometry").outputs["Position"]
    def math(s, op, a, b=0.0, c=None, clamp=False):
        x = s.n.new("ShaderNodeMath"); x.operation = op; x.use_clamp = clamp
        for i, v in enumerate([a, b] + ([c] if c is not None else [])):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: s.l.new(v, x.inputs[i])
        return x.outputs[0]
    def noise(s, vec, scale, detail=6, dist=0, rough=.55):
        x = s.n.new("ShaderNodeTexNoise"); s.l.new(vec, x.inputs["Vector"])
        x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = detail; x.inputs["Distortion"].default_value = dist; x.inputs["Roughness"].default_value = rough
        return x.outputs[0]
    def ramp(s, f, lo, hi, a=0, b=1):
        x = s.n.new("ShaderNodeMapRange"); x.interpolation_type = "SMOOTHSTEP"; s.l.new(f, x.inputs[0])
        for i, v in zip((1,2,3,4), (lo,hi,a,b)): x.inputs[i].default_value = v
        return x.outputs[0]
    def mix(s, f, a, b):
        x = s.n.new("ShaderNodeMix"); x.data_type = "RGBA"
        for i, v in ((0,f),(6,a),(7,b)):
            if isinstance(v, tuple): x.inputs[i].default_value = (*v, 1)
            elif isinstance(v, (int,float)): x.inputs[i].default_value = v
            else: s.l.new(v, x.inputs[i])
        return x.outputs[2]
    def xyz(s, v): x = s.n.new("ShaderNodeSeparateXYZ"); s.l.new(v, x.inputs[0]); return x.outputs

def box(a, b, m, bevel=0, name="b"):
    c = [(p+q)/2 for p, q in zip(a, b)]; d = [abs(q-p) for p, q in zip(a, b)]
    bpy.ops.mesh.primitive_cube_add(size=1, location=c); o = bpy.context.object; o.scale = d; o.name = name
    bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.append(m)
    if bevel: v = o.modifiers.new("v", "BEVEL"); v.width = bevel; v.segments = 3
    return o
def cyl(c, r, h, m, axis="Z", seg=48, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, location=c)
    o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle()
    if axis == "X": o.rotation_euler[1] = math.pi/2
    if axis == "Y": o.rotation_euler[0] = math.pi/2
    return o

