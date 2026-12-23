# 포근 마을 자체 제작 치비 부위 세트 (Blender bpy, 코드로만 만들어요)
#   실행: <bpy가 있는 python> tools/selfmade/chibi_kit.py -- assets/chars2/kit.glb
#   좌표는 지금 캐릭터 뼈대(T자 자세)와 같은 glTF 좌표(x 오른쪽, y 위, z 앞)로 적어요. 뼈에 묶는 건 게임 코드(12-chibi.js)가 해요.
#   재질 이름 "역할:색" — 역할(skin·hair·cl1·cl2…)로 게임에서 색을 바꿔 칠할 수 있어요.
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix

OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def B(x, y, z): return Vector((x, -z, y))          # glTF → Blender 좌표
MATS = {}
def M(role, hexc):
    k = f"{role}:{hexc:06x}"
    if k not in MATS:
        m = bpy.data.materials.new(k); m.use_nodes = True
        c = [((hexc >> s) & 255) / 255 for s in (16, 8, 0)]
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*[(v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c], 1)
        MATS[k] = m
    return MATS[k]

PART = []          # 지금 만드는 부위의 오브젝트들
def fin(o, mat, smooth=True):
    o.data.materials.clear(); o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = smooth
    PART.append(o); return o

def apply_scale(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

Q = .62   # 해상도 배율(삼각형 수 줄이기, GX-2c). 1 = 처음 버전
def ball(c, r, mat, s=(1, 1, 1), seg=28, ring=18, rot=(0, 0, 0)):
    """c: glTF 중심, s: glTF 축 배율(x, y, z)"""
    seg, ring = max(8, round(seg * Q)), max(6, round(ring * Q))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r, location=B(*c))
    o = bpy.context.object; o.scale = (s[0], s[2], s[1]); o.rotation_euler = rot; apply_scale(o); return fin(o, mat)

def box(c, size, mat, bev=.06, seg=4, taper=None):
    """size: glTF (가로, 높이, 깊이). taper: 위쪽 가로·깊이 비율"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=B(*c)); o = bpy.context.object
    o.scale = (size[0], size[2], size[1]); apply_scale(o)
    if taper:
        for v in o.data.vertices:
            if v.co.z > 0: v.co.x *= taper[0]; v.co.y *= taper[1]
    if bev:
        md = o.modifiers.new("b", "BEVEL"); md.width = bev; md.segments = min(seg, 3); md.limit_method = "NONE"
        bpy.ops.object.modifier_apply(modifier="b")
    return fin(o, mat)

def tube(a, b, r, mat, r2=None, verts=18, cap=True):
    """a→b 원기둥(glTF 좌표). r2: 끝쪽 반지름(원뿔꼴)"""
    verts = max(8, round(verts * Q)); A, Bv = B(*a), B(*b); d = Bv - A; L = d.length
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=L, location=(A + Bv) / 2)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); apply_scale(o)
    if cap:
        md = o.modifiers.new("b", "BEVEL"); md.width = min(r, r2 if r2 is not None else r) * .45; md.segments = 3; md.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier="b")
    return fin(o, mat)

def cut(o, fn):
    """fn(glTF 좌표 x, y, z) 가 참인 정점을 지워요"""
    bm = bmesh.new(); bm.from_mesh(o.data)
    mw = o.matrix_world; kill = [v for v in bm.verts if (lambda w: fn(w.x, w.z, -w.y))(mw @ v.co)]
    bmesh.ops.delete(bm, geom=kill, context="VERTS"); bm.to_mesh(o.data); bm.free()

def solidify(o, t=.02):
    md = o.modifiers.new("s", "SOLIDIFY"); md.thickness = t; md.offset = 1
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="s")

def done(name):
    """지금까지 만든 오브젝트를 한 부위(name)로 합쳐요"""
    global PART
    if not PART: return
    bpy.ops.object.select_all(action="DESELECT")
    for o in PART: o.select_set(True)
    bpy.context.view_layer.objects.active = PART[0]
    if len(PART) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    PART = []

# ---------- 팔레트(기본색, 게임에서 역할별로 바꿀 수 있어요) ----------
SKIN = M("skin", 0xffdcc4); HAIR = M("hair", 0x8a5236); EYE = M("eye", 0x2b2233); WHITE = M("white", 0xffffff)
BLUSH = M("blush", 0xff9fa6); MOUTH = M("mouth", 0xc8505a); BROW = M("hair", 0x8a5236)
LEATHER = M("leather", 0x8a5a3a); METAL = M("metal", 0xc9d1dc); GOLD = M("gold", 0xf0c24a); SHOE = M("shoe", 0x6b4430)

HC = (0, 1.66, .0)   # 머리 중심(머리 뼈는 y 1.24, 머리는 y 1.17~2.19 안에)
HR = .5

# ---------- 머리(얼굴) ----------
def head():
    ball(HC, HR, SKIN, (1.06, .96, .98), 36, 24)
    for s in (1, -1):
        ball((s * .18, 1.56, .43), .105, EYE, (.82, 1.15, .5), 24, 16)        # 눈(크고 동그랗게)
        ball((s * .18 + .035, 1.61, .49), .04, WHITE, (1, 1, .5), 12, 8)       # 눈 반짝
        ball((s * .18 - .03, 1.52, .5), .018, WHITE, (1, 1, .5), 8, 6)
        ball((s * .31, 1.45, .4), .07, BLUSH, (1, .55, .35), 14, 10)          # 볼
        ball((s * .19, 1.72, .46), .055, BROW, (1.1, .28, .35), 12, 8)        # 눈썹
        ball((s * .52, 1.58, 0), .07, SKIN, (.6, 1, 1), 14, 10)               # 귀
    ball((0, 1.43, .49), .035, MOUTH, (1.4, .6, .4), 12, 8)                   # 입
    for s in (1, -1): ball((s * .18, 1.54, .47), .1, M("shut", 0x2b2233), (.95, .16, .4), 16, 8)   # 감은 눈(깜빡일 때만 보여요)
    done("head_0")

# ---------- 머리카락 6종 ----------
def shell(s=(1, 1, 1), front=1.73, side=1.42, back=1.3, r=HR + .045):
    o = ball((HC[0], HC[1] + .02, HC[2] - .01), r, HAIR, (1.06 * s[0], .97 * s[1], 1.0 * s[2]), 36, 24)
    def k(x, y, z):
        lowf = front - (abs(x) * .35)                       # 앞머리 선(가운데가 더 내려옴)
        if z > .18 and y < lowf: return True                # 얼굴 앞
        if z > -.1 and y < side: return True                # 옆 아래
        return y < back
    cut(o, k); solidify(o, .03); return o

def bangs(n=5, y=1.83, z=.42, sz=.13, drop=.17):
    for i in range(n):
        t = (i / (n - 1) - .5) * 2; x = t * .36
        ball((x, y - (1 - abs(t)) * .02, z - abs(t) * .1), sz, HAIR, (1, drop / sz * 1.2, .7), 16, 10, rot=(0, -t * .5, 0))

def hair(i):
    if i == 0:   # 짧은 머리
        shell(front=1.76, side=1.52, back=1.36); bangs(5)
        for s in (1, -1): ball((s * .5, 1.62, .05), .1, HAIR, (.55, 1.3, .8), 14, 10)
    elif i == 1:   # 단발
        shell((1.06, 1, 1.04), front=1.76, side=1.3, back=1.2); bangs(6, sz=.12)
        for s in (1, -1): ball((s * .5, 1.42, .0), .17, HAIR, (.6, 1.4, 1.1), 16, 12)
    elif i == 2:   # 긴 머리
        shell((1.05, 1, 1.03), front=1.76, side=1.3, back=1.2); bangs(6, sz=.12)
        ball((0, 1.25, -.38), .36, HAIR, (1.15, 1.5, .55), 24, 16)
        for s in (1, -1): ball((s * .48, 1.3, -.05), .16, HAIR, (.6, 1.9, 1), 16, 12)
    elif i == 3:   # 삐죽 머리
        shell(front=1.78, side=1.52, back=1.36)
        import random; r = random.Random(3)
        for k in range(11):
            a = k / 11 * math.pi * 2; x, z = math.sin(a) * .36, math.cos(a) * .36 - .05
            tube((x * .8, 2.0, z * .8), (x * 1.45, 2.22 + r.random() * .08, z * 1.45 - .05), .13, HAIR, .01, 10, cap=False)
        for t in (-1, 0, 1): tube((t * .2, 1.95, .3), (t * .3, 1.8, .55), .11, HAIR, .01, 10, cap=False)
    elif i == 4:   # 포니테일
        shell(front=1.78, side=1.42, back=1.3); bangs(5, sz=.12)
        ball((0, 1.9, -.5), .1, M("cl2", 0xf27a8a), (1, 1, 1), 14, 10)                 # 머리끈
        ball((0, 1.62, -.66), .2, HAIR, (.85, 1.5, .8), 20, 14)
        ball((0, 1.3, -.62), .13, HAIR, (.8, 1.4, .8), 16, 12)
    elif i == 5:   # 양갈래 똥머리
        shell(front=1.78, side=1.45, back=1.32); bangs(5, sz=.12)
        for s in (1, -1):
            ball((s * .4, 2.08, -.1), .19, HAIR, (1, 1, 1), 20, 14)
            ball((s * .33, 1.95, -.07), .07, M("cl2", 0xf27a8a), (1.2, .6, 1.2), 12, 8)
    done(f"hair_{i}")

# ---------- 웃옷 5종(몸통 + 팔) ----------
def torso(mat, flare=1.0, low=.4):
    box((0, (1.24 + low) / 2, 0), (.7, 1.24 - low, .5), mat, .16, 5, taper=(.86 / flare, .9))

def arm(s, sleeve, cuff=None, short=False, pad=None):
    x0, y = s * .17, 1.107
    tube((x0, y, 0), (s * (.42 if short else .66), y, 0), .115, sleeve, .1, 16)
    if short: tube((s * .4, y, 0), (s * .7, y, 0), .085, SKIN, .08, 14)
    if cuff: tube((s * .6, y, 0), (s * .68, y, 0), .11, cuff, .11, 16)
    ball((s * .79, y - .01, .01), .11, SKIN, (1.05, .95, .9), 18, 12)         # 손(벙어리장갑 모양)
    ball((s * .76, y + .02, .09), .045, SKIN, (1, 1, 1), 10, 8)              # 엄지
    if pad: ball((s * .24, y + .05, 0), .17, pad, (1.1, .75, 1.05), 20, 12)

def top(i):
    if i == 0:   # 모험가 튜닉
        c = M("cl1", 0x5fae6e); torso(c); box((0, .5, 0), (.74, .1, .54), LEATHER, .04, 3)
        box((0, .5, .27), (.12, .1, .04), GOLD, .02, 2)
        box((0, 1.13, .2), (.3, .1, .14), M("cl2", 0xf5e6c8), .05, 3)               # 옷깃
        done("top_0"); [arm(s, c, LEATHER) for s in (1, -1)]; done("arms_0")
    elif i == 1:   # 농부 멜빵
        sh = M("cl2", 0xf5efe0); c = M("cl1", 0x5b84c4); torso(sh)
        box((0, .62, .02), (.73, .46, .53), c, .12, 4)                                # 바지 위 멜빵 몸판
        box((0, .93, .23), (.36, .26, .08), c, .05, 3)
        for s in (1, -1): tube((s * .17, .95, .25), (s * .2, 1.24, 0), .035, c, None, 8); ball((s * .14, .98, .28), .03, GOLD, (1, 1, .6), 8, 6)
        done("top_1"); [arm(s, sh, None, True) for s in (1, -1)]; done("arms_1")
    elif i == 2:   # 마법사 로브
        c = M("cl1", 0x7c6ad0); torso(c, 1.0, .3)
        tube((0, .62, 0), (0, .16, 0), .37, c, .5, 28)                               # 치맛자락
        box((0, .62, .0), (.72, .08, .52), GOLD, .03, 2)
        box((0, 1.12, .21), (.26, .12, .1), GOLD, .04, 3)
        done("top_2"); [arm(s, c, GOLD) for s in (1, -1)]; done("arms_2")
    elif i == 3:   # 기사 갑옷
        c = M("cl1", 0x4f7fc8); torso(c)
        box((0, .9, .05), (.74, .5, .5), METAL, .14, 5, taper=(.9, .92))               # 가슴판
        box((0, .5, 0), (.75, .1, .55), LEATHER, .04, 3); box((0, .5, .28), (.12, .1, .04), GOLD, .02, 2)
        ball((0, .95, .29), .07, GOLD, (1, 1, .4), 12, 8)
        done("top_3"); [arm(s, c, METAL, pad=METAL) for s in (1, -1)]; done("arms_3")
    elif i == 4:   # 앞치마(요리사·상인)
        sh = M("cl1", 0xe8956a); ap = M("cl2", 0xfffaf0); torso(sh)
        box((0, .66, .23), (.5, .56, .06), ap, .05, 3); box((0, .58, .275), (.24, .14, .03), M("cl3", 0xf2b8c6), .03, 2)
        box((0, .55, 0), (.72, .06, .52), ap, .025, 2)
        done("top_4"); [arm(s, sh, ap) for s in (1, -1)]; done("arms_4")

# ---------- 아랫도리 4종(다리) ----------
def legs(i):
    for s in (1, -1):
        x = s * .17
        if i == 0:   # 긴바지 + 장화
            c = M("cl1", 0x5a6a9a); tube((x, .52, 0), (x, .2, .01), .12, c, .11, 16)
            box((x, .1, .03), (.2, .2, .26), SHOE, .07, 4)
        elif i == 1:   # 반바지 + 운동화
            c = M("cl1", 0xd9b07a); tube((x, .52, 0), (x, .34, 0), .13, c, .125, 16); tube((x, .36, 0), (x, .14, .01), .08, SKIN, .075, 14)
            box((x, .07, .04), (.19, .14, .26), M("cl2", 0xf06a6a), .06, 4); box((x, .015, .04), (.2, .03, .27), WHITE, .01, 2)
        elif i == 2:   # 치마 + 구두
            tube((x, .4, 0), (x, .14, .01), .075, M("cl2", 0xfaf3ea), .07, 14)
            box((x, .07, .04), (.18, .13, .24), M("shoe", 0x8a3a4a), .06, 4)
        elif i == 3:   # 헐렁바지 + 짚신
            c = M("cl1", 0x8a9a6a); tube((x, .52, 0), (x, .18, .01), .13, c, .1, 16); tube((x, .2, 0), (x, .15, .01), .08, M("cl2", 0xe8d8b0), .08, 12)
            tube((x, .14, .0), (x, .08, .01), .07, SKIN, .07, 12); box((x, .03, .04), (.18, .06, .26), M("shoe", 0xd8b878), .03, 3)
    if i == 2: tube((0, .6, 0), (0, .3, 0), .3, M("cl1", 0xf29ab8), .45, 28)          # 치마
    else: box((0, .5, 0), (.56, .16, .42), M("cl1", {0: 0x5a6a9a, 1: 0xd9b07a, 3: 0x8a9a6a}[i]), .07, 4)   # 골반
    done(f"legs_{i}")

# ---------- 모자 ----------
def hat(i):
    if i == 1:   # 투구
        o = ball((0, 1.8, -.02), .58, METAL, (1.03, .95, 1.03), 32, 20); cut(o, lambda x, y, z: y < 1.62 or (z > .2 and y < 1.86)); solidify(o, .04)
        box((0, 2.22, 0), (.1, .22, .7), M("cl1", 0xe85a5a), .04, 3)                 # 깃털 장식
        tube((0, 1.86, .52), (0, 1.62, .6), .05, METAL, .04, 10)
    elif i == 2:   # 마법 모자
        c = M("cl1", 0x6a5ac8); tube((0, 2.0, -.02), (0, 2.03, -.02), .82, c, .82, 36, cap=False)
        tube((0, 2.02, -.02), (0, 2.8, -.25), .44, c, .04, 28); tube((0, 2.04, -.02), (0, 2.16, -.03), .45, GOLD, .43, 28, cap=False)
    elif i == 3:   # 밀짚모자
        c = M("cl1", 0xf0d27a); tube((0, 2.02, 0), (0, 2.05, 0), .85, c, .85, 36)
        o = ball((0, 2.08, 0), .44, c, (1, .7, 1), 28, 16); cut(o, lambda x, y, z: y < 2.04)
        tube((0, 2.05, 0), (0, 2.12, 0), .455, M("cl2", 0xe8605a), .45, 28, cap=False)
    elif i == 4:   # 두건(숲지기)
        c = M("cl1", 0x5e9a5a); o = ball((0, 1.72, -.04), .6, c, (1.04, 1, 1.03), 32, 20)
        cut(o, lambda x, y, z: (z > .12 and y < 1.98 - abs(x) * .3) or y < 1.25); solidify(o, .04)
        tube((0, 1.95, -.5), (0, 1.6, -.78), .14, c, .02, 14)
    elif i == 5:   # 꽃 머리띠
        o = tube((0, 2.04, 0), (0, 2.08, 0), .53, M("cl1", 0x8fcf7a), .53, 32, cap=False); cut(o, lambda x, y, z: z > .3)
        for k, col in enumerate([0xf6a0b8, 0xfff0a0, 0xa0d0ff, 0xf6a0b8]):
            a = -1.2 + k * .8; ball((math.sin(a) * .52, 2.07, math.cos(a) * .52 - .02), .085, M("cl2", col), (1, .6, 1), 12, 8)
    else: return
    done(f"hat_{i}")

# ---------- 망토 ----------
def cape(i):
    c = M("cl1", {1: 0xd8564a, 2: 0x5e9a5a, 3: 0xc9a27a}[i])
    if i == 1:   # 긴 망토
        o = tube((0, 1.22, -.2), (0, .18, -.36), .36, c, .62, 28, cap=False); cut(o, lambda x, y, z: z > -.18 + (1.2 - y) * .05); solidify(o, .03)
        box((0, 1.2, -.05), (.62, .1, .42), c, .05, 3); ball((0, 1.16, .22), .06, GOLD, (1, 1, .5), 12, 8)
    elif i == 2:   # 짧은 망토(케이프)
        o = tube((0, 1.26, -.02), (0, .82, -.06), .34, c, .55, 28, cap=False); cut(o, lambda x, y, z: z > .2 and abs(x) < .12); solidify(o, .03)
        ball((0, 1.18, .25), .055, GOLD, (1, 1, .5), 12, 8)
    elif i == 3:   # 털 숄
        o = tube((0, 1.24, 0), (0, 1.02, 0), .38, c, .5, 28, cap=False); solidify(o, .08)
        for k in range(14): a = k / 14 * 6.283; ball((math.sin(a) * .47, 1.03, math.cos(a) * .47), .09, M("cl2", 0xf4ead8), (1, .7, 1), 10, 8)
    done(f"cape_{i}")

head()
for i in range(6): hair(i)
for i in range(5): top(i)
for i in range(4): legs(i)
for i in range(1, 6): hat(i)
for i in range(1, 4): cape(i)

tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
tris = sum(tri(o) for o in bpy.data.objects if o.type == "MESH")
print("PARTS", " ".join(f"{o.name}:{tri(o)}" for o in sorted(bpy.data.objects, key=lambda o: o.name) if o.type == "MESH"))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_apply=True, export_normals=True, export_materials="EXPORT")
print("KIT", OUT, len([o for o in bpy.data.objects if o.type == "MESH"]), "parts", tris, "tris")
