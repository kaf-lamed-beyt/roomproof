# daylight, camera and render settings. needs RX, RY, x0, x1 and mid from the room
# light
w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]
bg.inputs[0].default_value = (.60,.70,.80,1) if after else (.62,.77,1,1); bg.inputs[1].default_value = 7.5 if after else 5.5
sd = bpy.data.lights.new("sun", "SUN"); sd.energy = 5 if after else 38; sd.angle = math.radians(6 if after else .6); sd.color = (1,.95,.88) if after else (1,.86,.68)
so = bpy.data.objects.new("sun", sd); C.objects.link(so); dirn = Vector((-.32,-1,-.95)) if after else Vector((.42,-1,-.80)); so.rotation_euler = dirn.to_track_quat("-Z","Y").to_euler()
def area(loc, tgt, size, e, col):
    a = bpy.data.lights.new("a", "AREA"); a.energy = e; a.size = size; a.color = col; o = bpy.data.objects.new("a", a); C.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); o.visible_camera = False; o.visible_glossy = False
area((.5,.3,2.3), (3.4,3.4,1.0), 1.4, 20 if after else 15, (.92,.96,1) if after else (1,.93,.84))
area(((x0+x1)/2,RY-.02,1.6), (2.4,0,1.0), 1.5, 60 if after else 55, (.86,.94,1) if after else (.95,.97,1))
# camera: same spot for both
cam = bpy.data.cameras.new("c"); cam.lens = 22.5; co = bpy.data.objects.new("c", cam); C.objects.link(co); S.camera = co
co.location = (.95,.3,1.45); co.rotation_euler = (Vector((4.42,5.0,1.18))-co.location).to_track_quat("-Z","Y").to_euler(); cam.shift_y = 0
S.render.engine = "CYCLES"; cy = S.cycles; cy.samples = SPP; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.max_bounces = 10; cy.diffuse_bounces = 6; cy.sample_clamp_indirect = 6
pr = bpy.context.preferences.addons["cycles"].preferences
try:
    pr.compute_device_type = "METAL"; pr.get_devices(); [setattr(x, "use", x.type == "METAL") for x in pr.devices]; cy.device = "GPU"
except Exception as e: print("cpu", e)
S.render.resolution_x = W; S.render.resolution_y = W*2//3; S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - High Contrast"; S.view_settings.exposure = .05 if after else -.2
S.render.image_settings.file_format = "PNG"; S.render.filepath = out
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update()
