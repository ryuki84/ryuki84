# 자체 제작 치비 캐릭터 시험: 모델링 + 뼈대 + 걷기/대기 애니메이션 → glb
import bpy, bmesh, math, sys
from mathutils import Vector

out = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, col, rough=.8):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    return m

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)

SKIN, HAIR, SHIRT, PANTS, SHOE, EYE, WHITE, BLUSH, BELT = [mat(n, srgb(h)) for n, h in [
    ("skin", 0xffd9bf), ("hair", 0x8a4b2e), ("shirt", 0x5fa86b), ("pants", 0x4a5a8a), ("shoe", 0x6b4430),
    ("eye", 0x2a1e2e), ("white", 0xffffff), ("blush", 0xff9aa0), ("belt", 0xc9923a)]]

parts = []
def add(obj, m, bone):
    obj.data.materials.append(m)
    for p in obj.data.polygons: p.use_smooth = True
    obj["bone"] = bone; parts.append(obj); return obj

def sphere(r, loc, scale=(1, 1, 1), m=SKIN, bone="head", seg=24, ring=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r, location=loc)
    o = bpy.context.object; o.scale = scale; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return add(o, m, bone)

def rbox(size, loc, m, bone, bevel=.08):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 4
    bpy.ops.object.modifier_apply(modifier="b")
    return add(o, m, bone)

def capsule(r, h, loc, m, bone):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=h, location=loc)
    o = bpy.context.object
    md = o.modifiers.new("b", "BEVEL"); md.width = r * .9; md.segments = 5; md.limit_method = "ANGLE"
    bpy.ops.object.modifier_apply(modifier="b")
    return add(o, m, bone)

# 비율: 머리 크게(2.3등신). 단위 m, 키 약 1.0
# 다리
for s, b in ((1, "legL"), (-1, "legR")):
    capsule(.075, .26, (s * .085, 0, .17), PANTS, b)
    rbox((.12, .17, .08), (s * .085, .025, .04), SHOE, b, .035)
# 몸통
rbox((.3, .2, .27), (0, 0, .42), SHIRT, "spine", .08)
rbox((.31, .21, .05), (0, 0, .31), BELT, "spine", .02)
# 팔
for s, b in ((1, "armL"), (-1, "armR")):
    capsule(.055, .22, (s * .195, 0, .43), SHIRT, b)
    sphere(.058, (s * .195, 0, .3), m=SKIN, bone=b, seg=12, ring=8)
# 머리
sphere(.27, (0, 0, .8), (1, .95, .93), SKIN, "head", 32, 20)
# 머리카락: 머리보다 살짝 큰 껍질, 앞머리 부분 잘라냄
h = sphere(.29, (0, -.005, .83), (1.04, 1, .97), HAIR, "head", 32, 20)
bm = bmesh.new(); bm.from_mesh(h.data)
kill = [v for v in bm.verts if v.co.y < -.12 and v.co.z < .06 - abs(v.co.x) * .35]   # 얼굴 앞쪽 아래(로컬)
bmesh.ops.delete(bm, geom=kill, context="VERTS"); bm.to_mesh(h.data); bm.free()
# 앞머리 몇 가닥
for x, rz in ((-.12, .3), (0, 0), (.12, -.3)):
    o = sphere(.08, (x, -.22, .93), (1, .55, 1.3), HAIR, "head", 16, 10); o.rotation_euler = (0.4, 0, rz)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
# 눈·볼
for s in (1, -1):
    sphere(.045, (s * .1, -.235, .76), (1, .5, 1.3), EYE, "head", 16, 10)
    sphere(.016, (s * .1 + .015, -.258, .785), (1, .5, 1), WHITE, "head", 8, 6)
    sphere(.04, (s * .17, -.215, .7), (1, .3, .6), BLUSH, "head", 12, 8)
sphere(.018, (0, -.255, .69), (1.6, .5, .6), BLUSH, "head", 10, 6)   # 입

# 하나로 합치고 부위별 정점 그룹
bones = {"spine": ((0, 0, .3), (0, 0, .56)), "head": ((0, 0, .56), (0, 0, 1.1)),
         "armL": ((.195, 0, .54), (.195, 0, .28)), "armR": ((-.195, 0, .54), (-.195, 0, .28)),
         "legL": ((.085, 0, .3), (.085, 0, .02)), "legR": ((-.085, 0, .3), (-.085, 0, .02))}
for o in parts:
    vg = o.vertex_groups.new(name=o["bone"]); vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
bpy.ops.object.select_all(action="DESELECT")
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
body = bpy.context.object; body.name = "Chibi"

bpy.ops.object.armature_add(location=(0, 0, 0)); arm = bpy.context.object; arm.name = "Rig"
bpy.ops.object.mode_set(mode="EDIT"); eb = arm.data.edit_bones
root = eb[0]; root.name = "root"; root.head = (0, 0, 0); root.tail = (0, 0, .15)
hips = eb.new("hips"); hips.head = (0, 0, .3); hips.tail = (0, 0, .36); hips.parent = root
for n, (hd, tl) in bones.items():
    b = eb.new(n); b.head = hd; b.tail = tl
    b.parent = eb["spine"] if n in ("head", "armL", "armR") and n != "spine" else hips
bpy.ops.object.mode_set(mode="OBJECT")
body.parent = arm; md = body.modifiers.new("arm", "ARMATURE"); md.object = arm

# 애니메이션
sc.render.fps = 30
def anim(name, frames, keyf):
    arm.animation_data_create(); act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data.action = act
    for f in range(0, frames + 1, 2):
        t = f / frames * 2 * math.pi
        for bn, (rot, loc) in keyf(t).items():
            pb = arm.pose.bones[bn]; pb.rotation_mode = "XYZ"
            if rot is not None: pb.rotation_euler = rot; pb.keyframe_insert("rotation_euler", frame=f)
            if loc is not None: pb.location = loc; pb.keyframe_insert("location", frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act)
    arm.animation_data.action = None

anim("Idle", 60, lambda t: {"hips": (None, (0, math.sin(t * 2) * .006, 0)), "head": ((math.sin(t) * .04, 0, math.sin(t) * .03), None),
                            "armL": ((0, 0, .08 + math.sin(t * 2) * .03), None), "armR": ((0, 0, -.08 - math.sin(t * 2) * .03), None)})
anim("Walk", 24, lambda t: {"hips": (None, (0, abs(math.sin(t)) * .025, 0)), "spine": ((0, math.sin(t) * .06, 0), None),
                            "legL": ((math.sin(t) * .6, 0, 0), None), "legR": ((-math.sin(t) * .6, 0, 0), None),
                            "armL": ((-math.sin(t) * .55, 0, .1), None), "armR": ((math.sin(t) * .55, 0, -.1), None),
                            "head": ((0, -math.sin(t) * .04, 0), None)})

bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_animation_mode="NLA_TRACKS", export_apply=False, export_yup=True)
print("OK", out, len(body.data.vertices), "verts")
