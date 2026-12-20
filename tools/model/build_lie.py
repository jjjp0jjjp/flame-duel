# 用 Blender（bpy 模組，無介面）以腳本建出「烈」的 3D 模型，匯出遊戲用的精簡二進位。
#   /opt/bpyenv/bin/python tools/model/build_lie.py [--out 輸出.bin] [--js src/js/48b-m3d0.js] [--blend 存檔.blend]
#   （bpy 模組：pip install bpy，需 Python 3.11）
# 座標：遊戲端 X＝面向前方、Y＝上、Z＝朝鏡頭（角色的右側）；單位＝遊戲單位（角色約 150 高）。
# Blender 內部是 Z 朝上，轉換：blender(x,y,z) = (X, -Z, Y)。
# 做法：身體由多個橢球、膠囊（胸、胸肌、三角肌、二頭肌…）疊出來，Voxel Remesh 融合成一張平滑的網格，
# 減面後用骨頭熱擴散（Blender 自動權重）綁骨；頭、頭髮、頭帶、拳套、鞋子等是剛體，100% 跟著一根骨頭。
import bpy, bmesh, math, struct, sys, json
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else 'tools/model/out/lie.bin'
BLEND = sys.argv[sys.argv.index('--blend') + 1] if '--blend' in sys.argv else None
JS = sys.argv[sys.argv.index('--js') + 1] if '--js' in sys.argv else None  # 遊戲用：產生內嵌 base64 的 JS 檔

def B(p):  # 遊戲座標 → Blender 座標
    return Vector((p[0], -p[2], p[1]))

# ---- 材質表：顏色、是否描外框、是否貼片（臉部五官等，不受光、不描邊）
MATS = [
    ('skin', '#f0c09a', 1, 0), ('top', '#e8473b', 1, 0), ('pants', '#2b2d42', 1, 0), ('wrap', '#b02a22', 1, 0),
    ('glove', '#c0302a', 1, 0), ('white', '#f6f6f6', 1, 0), ('shoe', '#f4f4f4', 1, 0), ('sole', '#b9bccb', 1, 0),
    ('belt', '#ffd23d', 1, 0), ('hair', '#ff6a3d', 1, 0), ('eyew', '#fffaf0', 0, 1), ('iris', '#2a1612', 0, 1),
    ('brow', '#4a1c12', 0, 1), ('mouth', '#6a2a24', 0, 1), ('emblem', '#ffd23d', 0, 1), ('shine', '#ffffff', 0, 1),
    ('lapel', '#ffffff', 0, 1), ('lace', '#c8ccd8', 0, 1), ('cuff', '#f6f6f6', 1, 0),
    ('face', '#f0c09a', 1, 2), ('lid', '#1a1012', 0, 1),
]
# 第 4 欄：0＝卡通明暗、1＝貼片（不受光、不描邊）、2＝臉（只有柔和的兩階，同 2D 臉上不做硬陰影）
MI = {m[0]: i for i, m in enumerate(MATS)}

# ---- 骨架（綁定姿勢＝2D 骨架比例往上移 5：骨盆 57、頸根 103、肩 100、頭中心 120；腿長和 2D 一樣 28＋28）
# 綁定用 A 字姿勢（手臂往外張 48°、兩腿各張 6°）：體素融合時手臂不會和軀幹、兩腿不會彼此黏在一起；
# 遊戲裡的姿勢全部由 IK 從關節算出來，綁定姿勢長什麼樣都不影響。
# R＝靠鏡頭那側（遊戲裡是後手、前腳），L＝遠側（前手、後腳）
def _arm(z):
    a = math.radians(48); u = Vector((0, -math.cos(a), math.sin(a) * z))
    S = Vector((0, 100, 16 * z)); E = S + u * 24 + Vector((-1.5, 0, 0)); W = E + u * 24 + Vector((1.5, 0, 0))
    return S, E, W, W + u * 10, u
def _leg(z):
    a = math.radians(6); u = Vector((0, -math.cos(a), math.sin(a) * z))
    H = Vector((0, 56, 8.2 * z)); K = H + u * 28 + Vector((1.5, 0, 0)); A = K + u * 28 + Vector((-1.5, 0, 0))
    return H, K, A, u
J = {}
for s, z in (('R', 1), ('L', -1)):
    J['arm' + s] = _arm(z); J['leg' + s] = _leg(z)
T3 = lambda v: (round(v.x, 3), round(v.y, 3), round(v.z, 3))
BONES = [
    # 名稱, 頭, 尾, 父
    ('pelvis', (0, 57, 0), (0, 69, 0), None),
    ('spine', (0, 69, 0), (0, 85, 0), 'pelvis'),
    ('chest', (0, 85, 0), (0, 103, 0), 'spine'),
    ('neck', (0, 103, 0), (0.8, 111, 0), 'chest'),
    ('head', (0.8, 111, 0), (0.8, 133, 0), 'neck'),
]
for s in ('R', 'L'):
    S, E, W, Ht, _ = J['arm' + s]; H, K, A, _ = J['leg' + s]
    BONES += [
        ('uarm' + s, T3(S), T3(E), 'chest'),
        ('farm' + s, T3(E), T3(W), 'uarm' + s),
        ('hand' + s, T3(W), T3(Ht), 'farm' + s),
        ('thigh' + s, T3(H), T3(K), 'pelvis'),
        ('shin' + s, T3(K), T3(A), 'thigh' + s),
        ('foot' + s, T3(A), T3(A + Vector((9, -4, 0))), 'shin' + s),
    ]
BI = {b[0]: i for i, b in enumerate(BONES)}

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def new_obj(name, bm, mat, grp, bone=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])  # 面一律朝外（背面剔除、外框要用）
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o['mat'] = mat; o['grp'] = grp
    if bone: o['bone'] = bone
    return o

def align_mat(d):  # 讓區域 Z 軸對齊方向 d 的旋轉矩陣
    d = d.normalized()
    return d.to_track_quat('Z', 'Y').to_matrix().to_4x4()

def ell(c, r, mat, grp='body', bone=None, rot=None, seg=24, ring=16):
    """橢球。c、r 是遊戲座標（r＝前後、上下、左右半徑）；rot＝(方向, 角度) 繞遊戲軸旋轉，或 Matrix"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=1)
    S = Matrix.Diagonal((r[0], r[2], r[1], 1))
    R = rot if isinstance(rot, Matrix) else Matrix.Identity(4)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(B(c)) @ R @ S, verts=bm.verts)
    return new_obj('e', bm, mat, grp, bone)

def cap(p0, p1, r0, r1, mat, grp='body', bone=None, seg=20):
    """膠囊：p0→p1 的截錐＋兩端球"""
    a, b = B(p0), B(p1); d = b - a; L = d.length
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=L)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ align_mat(d), verts=bm.verts)
    for p, r in ((a, r0), (b, r1)):
        g = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg * 3 // 5), radius=r)
        bmesh.ops.translate(bm, vec=p, verts=g['verts'])
    return new_obj('c', bm, mat, grp, bone)

def cone(base, tip, r, mat, grp, bone, seg=12):
    a, b = B(base), B(tip); d = b - a; L = d.length
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=0.05, depth=L)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ align_mat(d), verts=bm.verts)
    return new_obj('k', bm, mat, grp, bone)

def torus(c, R, r, mat, grp, bone, tilt=0, seg=24, rs=6):
    """橫躺的橢圓環（繞遊戲 Y 軸），R＝(前後半徑, 左右半徑)；tilt＝前低後高的傾斜（度，繞 Z）"""
    bm = bmesh.new()
    vs = []
    for i in range(seg):
        a = i / seg * math.tau
        ring = []
        for j in range(rs):
            b = j / rs * math.tau
            cx, cz = math.cos(a) * R[0], math.sin(a) * R[1]
            nx, nz = math.cos(a), math.sin(a)
            ring.append(bm.verts.new(B((cx + nx * r * math.cos(b), r * math.sin(b), cz + nz * r * math.cos(b)))))
        vs.append(ring)
    for i in range(seg):
        for j in range(rs):
            bm.faces.new((vs[i][j], vs[(i + 1) % seg][j], vs[(i + 1) % seg][(j + 1) % rs], vs[i][(j + 1) % rs]))
    T = Matrix.Translation(B(c)) @ Matrix.Rotation(math.radians(tilt), 4, Vector((0, -1, 0)))
    bmesh.ops.transform(bm, matrix=T, verts=bm.verts)
    return new_obj('t', bm, mat, grp, bone)

def box(c, size, mat, grp, bone, rz=0, ry=0, bevel=0.0, rx=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    S = Matrix.Diagonal((size[0], size[2], size[1], 1))
    R = Matrix.Rotation(math.radians(ry), 4, Vector((0, 0, 1))) @ Matrix.Rotation(math.radians(rz), 4, Vector((0, -1, 0))) @ Matrix.Rotation(math.radians(rx), 4, Vector((1, 0, 0)))
    bmesh.ops.transform(bm, matrix=Matrix.Translation(B(c)) @ R @ S, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
    return new_obj('b', bm, mat, grp, bone)

def rot_to(d, roll=0):  # 讓橢球的「上下」軸（區域 Z＝遊戲 Y）對齊遊戲方向 d
    return align_mat(B(d) - B((0, 0, 0)))

def smooth_normals(o, iters, factor):
    """在平滑過的副本上算頂點法線（拓樸不變，用頂點序號對應），存成 o['sn']：卡通明暗的分界會乾淨很多"""
    c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c)
    m = c.modifiers.new('ns', 'SMOOTH'); m.factor = factor; m.iterations = iters
    ev = c.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh()
    ns = []
    for v in me.vertices: ns += [v.normal.x, v.normal.y, v.normal.z]
    ev.to_mesh_clear(); bpy.data.objects.remove(c)
    o['sn'] = ns

clear()
sc = bpy.context.scene

# ================= 身體（融合成一張網格）=================
body = []
E = lambda *a, **k: body.append(ell(*a, **k))
C = lambda *a, **k: body.append(cap(*a, **k))
E((0, 58.5, 0), (10.6, 10.4, 14.6), 'pants')          # 骨盆（寬鬆褲頭）
E((0.6, 70.0, 0), (8.8, 10.6, 12.2), 'top')           # 腹部
E((1.4, 87.5, 0), (11.0, 12.6, 15.0), 'top')          # 胸廓（寬厚）
for z in (1, -1):
    E((6.9, 91.6, 7.4 * z), (5.2, 6.0, 7.2), 'top')    # 胸肌
    E((-0.4, 99.4, 16.2 * z), (7.2, 7.4, 7.2), 'skin') # 三角肌
E((-3.4, 86, 0), (7.6, 13.5, 14.4), 'top')            # 背闊肌
E((-1.2, 101.0, 0), (6.0, 4.8, 11.0), 'skin')         # 斜方肌
C((-0.4, 100, 0), (0.9, 112.5, 0), 6.6, 6.0, 'skin')  # 脖子（粗）
for s in ('R', 'L'):
    S, El, Wr, _, u = J['arm' + s]
    C(tuple(S), tuple(El), 6.1, 4.9, 'skin')                                            # 上臂
    E(tuple(S + (El - S) * 0.45 + Vector((1.9, 0, 0))), (4.5, 7.4, 4.5), 'skin', rot=rot_to(tuple(El - S)))   # 二頭肌
    E(tuple(S + (El - S) * 0.42 + Vector((-2.9, 0, 0))), (3.9, 7.6, 4.1), 'skin', rot=rot_to(tuple(El - S)))  # 三頭肌
    C(tuple(El), tuple(Wr), 5.3, 4.3, 'wrap')                                           # 前臂（紅色纏布）
    E(tuple(El + (Wr - El) * 0.3 + Vector((0.6, 0, 0))), (5.0, 7.2, 5.1), 'wrap', rot=rot_to(tuple(Wr - El)))  # 前臂肌
    H, K, A, lu = J['leg' + s]
    C(tuple(H), tuple(K), 11.0, 8.6, 'pants')                                           # 大腿（寬鬆褲管）
    C(tuple(K), tuple(A + Vector((0, 4.5, 0))), 8.6, 7.6, 'pants')                   # 褲管收在腳踝上方，鞋子才露得出來                                            # 小腿（褲管往下微開）
    E(tuple(H + (K - H) * 0.45 + Vector((1.4, 0, 0))), (10.2, 12.6, 10.2), 'pants', rot=rot_to(tuple(K - H)))  # 大腿肌肉
# 合併 → Voxel Remesh（體素融合）→ 平滑 → 減面
bpy.ops.object.select_all(action='DESELECT')
for o in body: o.select_set(True)
bpy.context.view_layer.objects.active = body[0]
prims = [(o['mat'], o.matrix_world.copy(), o.data.copy()) for o in body]
bpy.ops.object.join()
bo = bpy.context.active_object; bo.name = 'body'
m = bo.modifiers.new('rm', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.7
bpy.ops.object.modifier_apply(modifier='rm')
m = bo.modifiers.new('sm', 'SMOOTH'); m.factor = 0.6; m.iterations = 4
bpy.ops.object.modifier_apply(modifier='sm')
m = bo.modifiers.new('dc', 'DECIMATE'); m.ratio = 0.045
bpy.ops.object.modifier_apply(modifier='dc')
bo['grp'] = 'body'
smooth_normals(bo, 10, 0.9)
# 材質：每個面找最近的原始零件
trees = []
for mat, mw, me in prims:
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(mw)
    trees.append((mat, BVHTree.FromBMesh(bm))); bm.free()
fm = []
for p in bo.data.polygons:
    c = p.center; best = None
    for mat, t in trees:
        hit = t.find_nearest(c)
        if hit[0] is not None and (best is None or hit[3] < best[0] - 0.35 or (hit[3] < best[0] + 0.35 and mat == 'top' and best[1] == 'skin' and c.z < 99)):
            best = (hit[3], mat)
    fm.append(MI[best[1]] if best else 0)
bo['fmat'] = fm

# ================= 頭（剛體：head）=================
head = []
HE = lambda c, r, mat='skin', **k: head.append(ell(c, r, mat, 'head', 'head', **k))
# 年輕的臉：平滑的蛋形，只留一點下顎角與下巴（男性特徵），不做顴骨、法令的起伏（會顯老）
HE((0, 122.4, 0), (13.0, 13.4, 11.6), 'face')          # 腦殼
HE((4.4, 114.6, 0), (8.6, 9.8, 9.4), 'face')           # 臉
HE((8.8, 108.4, 0), (3.8, 3.4, 4.6), 'face')           # 下巴
for z in (1, -1):
    HE((2.6, 110.8, 6.2 * z), (4.0, 3.2, 3.0), 'face') # 下顎角（淡淡的稜角）
HE((10.4, 121.6, 0), (2.4, 1.6, 7.4), 'face')          # 眉骨
HE((12.0, 116.8, 0), (2.0, 3.0, 1.5), 'face', rot=Matrix.Rotation(math.radians(-14), 4, Vector((0, -1, 0))))  # 鼻子（小）
bpy.ops.object.select_all(action='DESELECT')
for o in head: o.select_set(True)
bpy.context.view_layer.objects.active = head[0]
bpy.ops.object.join()
ho = bpy.context.active_object; ho.name = 'head'
m = ho.modifiers.new('rm', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.5
bpy.ops.object.modifier_apply(modifier='rm')
m = ho.modifiers.new('sm', 'SMOOTH'); m.factor = 0.8; m.iterations = 6
bpy.ops.object.modifier_apply(modifier='sm')
m = ho.modifiers.new('dc', 'DECIMATE'); m.ratio = 0.05
bpy.ops.object.modifier_apply(modifier='dc')
ho['mat'] = 'face'; ho['grp'] = 'head'; ho['bone'] = 'head'
smooth_normals(ho, 12, 1.0)
for z in (1, -1):
    ell((-1.4, 117.0, 11.2 * z), (3.2, 4.6, 1.6), 'face', 'head', 'head', seg=12, ring=8)  # 耳朵
# 五官（貼片）：眼白、虹膜、反光、眉毛、嘴
for z in (1, -1):
    ell((10.75, 118.6, 4.9 * z), (1.0, 3.0, 2.6), 'eyew', 'face', 'head', seg=12, ring=8)       # 眼白（大）
    ell((11.45, 118.3, 5.2 * z), (0.75, 2.3, 1.55), 'iris', 'face', 'head', seg=10, ring=6)    # 虹膜
    ell((11.95, 119.5, 5.6 * z), (0.4, 0.75, 0.55), 'shine', 'face', 'head', seg=6, ring=4)    # 反光
    box((11.25, 121.3, 4.8 * z), (1.3, 0.95, 5.8), 'lid', 'face', 'head', ry=-6 * z, rx=6 * z)  # 粗上眼瞼
    box((11.6, 123.7, 5.0 * z), (1.4, 1.5, 5.6), 'brow', 'face', 'head', ry=-8 * z, rx=-14 * z) # 劍眉：往鼻樑壓低
box((12.05, 110.5, 0), (0.9, 0.55, 4.0), 'mouth', 'face', 'head')
for z in (1, -1):
    box((12.55, 114.4, 1.3 * z), (0.6, 0.45, 1.3), 'mouth', 'face', 'head', ry=-20 * z)  # 鼻孔的短線

# ================= 頭髮（剛體：head）：髮帽＋放射狀的尖刺，融合後保留尖端 =================
hair = [ell((-0.8, 125.6, 0), (14.0, 11.8, 12.6), 'hair', 'hair', 'head')]
SP = [  # 髮根（遊戲座標）, 方向, 長度, 粗細
    ((4, 133, 0), (0.45, 1, 0), 15, 4.6), ((-2, 134, 3), (-0.1, 1, 0.15), 17, 4.8), ((-7, 132, -3), (-0.6, 0.9, -0.1), 17, 4.8),
    ((-11, 128, 2), (-1, 0.55, 0.1), 16, 4.6), ((-12, 121, -2), (-1, 0.1, 0), 13, 4.2), ((-9, 124, 8), (-0.8, 0.45, 0.6), 13, 4.0),
    ((-9, 124, -8), (-0.8, 0.45, -0.6), 13, 4.0), ((0, 130, 9), (0, 0.8, 0.75), 11, 3.8), ((0, 130, -9), (0, 0.8, -0.75), 11, 3.8),
    ((8, 129, 4), (0.9, 0.5, 0.25), 10, 3.6), ((9, 127, -3), (0.85, 0.35, -0.2), 9, 3.4),
]
for root, d, L, r in SP:
    dv = Vector(d).normalized()
    hair.append(cone(root, tuple(Vector(root) + dv * L), r, 'hair', 'hair', 'head'))
# 瀏海：額前往下的短尖
for z, L in ((4, 6.5), (-1, 7.5), (-5, 6)):
    hair.append(cone((9.5, 127.5, z), (13.6, 121.5, z * 1.1), 2.6, 'hair', 'hair', 'head'))
for z, ty in ((5.2, 121.0), (1.4, 119.6), (-2.6, 120.4), (-6.2, 122.0)):   # 垂在額前的瀏海尖
    hair.append(cone((10.6, 128.0, z), (13.4, ty, z * 1.12), 2.5, 'hair', 'hair', 'head'))
bpy.ops.object.select_all(action='DESELECT')
for o in hair: o.select_set(True)
bpy.context.view_layer.objects.active = hair[0]
bpy.ops.object.join()
hr = bpy.context.active_object; hr.name = 'hair'
m = hr.modifiers.new('rm', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.45
bpy.ops.object.modifier_apply(modifier='rm')
m = hr.modifiers.new('dc', 'DECIMATE'); m.ratio = 0.022
bpy.ops.object.modifier_apply(modifier='dc')
hr['mat'] = 'hair'; hr['grp'] = 'hair'; hr['bone'] = 'head'

# ================= 頭帶（白）、腰帶（黃）、胸前標誌與交領 =================
torus((0.6, 123.2, 0), (13.7, 12.4), 2.2, 'white', 'acc', 'head', tilt=10)
box((-14.2, 124.8, 0), (3.0, 4.4, 4.6), 'white', 'acc', 'head', bevel=0.6)           # 頭帶結
box((-22.0, 121.2, 1.6), (15, 3.6, 0.9), 'white', 'acc', 'head', rz=24, ry=-6)       # 帶尾
box((-20.6, 117.2, -1.4), (12.5, 3.2, 0.9), 'white', 'acc', 'head', rz=40, ry=8)
torus((0.4, 61.6, 0), (11.8, 14.6), 2.8, 'belt', 'acc', 'pelvis', tilt=-4)
box((13.0, 61.0, 4.4), (3.4, 5.0, 6.0), 'belt', 'acc', 'pelvis', bevel=0.8)           # 腰帶結
box((15.0, 52.4, 6.4), (1.3, 13.0, 3.6), 'belt', 'acc', 'pelvis', rz=-10, ry=-14)       # 帶尾
box((14.6, 53.2, 2.4), (1.3, 11.0, 3.6), 'belt', 'acc', 'pelvis', rz=-6, ry=6)
ell((12.9, 90.6, 3.6), (1.0, 3.6, 3.0), 'emblem', 'deco', 'chest', seg=8, ring=6)    # 胸前黃色標誌
for z0, z1 in ((7.5, -1.5), (-6.5, 1.0)):
    a, b = Vector((9.8, 100.4, z0 * 1.1)), Vector((11.2, 81.0, z1))
    cap(tuple(a), tuple(b), 0.85, 0.85, 'lapel', 'deco', 'chest', seg=6)              # 白色交領

# ================= 拳套、護腕、鞋子（剛體）=================
for s, z in (('R', 1), ('L', -1)):
    _, _, W0, _, hd = J['arm' + s]
    g = W0 + hd * 7.2
    ell(tuple(g), (7.6, 8.8, 6.6), 'glove', 'acc', 'hand' + s, rot=rot_to(tuple(hd)), seg=14, ring=10)  # 拳套本體
    ell(tuple(g + Vector((5.2, 0, 0)) - hd * 1.0), (2.8, 4.8, 2.8), 'glove', 'acc', 'hand' + s, rot=rot_to(tuple(hd)), seg=10, ring=6)  # 拇指
    cap(tuple(W0 - hd * 1.8), tuple(W0 + hd * 2.4), 5.0, 5.3, 'cuff', 'acc', 'hand' + s, seg=12)  # 白色護腕
    _, _, A, _ = J['leg' + s]
    ax, ay, az = A
    ell((ax + 4.6, ay - 2.2, az), (12.0, 6.6, 6.6), 'shoe', 'acc', 'foot' + s, seg=14, ring=8)              # 鞋身（厚實的運動鞋）
    ell((ax - 1.6, ay + 0.6, az), (6.2, 6.2, 6.2), 'shoe', 'acc', 'foot' + s, seg=10, ring=6)              # 鞋跟
    box((ax + 4.2, ay - 6.4, az), (24.4, 2.4, 11.4), 'sole', 'acc', 'foot' + s, bevel=0.8)  # 鞋底
    for i in range(3):
        box((ax + 5.6 + i * 2.8, ay + 2.4 - i * 1.0, az + 5.8 * z), (0.7, 0.6, 3.0), 'lace', 'deco', 'foot' + s, rz=-14)

# 頭部整體放大（配合寬肩大拳的身形，和 2D 的 HSZ 一樣）
HSC = 1.18; piv = B((0, 116.5, 0))
for o in sc.collection.objects:
    if o.type == 'MESH' and o.get('bone') == 'head':
        o.data.transform(Matrix.Translation(piv) @ Matrix.Scale(HSC, 4) @ Matrix.Translation(-piv))

# ================= 骨架＋綁定 =================
arm = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', arm); sc.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao
bpy.ops.object.mode_set(mode='EDIT')
for n, h, t, par in BONES:
    eb = arm.edit_bones.new(n); eb.head = B(h); eb.tail = B(t)
    if par: eb.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
# 身體：骨頭熱擴散自動權重
bpy.ops.object.select_all(action='DESELECT')
bo.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('body vgroups', len(bo.vertex_groups), 'verts', len(bo.data.vertices))

# ================= 匯出 =================
def hexrgb(h): h = h.lstrip('#'); return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
VP, VN, VM, VJ, VW, IDX = [], [], [], [], [], []
stats = {}
dg = bpy.context.evaluated_depsgraph_get()
for o in list(sc.collection.objects):
    if o.type != 'MESH' or o.get('grp') is None: continue
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(o.matrix_world)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    fmat = o.get('fmat'); rigid = o.get('bone'); base = len(VP); sn = o.get('sn')
    bm.normal_update()
    # 身體：每個頂點的骨頭權重（取前 4 大、正規化）
    vw = None
    if o.name == 'body':
        names = [g.name for g in o.vertex_groups]; vw = []
        for v in me.vertices:
            ws = sorted(((g.weight, BI[names[g.group]]) for g in v.groups if g.weight > 0.01), reverse=True)[:4]
            tot = sum(w for w, _ in ws) or 1
            vw.append([(BI['pelvis'], 1.0)] if not ws else [(b, w / tot) for w, b in ws])
    # 材質：剛體整個物件一種；身體依面（三角化後面的順序和原面不同，改用頂點→最近面的材質）
    vmat = [MI[o['mat']]] * len(bm.verts) if o.get('mat') else [0] * len(bm.verts)
    if fmat is not None:
        vmat = [0] * len(bm.verts)
        for v in me.vertices: pass
        cnt = [dict() for _ in range(len(bm.verts))]
        for i, p in enumerate(me.polygons):
            for vi in p.vertices: cnt[vi][fmat[i]] = cnt[vi].get(fmat[i], 0) + 1
        vmat = [max(c, key=c.get) if c else 0 for c in cnt]
    for v in bm.verts:
        p, n = v.co, v.normal
        if sn is not None: n = Vector(sn[v.index * 3:v.index * 3 + 3])
        VP.append((p.x, p.z, -p.y)); VN.append((n.x, n.z, -n.y)); VM.append(vmat[v.index])
        if vw is not None:
            ws = vw[v.index] + [(0, 0.0)] * (4 - len(vw[v.index]))
            VJ.append([b for b, _ in ws]); VW.append([w for _, w in ws])
        else:
            VJ.append([BI[rigid], 0, 0, 0]); VW.append([1.0, 0, 0, 0])
    for f in bm.faces:
        IDX.append([base + v.index for v in f.verts])
    stats[o.name] = stats.get(o.name, 0) + len(bm.faces)
    bm.free()
print('verts', len(VP), 'tris', len(IDX))
# 身體的面材質用頂點多數決：三角形內三個頂點材質不同時，以出現最多者為準（著色器以頂點材質插值不行，改成每個三角形複製頂點）
# 為了邊界乾淨：把三角形依材質展開成獨立頂點（材質不同的邊界不共用頂點）
P2, N2, M2, J2, W2, I2 = [], [], [], [], [], []
key = {}
for tri in IDX:
    ms = [VM[i] for i in tri]; mt = max(set(ms), key=ms.count)
    out = []
    for i in tri:
        k = (i, mt)
        if k not in key:
            key[k] = len(P2); P2.append(VP[i]); N2.append(VN[i]); M2.append(mt); J2.append(VJ[i]); W2.append(VW[i])
        out.append(key[k])
    I2.append(out)
nv = len(P2); nt = len(I2)
# 量化：位置 ×32 存 int16；法線 int8；權重 uint8
buf = bytearray()
hdr = {'v': 1, 'nv': nv, 'nt': nt, 'mats': [[m[0], m[1], m[2], m[3]] for m in MATS],
       'bones': [[b[0], list(b[1]), list(b[2]), (BI[b[3]] if b[3] else -1)] for b in BONES]}
hj = json.dumps(hdr, separators=(',', ':')).encode()
buf += struct.pack('<I', len(hj)) + hj
while len(buf) % 4: buf += b' '
for p in P2: buf += struct.pack('<3h', *[max(-32767, min(32767, round(x * 32))) for x in p])
for n in N2:
    l = math.sqrt(sum(x * x for x in n)) or 1
    buf += struct.pack('<3b', *[max(-127, min(127, round(x / l * 127))) for x in n])
buf += bytes(M2)
for j in J2: buf += bytes(j)
for w in W2:
    q = [round(x * 255) for x in w]; q[0] += 255 - sum(q)
    buf += bytes(q)
while len(buf) % 2: buf += b'\0'
for t in I2: buf += struct.pack('<3H', *t)
import os
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'wb').write(buf)
print('wrote', OUT, len(buf), 'bytes', 'nv', nv, 'nt', nt, stats)
if JS:
    import base64
    open(JS, 'w').write('// 自動產生（tools/model/build_lie.py --js）：烈的 3D 模型，Blender 腳本建模、綁骨後匯出的二進位（base64）\n'
                     'const M3B0=\'' + base64.b64encode(bytes(buf)).decode() + '\';\n')
    print('wrote', JS)
if BLEND: bpy.ops.wm.save_as_mainfile(filepath=BLEND)
