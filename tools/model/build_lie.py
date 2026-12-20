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
    ('glove', '#c0302a', 1, 3), ('white', '#f6f6f6', 1, 0), ('shoe', '#f4f4f4', 1, 3), ('sole', '#b9bccb', 1, 0),
    ('belt', '#ffd23d', 1, 0), ('hair', '#ff6a3d', 1, 6), ('eyew', '#fbf8f2', 0, 1), ('iris', '#3a2418', 0, 1),
    ('brow', '#c4502e', 0, 1), ('mouth', '#462b34', 0, 1), ('emblem', '#ffd23d', 0, 1), ('shine', '#ffffff', 0, 1),
    ('lapel', '#ffffff', 0, 1), ('lace', '#c8ccd8', 0, 1), ('cuff', '#f6f6f6', 1, 0),
    ('face', '#f0c09a', 1, 2), ('lid', '#1a1012', 0, 1),
    ('mouthO', '#4a1414', 0, 1), ('teeth', '#f4ede2', 0, 1), ('lidc', '#1a1012', 0, 1), ('browA', '#c4502e', 0, 1),
    ('knot', '#ffd23d', 1, 5), ('earl', '#5a3a34', 0, 1),
    ('irisl', '#716159', 0, 1), ('pupil', '#0a0606', 0, 1), ('browO', '#1a1012', 0, 1), ('browAO', '#1a1012', 0, 1),
    ('nosel', '#462b34', 0, 1), ('noseb', '#c8987c', 0, 1), ('mouthL', '#1a1012', 0, 1),
    ('bang', '#ff6a3d', 1, 16), ('earm', '#f0c09a', 1, 12),
]
# 第 4 欄：0＝卡通明暗、1＝貼片（不受光、不描邊）、2＝臉（只有柔和的兩階，同 2D 臉上不做硬陰影）、3＝卡通＋光澤（拳套、鞋）、
#        5＝卡通＋深度往鏡頭偏（腰帶結與帶尾：2D 裡畫在腿上面，3D 裡抬起的近側大腿不該把它擋掉）；
#        6＝頭髮（卡通＋光澤，但暗面多、亮面與輪廓光少：2D 的頭髮以飽和的底色為主）；
#        再加 10＝細外框（瀏海、耳朵：疊在頭上的小零件，外框太粗會把頭帶、臉頰蓋掉）
# 表情貼片（mouthO 張嘴、teeth 牙齒、lidc 閉眼、browA 怒眉）平常隱藏，遊戲依狀態切換
# 身體分 8 個部位：每個頂點記下到各部位的距離，著色器逐像素取最近的部位上色，並在部位交界畫線（衣服邊緣、肌肉分界）
REG = ['neck', 'delt', 'uarm', 'farm', 'torso', 'pec', 'pelv', 'legs']
REGMAT = ['skin', 'skin', 'skin', 'wrap', 'top', 'top', 'pants', 'pants']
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

def new_obj(name, bm, mat, grp, bone=None, recalc=True):
    if recalc: bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])  # 面一律朝外（背面剔除、外框要用）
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

def cyl(p0, p1, r0, r1, mat, grp, bone, seg=14):
    """有底的圓柱（護腕：兩端都藏在拳套、前臂裡，不需要球形端蓋）"""
    a, b = B(p0), B(p1); d = b - a
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ align_mat(d), verts=bm.verts)
    return new_obj('y', bm, mat, grp, bone)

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

def ell_ax(c, axes, radii, mat, grp, bone, seg=12, ring=8):
    """三軸任意方向的橢球：axes＝三個遊戲座標的單位方向，radii＝對應半徑"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=1)
    a, b, cc = [B(v) * r for v, r in zip(axes, radii)]
    M = Matrix(((a.x, b.x, cc.x, 0), (a.y, b.y, cc.y, 0), (a.z, b.z, cc.z, 0), (0, 0, 0, 1)))
    bmesh.ops.transform(bm, matrix=Matrix.Translation(B(c)) @ M, verts=bm.verts)
    return new_obj('ea', bm, mat, grp, bone)

def surf_view(bvh, u, v, th):
    """3/4 視角（往鏡頭轉 th 弧度）下，畫面座標 (u 橫, v 高) 那條視線打到網格表面的點（遊戲座標）與朝鏡頭方向"""
    c, s_ = math.cos(th), math.sin(th)
    toward = Vector((s_, 0, c)); o = Vector((c * u, v, -s_ * u)) + toward * 60
    loc = bvh.ray_cast(B(o), B(-toward))[0]
    if loc is None: return None, toward
    return Vector((loc.x, loc.z, -loc.y)), toward

def tri_decal(A, Bq, Cq, mat, grp, bone, bvh, th, n=4, off=0.5, depth=1.0):
    """貼在曲面上的三角形貼片：三個角是 3/4 視角下的畫面座標 (u, v)，細分後沿視線投射到表面，
    所以在遊戲的鏡頭角度看起來是端正的三角形"""
    bm = bmesh.new(); fr = {}; bk = {}
    for i in range(n + 1):
        for j in range(n + 1 - i):
            a, b2, c2 = (n - i - j) / n, i / n, j / n
            u = A[0] * a + Bq[0] * b2 + Cq[0] * c2; v = A[1] * a + Bq[1] * b2 + Cq[1] * c2
            P, t = surf_view(bvh, u, v, th)
            fr[(i, j)] = bm.verts.new(B(P + t * off)); bk[(i, j)] = bm.verts.new(B(P - t * depth))
    for i in range(n):
        for j in range(n - i):
            bm.faces.new((fr[(i, j)], fr[(i + 1, j)], fr[(i, j + 1)])); bm.faces.new((bk[(i, j)], bk[(i, j + 1)], bk[(i + 1, j)]))
            if j < n - i - 1:
                bm.faces.new((fr[(i + 1, j)], fr[(i + 1, j + 1)], fr[(i, j + 1)])); bm.faces.new((bk[(i + 1, j)], bk[(i, j + 1)], bk[(i + 1, j + 1)]))
    loop = [(i, 0) for i in range(n + 1)] + [(n - k, k) for k in range(1, n + 1)] + [(0, n - k) for k in range(1, n)]
    for k in range(len(loop)):
        p, q = loop[k], loop[(k + 1) % len(loop)]
        bm.faces.new((fr[p], fr[q], bk[q], bk[p]))
    return new_obj('td', bm, mat, grp, bone)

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
def _tag(o, reg): o['reg'] = reg; return o
E = lambda *a, reg=4, **k: body.append(_tag(ell(*a, **k), reg))
C = lambda *a, reg=4, **k: body.append(_tag(cap(*a, **k), reg))
E((0, 58.5, 0), (10.6, 10.4, 14.6), 'pants', reg=6)   # 骨盆（寬鬆褲頭）
E((0.6, 70.0, 0), (8.8, 10.6, 12.2), 'top', reg=4)    # 腹部
E((1.4, 87.5, 0), (11.0, 12.6, 15.0), 'top', reg=4)   # 胸廓（寬厚）
for z in (1, -1):
    E((6.9, 91.6, 7.4 * z), (5.2, 6.0, 7.2), 'top', reg=5)     # 胸肌
    E((-0.4, 99.4, 16.2 * z), (7.2, 7.4, 7.2), 'skin', reg=1)  # 三角肌
E((-3.4, 86, 0), (7.6, 13.5, 14.4), 'top', reg=4)     # 背闊肌
E((-1.2, 101.0, 0), (6.0, 4.8, 11.0), 'skin', reg=0)  # 斜方肌
C((-0.4, 100, 0), (-0.6, 111.5, 0), 6.6, 5.6, 'skin', reg=0)  # 脖子（粗）：頂端藏在下顎裡
for s in ('R', 'L'):
    S, El, Wr, _, u = J['arm' + s]
    C(tuple(S), tuple(El), 6.1, 4.9, 'skin', reg=2)                                            # 上臂
    E(tuple(S + (El - S) * 0.45 + Vector((1.9, 0, 0))), (4.7, 7.6, 4.7), 'skin', reg=2, rot=rot_to(tuple(El - S)))   # 二頭肌
    E(tuple(S + (El - S) * 0.42 + Vector((-2.9, 0, 0))), (4.0, 7.8, 4.2), 'skin', reg=2, rot=rot_to(tuple(El - S)))  # 三頭肌
    C(tuple(El), tuple(Wr), 5.3, 4.3, 'wrap', reg=3)                                           # 前臂（紅色纏布）
    E(tuple(El + (Wr - El) * 0.3 + Vector((0.6, 0, 0))), (5.0, 7.2, 5.1), 'wrap', reg=3, rot=rot_to(tuple(Wr - El)))  # 前臂肌
    H, K, A, lu = J['leg' + s]
    C(tuple(H), tuple(K), 11.0, 8.6, 'pants', reg=7)                                           # 大腿（寬鬆褲管）
    C(tuple(K), tuple(A + Vector((0, 4.5, 0))), 8.6, 7.6, 'pants', reg=7)                       # 小腿（褲管收在腳踝上方，鞋子才露得出來）
    E(tuple(H + (K - H) * 0.45 + Vector((1.4, 0, 0))), (10.2, 12.6, 10.2), 'pants', reg=7, rot=rot_to(tuple(K - H)))  # 大腿肌肉
# 合併 → Voxel Remesh（體素融合）→ 平滑 → 減面
bpy.ops.object.select_all(action='DESELECT')
for o in body: o.select_set(True)
bpy.context.view_layer.objects.active = body[0]
prims = [(o['reg'], o.matrix_world.copy(), o.data.copy()) for o in body]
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
# 每個頂點到 8 個部位表面的距離（0.04 單位一階、最多 10.2）：著色器用它決定逐像素的部位與交界線
trees = [[] for _ in REG]
for reg, mw, me in prims:
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(mw)
    trees[reg].append(BVHTree.FromBMesh(bm)); bm.free()
# 同材質的交界（肌肉分界）只在這幾組、而且兩個零件表面夾角夠大（真的有凹折）時才畫線：胸肌下緣、三角肌、髖部
QD = 25.0
CREASE = {(4, 5), (1, 2), (6, 7)}
rd = []; cw = []
for v in bo.data.vertices:
    co = v.co; ds = []; ns = []
    for r, ts in enumerate(trees):
        best = min((t.find_nearest(co) for t in ts), key=lambda q: q[3])
        d = best[3]
        if REGMAT[r] == 'top':  # 腋下一帶讓上衣稍微佔多一點（袖口不要切進胸側）
            d = max(0.0, d - 0.35 * max(0.0, min(1.0, (101 - co.z) / 4)))
        ds.append(d); ns.append(best[1])
        rd.append(min(255, int(round(d * QD))))
    # 手肘切面：手肘往手腕 1.2 的平面，往手腕那側上臂距離加大、往肩膀那側纏布距離加大
    S_, El_, Wr_, _, ax_ = J['armR' if -co.y > 0 else 'armL']
    sd = (Vector((co.x, co.z, -co.y)) - (El_ + ax_ * 1.2)).dot(ax_)   # co 是 Blender 座標：遊戲 (x, y, z)＝(co.x, co.z, -co.y)
    ds[2] += max(0.0, sd); ds[3] += max(0.0, -sd)
    rd[-6] = min(255, int(round(ds[2] * QD))); rd[-5] = min(255, int(round(ds[3] * QD)))
    r1, r2 = sorted(range(8), key=lambda r: ds[r])[:2]
    if REGMAT[r1] != REGMAT[r2]: w = 1.0
    elif (min(r1, r2), max(r1, r2)) in CREASE:
        t = max(0.0, min(1.0, ((1 - ns[r1].dot(ns[r2])) - 0.05) / 0.2)); w = t * t * (3 - 2 * t)
    else: w = 0.0
    cw.append(int(round(w * 255)))
bo['rd'] = rd; bo['cw'] = cw

# ================= 頭（剛體：head）=================
# 大小與側臉輪廓對齊 2D 的頭（半徑 HR＝13.2、中心約 (0.4, 120)）。遊戲裡頭朝鏡頭只轉 TH（接近側臉）：
# 和 2D 一樣只看得到近側的眼睛，遠側的眼睛藏在鼻樑後面，所以不做。
# 五官、瀏海、耳內線都是「沿視線投影」的形狀：在 TH 視角的畫面座標 (u 橫、v 高) 裡照 2D 的畫法描出來，
# 再沿視線貼到頭上，所以從遊戲鏡頭看起來就是 2D 的五官（鏡頭是正交投影，頭的轉角固定）。
TH = 0.42                      # 頭朝鏡頭轉的角度：要和 48-3d.js 的 M3Y.h 一樣
CT, SN = math.cos(TH), math.sin(TH)
TW = Vector((SN, 0, CT))       # 朝鏡頭的方向（遊戲座標）
HR3, HCX, HCY = 13.2, 0.4, 120.0
U0 = HCX * CT                  # 頭中心的畫面 u
hp = lambda a, b: (U0 + a * HR3, HCY - b * HR3)   # 同 2D 的 hpt(a, b)（b 往下為正）
def scr(u, v, w=0.0):          # 畫面座標 (u, v)＋往鏡頭的深度 w → 遊戲座標
    return Vector((u * CT + w * SN, v, -u * SN + w * CT))
def tip_at(u, v, z):           # 畫面上的 (u, v)、模型的 z → 遊戲座標（頭髮尖端用）
    return ((u + z * SN) / CT, v, z)

def vray(bvhs, u, v):
    """畫面 (u, v) 的視線打到的最前面一點（遊戲座標）；沒打到回傳 None"""
    o = scr(u, v, 80.0); best = None
    for t in bvhs:
        loc = t.ray_cast(B(o), B(-TW))[0]
        if loc is not None:
            P = Vector((loc.x, loc.z, -loc.y))
            if best is None or P.dot(TW) > best.dot(TW): best = P
    return best

def prof(bvhs, v, lo=0.0, hi=30.0):
    """畫面高度 v 的頭部前緣（剪影最前面的 u）"""
    for _ in range(24):
        m_ = (lo + hi) / 2
        if vray(bvhs, m_, v) is None: hi = m_
        else: lo = m_
    return lo

# ---- 畫面座標的 2D 形狀工具
def _n2(x, y):
    l = math.hypot(x, y) or 1.0
    return (x / l, y / l)
def qbez(p0, c, p1, n=12):
    return [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1]) for t in (i / n for i in range(n + 1))]
def circ(c, r, n=18):
    return [(c[0] + r * math.cos(i / n * math.tau), c[1] + r * math.sin(i / n * math.tau)) for i in range(n)]
def area2(P):
    return sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
def ccw(P):
    return list(P) if area2(P) > 0 else list(P)[::-1]
def clip(P, Q):
    """多邊形 P ∩ 凸多邊形 Q（Sutherland–Hodgman）"""
    P = ccw(P); Q = ccw(Q)
    for i in range(len(Q)):
        a, b = Q[i], Q[(i + 1) % len(Q)]
        sd = lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        out = []
        for j in range(len(P)):
            p, q = P[j], P[(j + 1) % len(P)]; sp, sq = sd(p), sd(q)
            if sp >= 0: out.append(p)
            if (sp >= 0) != (sq >= 0):
                t = sp / (sp - sq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        P = out
        if len(P) < 3: return []
    return P
def grow(P, d):
    """多邊形往外擴 d（描邊用）"""
    P = ccw(P); n = len(P); out = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        n1 = _n2(b[1] - a[1], a[0] - b[0]); n2 = _n2(c[1] - b[1], b[0] - c[0]); m_ = _n2(n1[0] + n2[0], n1[1] + n2[1])
        k = max(0.4, m_[0] * n1[0] + m_[1] * n1[1])
        out.append((b[0] + m_[0] * d / k, b[1] + m_[1] * d / k))
    return out
def sline(pts, w, nc=5):
    """折線 → 圓頭粗線的外形（寬 w）"""
    h = w / 2; L = []; R = []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]; c = pts[min(len(pts) - 1, i + 1)]
        t = _n2(c[0] - a[0], c[1] - a[1]); L.append((p[0] - t[1] * h, p[1] + t[0] * h)); R.append((p[0] + t[1] * h, p[1] - t[0] * h))
    def arc(p, t, fwd):
        a0 = math.atan2(t[0], -t[1]) if fwd else math.atan2(-t[0], t[1])
        return [(p[0] + h * math.cos(a0 - math.pi * k / nc), p[1] + h * math.sin(a0 - math.pi * k / nc)) for k in range(1, nc)]
    te = _n2(pts[-1][0] - pts[-2][0], pts[-1][1] - pts[-2][1]); ts = _n2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
    return L + arc(pts[-1], te, True) + R[::-1] + arc(pts[0], ts, False)

def _flat(poly, maxe):
    """畫面座標多邊形 → 三角化、細分到邊長 < maxe 的 bmesh（還在 (u, v, 0) 平面上）"""
    P = []
    for p in ccw(poly):
        if not P or math.hypot(p[0] - P[-1][0], p[1] - P[-1][1]) > 1e-4: P.append(p)
    if len(P) > 3 and math.hypot(P[0][0] - P[-1][0], P[0][1] - P[-1][1]) < 1e-4: P.pop()
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((u, v, 0.0)) for u, v in P])
    bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='BEAUTY')
    for _ in range(6):
        lg = [e for e in bm.edges if e.calc_length() > maxe]
        if not lg: break
        bmesh.ops.subdivide_edges(bm, edges=lg, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return bm

def _depth(bvhs, u, v):
    P = vray(bvhs, u, v); k = 0
    while P is None and k < 40:   # 剛好在剪影外：往頭中心挪一點找深度
        k += 1; P = vray(bvhs, u + (U0 - u) * 0.025 * k, v)
    return P.dot(TW) if P is not None else 0.0

def vdecal(poly, mat, off, bvhs, grp='face', bone='head', maxe=1.3):
    """沿視線投影的貼片（單面、不受光、不描邊）：每個頂點貼到表面後再往鏡頭浮 off"""
    if len(poly) < 3: return None
    bm = _flat(poly, maxe)
    for v in bm.verts:
        u, w = v.co.x, v.co.y
        v.co = B(scr(u, w, _depth(bvhs, u, w) + off))
    bm.normal_update(); tw = B(TW)
    for f in bm.faces:
        if f.normal.dot(tw) < 0: f.normal_flip()
    return new_obj('vd', bm, mat, grp, bone, recalc=False)

def vslab(poly, mat, depthf, offf, th, grp, bone, maxe=0.9):
    """沿視線投影的薄片（有厚度、會描外框）：depthf(u, v)＝表面深度，前面在 +offf(u, v)，背面再往後 th"""
    bm0 = _flat(poly, maxe)
    uv = [(v.co.x, v.co.y) for v in bm0.verts]; idx = {v: i for i, v in enumerate(bm0.verts)}
    tris = [[idx[v] for v in f.verts] for f in bm0.faces]
    bnd = [(idx[e.verts[0]], idx[e.verts[1]]) for e in bm0.edges if len(e.link_faces) == 1]
    bm0.free()
    bm = bmesh.new(); F = []; K = []
    for u, w in uv:
        d = depthf(u, w); o = offf(u, w)
        F.append(bm.verts.new(B(scr(u, w, d + o)))); K.append(bm.verts.new(B(scr(u, w, d + o - th))))
    for t in tris:
        bm.faces.new([F[i] for i in t]); bm.faces.new([K[i] for i in t[::-1]])
    for a, b in bnd:
        bm.faces.new((F[a], F[b], K[b], K[a]))
    return new_obj('vs', bm, mat, grp, bone)

# ---- 頭型：側臉輪廓照 2D（額頭 12.7、鼻樑 13.3、鼻尖、嘴唇、方下巴、下顎角）
head = []
HE = lambda c, r, rz=0: head.append(ell(c, r, 'face', 'head', 'head', rot=Matrix.Rotation(math.radians(rz), 4, Vector((0, -1, 0))) if rz else None))
HE((0.6, 121.4, 0), (11.1, 11.0, 9.3))          # 腦殼
HE((5.2, 121.8, 0), (7.4, 7.6, 7.9))            # 額頭
HE((10.6, 120.9, 0), (2.1, 1.5, 5.4))           # 眉骨
HE((5.4, 115.8, 0), (6.8, 6.2, 7.5))            # 臉頰一帶
HE((8.2, 111.4, 0), (4.2, 3.4, 4.9))            # 嘴部
HE((11.0, 112.7, 0), (1.9, 1.5, 3.1))           # 上唇
HE((10.9, 110.9, 0), (1.7, 1.2, 2.7))           # 下唇
HE((10.6, 107.9, 0), (1.9, 1.9, 3.0))           # 下巴（方一點：男性）
HE((4.4, 109.6, 0), (7.4, 3.3, 6.8), rz=-15)    # 下顎（往後上揚；寬一點＝男性的方下顎，但不做會鼓出一圈輪廓的下顎角）
head.append(cap((12.0, 119.7, 0), (14.7, 115.6, 0), 1.0, 0.9, 'face', 'head', 'head', seg=16))  # 鼻樑
HE((14.5, 115.4, 0), (1.3, 1.2, 1.4))           # 鼻頭（鼻翼用線畫，同 2D）
bpy.ops.object.select_all(action='DESELECT')
for o in head: o.select_set(True)
bpy.context.view_layer.objects.active = head[0]
bpy.ops.object.join()
ho = bpy.context.active_object; ho.name = 'head'
m = ho.modifiers.new('rm', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.32
bpy.ops.object.modifier_apply(modifier='rm')
# 平滑：零件交界的凹折要抹平（不然背面外擴的外框會從凹處穿出來，臉上出現黑色裂紋），但鼻子要保留：離鼻樑越近平滑越少
_na, _nb = Vector((12.0, 119.7, 0)), Vector((14.7, 115.6, 0))
def _nd(p):
    t = max(0.0, min(1.0, (p - _na).dot(_nb - _na) / (_nb - _na).length_squared)); return (p - (_na + (_nb - _na) * t)).length
vg = ho.vertex_groups.new(name='sm')
for v in ho.data.vertices:
    d = _nd(Vector((v.co.x, v.co.z, -v.co.y))); t = max(0.0, min(1.0, (d - 1.6) / 2.6))
    vg.add([v.index], 0.15 + 0.85 * t * t * (3 - 2 * t), 'REPLACE')
m = ho.modifiers.new('sm', 'SMOOTH'); m.factor = 0.8; m.iterations = 22; m.vertex_group = 'sm'
bpy.ops.object.modifier_apply(modifier='sm')
m = ho.modifiers.new('dc', 'DECIMATE'); m.ratio = 0.035
bpy.ops.object.modifier_apply(modifier='dc')
ho['mat'] = 'face'; ho['grp'] = 'head'; ho['bone'] = 'head'
smooth_normals(ho, 12, 1.0)  # 外框沿大幅平滑過的法線外擴：小三角形才不會翻面（臉上冒出黑線）；臉的外框另外往後推（48-3d.js）
hbvh = BVHTree.FromObject(ho, bpy.context.evaluated_depsgraph_get())
HB = [hbvh]
print('profile', [(v, round(prof(HB, v), 2)) for v in (128, 124, 121.6, 118.7, 115.2, 113.8, 112.6, 110.8, 108.6, 107)])

# ---- 五官（照 2D 的 face()：MY＝年輕男性）
E = hp(.55, .1); ES = 1.22; EH = 1.24          # 2D：ES＝1.1×FK、FK＝HSZ/1.1（HSZ 1.22）
X = lambda a, b: (E[0] + a * ES, E[1] - b * ES)
XE = lambda a, b: (E[0] + a * ES, E[1] - b * ES * EH)
p0, c1, p2, c2 = XE(-2.4, -.4), XE(-.4, -2.1), XE(2.2, .05), XE(0, 1.45)   # 杏仁眼：外眼角上揚、內眼角略低
upper = qbez(p0, c1, p2, 14)
almond = ccw(upper + qbez(p2, c2, p0, 10)[1:-1])
ic = X(.55, -.12)                                 # 虹膜中心
vdecal(almond, 'eyew', 0.16, HB, maxe=0.9)                  # 眼白
vdecal(clip(circ(ic, 1.5 * ES, 22), almond), 'iris', 0.22, HB)                                   # 虹膜（被眼瞼裁掉上下）
vdecal(clip(clip(circ((ic[0] - .2, ic[1] - .9), 1.125, 16), circ(ic, 1.5 * ES, 22)), almond), 'irisl', 0.26, HB)  # 虹膜下半較亮
vdecal(clip(circ((ic[0] + .15, ic[1]), .6 * ES, 12), almond), 'pupil', 0.30, HB)               # 瞳孔
vdecal(clip(circ((ic[0] + .35 * ES, ic[1] + .6 * ES), .55 * ES, 10), almond), 'shine', 0.34, HB)  # 反光
vdecal(clip(circ((ic[0] - .55, ic[1] - .8), .32, 8), almond), 'shine', 0.34, HB)
vdecal(sline(upper, 1.75), 'lid', 0.40, HB, maxe=1.3)       # 粗上眼線
vdecal(sline([p0, XE(-3.2, -1.05)], 1.2), 'lid', 0.40, HB)   # 外眼角往上的小勾
def brow_shape(ang):                              # 劍眉：粗而直、貼近眼睛、眉頭往鼻樑壓（ang＝1：怒眉）
    o, at, it, ib, ab = X(-3.4, -3.25 - ang * .2), X(-.4, -4.4 + ang * .3), X(3.15, -3.45 + ang * .9), X(3.05, -2.05 + ang * .9), X(-.4, -3 + ang * .3)
    return ccw(qbez(o, at, it, 12) + qbez(ib, ab, o, 12)[:-1])
for ang, mb, mo in ((0, 'brow', 'browO'), (1, 'browA', 'browAO')):
    b_ = brow_shape(ang)
    vdecal(grow(b_, 0.32), mo, 0.42, HB)          # 眉毛描邊
    vdecal(b_, mb, 0.47, HB)
lc = [X(-2.2, -1), X(1.8, .4), X(-2, 1.6)]        # 閉眼「>」（受擊、倒地）
for a_, b_ in ((lc[0], lc[1]), (lc[1], lc[2])):
    vdecal(sline([a_, b_], 1.5), 'lidc', 0.40, HB, maxe=1.3)
# 鼻、嘴：2D 的位置跟著 3D 的側臉輪廓前後挪（3D 的鼻尖、嘴唇在畫面上比 2D 略後面）
dN = prof(HB, 115.1) - hp(1.15, .37)[0]
dM = prof(HB, 112.6) - hp(.95, .56)[0]
hpN = lambda a, b: (hp(a, b)[0] + dN, hp(a, b)[1])
hpM = lambda a, b: (hp(a, b)[0] + dM, hp(a, b)[1])
print('dN', round(dN, 2), 'dM', round(dM, 2))
vdecal(sline([hpN(.93, .42), hpN(.99, .43)], 0.8), 'nosel', 0.3, HB)                          # 鼻孔
vdecal(sline(qbez(hpN(.86, .36), hpN(.84, .42), hpN(.89, .45), 6), 0.7), 'nosel', 0.3, HB)    # 鼻翼
vdecal(sline(qbez(hp(.9, .06), hpN(.93, .24), hpN(.98, .33), 8), 0.75), 'noseb', 0.25, HB)    # 鼻樑側線
vdecal(sline(qbez(hpM(.66, .66), hpM(.8, .70), hpM(.91, .62), 8), 1.0), 'mouth', 0.3, HB)     # 嘴
mO = ccw([hpM(.66, .57), hpM(.93, .53), hpM(.91, .792), hpM(.7, .752)])                        # 張嘴（受擊、KO、攻擊）
vdecal(grow(mO, 0.4), 'mouthL', 0.28, HB)
vdecal(mO, 'mouthO', 0.33, HB)
ty_ = hpM(.66, .57)[1] - 0.6
vdecal(clip(mO, [(-99, ty_), (99, ty_), (99, 199), (-99, 199)]), 'teeth', 0.38, HB)            # 上排牙齒
ANCH = {'eye': [round(c, 2) for c in vray(HB, *E)]}   # 超必殺特寫的眼神閃光

# ---- 耳朵（近側；遠側藏在頭後面）：2D 的耳朵位置換回頭側的表面，扁橢球朝外，耳內「)」形線
EA = hp(-.24, .2)
Pe = vray(HB, *EA); hit_ = hbvh.find_nearest(B(Pe)); ne = Vector((hit_[1].x, hit_[1].z, -hit_[1].y)).normalized()
up_ = Vector((math.sin(.15), math.cos(.15), 0)); up_ = (up_ - ne * up_.dot(ne)).normalized(); fw_ = up_.cross(ne).normalized()
ear = ell_ax(tuple(Pe + ne * 0.5), (fw_, up_, ne), (2.7, 3.4, 1.3), 'earm', 'head', 'head', seg=12, ring=8)
ebvh = BVHTree.FromObject(ear, bpy.context.evaluated_depsgraph_get())
ek = 0.954
vdecal(sline([(EA[0] + .3 * ek + 1.3 * ek * math.cos(a), EA[1] + 1.3 * ek * math.sin(a)) for a in [1.4 - 2.8 * i / 8 for i in range(9)]], 0.6), 'earl', 0.2, [ebvh])

# ================= 頭帶（白）：沿頭型（後面沿髮帽）包一圈，高度、粗細同 2D（中心 126.7、寬 3.8）=================
# 頭髮的髮帽（解析橢球）：蓋住後腦到後頸（2D 的頭髮到 118），前面藏在頭帶下
CAPC, CAPR = Vector((-1.2, 125.0, 0)), (12.2, 10.0, 10.2)
AXX = 0.6; BY0, BY1 = 124.78, 128.54; NBD = 32
def cap_rad(a, y):
    k = 1 - ((y - CAPC.y) / CAPR[1]) ** 2
    if k <= 0: return 0.0
    dx, dz, ox = math.cos(a), math.sin(a), AXX - CAPC.x
    A_ = dx * dx / CAPR[0] ** 2 + dz * dz / CAPR[2] ** 2; B_ = 2 * ox * dx / CAPR[0] ** 2; C_ = ox * ox / CAPR[0] ** 2 - k
    D_ = B_ * B_ - 4 * A_ * C_
    return (-B_ + math.sqrt(D_)) / (2 * A_) if D_ > 0 else 0.0
def surf_rad(a, y):
    d = Vector((math.cos(a), 0, math.sin(a))); o = Vector((AXX, y, 0))
    loc = hbvh.ray_cast(B(o), B(d))[0]
    rh = (Vector((loc.x, loc.z, -loc.y)) - o).length if loc is not None else 8.0
    return max(rh, cap_rad(a, y))
SECT = [(BY0, -0.5), (BY0, 0.55), (BY0 + 0.45, 0.95), ((BY0 + BY1) / 2, 1.05), (BY1 - 0.45, 0.95), (BY1, 0.55), (BY1, -0.5)]
bm = bmesh.new(); rings = []; outer = []
for i in range(NBD):
    a = i / NBD * math.tau; d = Vector((math.cos(a), 0, math.sin(a)))
    rb, rm_, rt = surf_rad(a, BY0), surf_rad(a, (BY0 + BY1) / 2), surf_rad(a, BY1)
    ring = []
    for y, o in SECT:
        t = (y - BY0) / (BY1 - BY0); r = (rb * (1 - 2 * t) * (1 - t) + rm_ * 4 * t * (1 - t) + rt * t * (2 * t - 1)) + o
        ring.append(bm.verts.new(B(Vector((AXX, y, 0)) + d * r)))
    rings.append(ring); outer.append(Vector((AXX, (BY0 + BY1) / 2, 0)) + d * (rm_ + 1.05))
for i in range(NBD):
    for j in range(len(SECT) - 1):
        bm.faces.new((rings[i][j], rings[(i + 1) % NBD][j], rings[(i + 1) % NBD][j + 1], rings[i][j + 1]))
    bm.faces.new((rings[i][-1], rings[(i + 1) % NBD][-1], rings[(i + 1) % NBD][0], rings[i][0]))
band = new_obj('band', bm, 'white', 'acc', 'head')
bbvh_h = BVHTree.FromObject(band, bpy.context.evaluated_depsgraph_get())
# 頭帶結：畫面上頭帶最後面的那一點（偏近側），帶尾從這裡接 2D 的布料物理
kp = min(outer, key=lambda p: p.x * CT - p.z * SN); kd = (kp - Vector((AXX, kp.y, 0))).normalized()
kc = kp + kd * 1.0
ell(tuple(kc + Vector((0, 0.6, 0))), (2.3, 2.9, 2.3), 'white', 'acc', 'head', seg=10, ring=8)
ell(tuple(kc + kd * 0.8 + Vector((0, -1.4, 0.8))), (1.9, 2.3, 1.9), 'white', 'acc', 'head', seg=8, ring=6)
ANCH['hb'] = [round(c, 3) for c in kc + kd * 1.2]

# ================= 頭髮（剛體：head）：髮帽＋照 2D 剪影往後上方掃的尖刺＋垂過頭帶的瀏海，體素融合成一塊 =================
# 頭帶高度範圍內不能有頭髮跑到頭帶外面（2D 的頭帶畫在頭髮上面），所以尖刺的根部都在頭帶上方或下方
hair = [ell(tuple(CAPC), CAPR, 'hair', 'hair', 'head'),
        ell((9.5, 131.4, 0), (4.5, 2.6, 6.0), 'hair', 'hair', 'head')]   # 額頭上方往前的髮量（瀏海根部長在這裡）
def spk(root, tu, tv, tz, r):
    hair.append(cone(root, tip_at(tu, tv, tz), r, 'hair', 'hair', 'head'))
spk((-5.5, 120.5, 0), -21.5, 123.0, 0, 4.8)     # 後下
spk((-4.0, 131.5, 0), -23.0, 137.5, 0, 5.2)     # 後上
spk((-1.5, 133.0, 0), -11.5, 147.5, 0, 5.2)     # 頭頂後
spk((3.0, 133.5, 0), 5.5, 148.5, 0, 5.0)        # 頭頂
spk((6.5, 133.0, 0), 17.6, 138.0, 0, 4.6)       # 額前往前上翹的一撮
spk((-4.0, 130.5, 5.5), -18.5, 132.5, 8.0, 4.0) # 近側（頭髮的厚度）
spk((1.0, 132.5, 5.5), -4.0, 144.0, 7.5, 4.0)
spk((-6.5, 119.8, 2.5), -15.5, 116.8, 4.0, 3.2) # 後頸
# 瀏海：照 2D 的四撮彎髮束（根部在頭髮裡、尖端垂過頭帶到眉上），在畫面上描出外形後沿視線擠出厚度，
# 掛在頭帶前面 1 個單位（頭帶以下垂直掛著，不貼回額頭）；根部往後埋進頭髮
hk = HR3 / 14
SU = lambda x: U0 + x * hk; SV = lambda y: HCY + 1 - y * hk
def band_depth(u):
    P = vray([bbvh_h], u, (BY0 + BY1) / 2)
    if P is None: P = vray(HB, u, (BY0 + BY1) / 2)
    return P.dot(TW) if P is not None else 0.0
for x0, x1, tx, ty in [[-2, 4, .5, 1], [3, 8.5, 5.5, -3.5], [7.5, 12.5, 10, -4.2], [11, 14.5, 14, -2.5]]:
    ry = -12.6
    path = qbez((x0, ry), ((x0 + tx) / 2 - .9, (ry + ty) / 2 + 1.2), (tx, ty), 7) + qbez((tx, ty), ((x1 + tx) / 2 + .7, (ry + ty) / 2), (x1, ry), 7)[1:]
    poly = [(SU(x), SV(y)) for x, y in path]
    vr, vt = SV(ry), SV(ty)
    def offf(u, v, vr=vr):
        s = max(0.0, min(1.0, (vr - v) / (vr - BY1)))   # 根部（0）→ 頭帶上緣（1）
        return -3.6 + 4.6 * s * s * (3 - 2 * s)
    vslab(poly, 'bang', lambda u, v: band_depth(u), offf, 1.3, 'hair', 'head', maxe=2.2)
bpy.ops.object.select_all(action='DESELECT')
for o in hair: o.select_set(True)
bpy.context.view_layer.objects.active = hair[0]
bpy.ops.object.join()
hr = bpy.context.active_object; hr.name = 'hair'
m = hr.modifiers.new('rm', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.4
bpy.ops.object.modifier_apply(modifier='rm')
m = hr.modifiers.new('dc', 'DECIMATE'); m.ratio = 0.03
bpy.ops.object.modifier_apply(modifier='dc')
# 埋在頭裡的那部分髮帽切掉：它離額角、鬢角的皮膚太近，背面外擴的外框會從臉上穿出來
m = hr.modifiers.new('bo', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = ho; m.solver = 'EXACT'
bpy.ops.object.modifier_apply(modifier='bo')
hr['mat'] = 'hair'; hr['grp'] = 'hair'; hr['bone'] = 'head'

# ================= 腰帶（黃）、胸前標誌 =================
torus((0.4, 61.6, 0), (11.8, 14.6), 2.8, 'belt', 'acc', 'pelvis', tilt=-4)
box((9.2, 61.0, 14.6), (3.6, 5.2, 6.2), 'knot', 'acc', 'pelvis', ry=-49, bevel=0.9)   # 腰帶結：在腰帶前側偏鏡頭（3/4 視角下落在腰帶中段，同 2D）
bbvh = BVHTree.FromObject(bo, bpy.context.evaluated_depsgraph_get())
# 貼在身體上的貼片：權重照抄最近的身體頂點（剛體綁在一根骨頭上，身體彎的時候會陷進皮膚裡）
ETH = 0.5   # 標誌用的視角：腹部（.41）與胸口（.62）之間
tri_decal((2.2, 83.8), (-2.8, 75.6), (7.2, 75.6), 'emblem', 'deco', 'spine', bbvh, ETH, n=5, off=0.55)['wbody'] = 1   # 胸前黃色三角標誌
_p, _t = surf_view(bbvh, 2.2, 75.2, ETH)
ell(tuple(_p + _t * 0.3), (1.25, 1.25, 1.25), 'lapel', 'deco', 'spine', seg=8, ring=6)['wbody'] = 1  # 標誌下的白點

# ================= 拳套、護腕、鞋子（剛體）=================
for s, z in (('R', 1), ('L', -1)):
    _, _, W0, _, hd = J['arm' + s]
    u = hd; f = Vector((1, 0, 0)); m = f.cross(u) * z; m.normalize()   # u＝往拳峰、f＝拇指那側（前）、m＝掌心那側
    ell_ax(tuple(W0 + u * 6.4), (f, u, m), (6.8, 6.3, 5.9), 'glove', 'acc', 'hand' + s, seg=14, ring=10)  # 拳頭本體（手背＋掌）
    for fo in (3.2, 1.07, -1.07, -3.2):                                  # 四根彎起的手指：拳峰一排鼓起
        cap(tuple(W0 + u * 12.2 + f * fo - m * 2.5), tuple(W0 + u * 11.6 + f * fo + m * 2.7), 2.15, 1.95, 'glove', 'acc', 'hand' + s, seg=6)
    cap(tuple(W0 + u * 5.6 + f * 5.4 + m * 1.6), tuple(W0 + u * 11.0 + f * 1.3 + m * 4.7), 2.25, 1.95, 'glove', 'acc', 'hand' + s, seg=7)  # 拇指橫壓在手指前
    cyl(tuple(W0 - hd * 1.8), tuple(W0 + hd * 2.4), 5.0, 5.3, 'cuff', 'acc', 'hand' + s, seg=14)  # 白色護腕
    _, _, A, _ = J['leg' + s]
    ax, ay, az = A
    ell((ax + 4.6, ay - 2.2, az), (12.0, 6.6, 6.6), 'shoe', 'acc', 'foot' + s, seg=14, ring=8)              # 鞋身（厚實的運動鞋）
    ell((ax - 1.6, ay + 0.6, az), (6.2, 6.2, 6.2), 'shoe', 'acc', 'foot' + s, seg=10, ring=6)              # 鞋跟
    box((ax + 4.2, ay - 6.4, az), (24.4, 2.4, 11.4), 'sole', 'acc', 'foot' + s, bevel=0.8)  # 鞋底
    for i in range(3):
        box((ax + 5.6 + i * 2.8, ay + 2.4 - i * 1.0, az + 5.8 * z), (0.7, 0.6, 3.0), 'lace', 'deco', 'foot' + s, rz=-14)

# 錨點：頭帶結後緣（上面算好）、腰帶結下緣；頭部所有零件的六個極端點（遊戲端算畫面範圍用）
ANCH['bt'] = [9.6, 58.4, 15.0]
_hv = [Vector((v.co.x, v.co.z, -v.co.y)) for o in sc.collection.objects if o.type == 'MESH' and o.get('bone') == 'head' for v in o.data.vertices]
ANCH['hbx'] = [[round(c, 2) for c in max(_hv, key=k)] for k in (lambda p: p.x, lambda p: -p.x, lambda p: p.y, lambda p: -p.y, lambda p: p.z, lambda p: -p.z)]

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
VP, VN, VM, VJ, VW, VD, IDX = [], [], [], [], [], [], []
stats = {}
dg = bpy.context.evaluated_depsgraph_get()
BKD = None
for o in sorted(sc.collection.objects, key=lambda o: o.name != 'body'):   # 身體先處理（貼片要抄它的權重）
    if o.type != 'MESH' or o.get('grp') is None: continue
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(o.matrix_world)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    rigid = o.get('bone'); base = len(VP); sn = o.get('sn'); rdv = o.get('rd'); cwv = o.get('cw')
    bm.normal_update()
    # 身體：每個頂點的骨頭權重（取前 4 大、正規化）
    vw = None
    if o.name == 'body':
        names = [g.name for g in o.vertex_groups]; vw = []
        for v in me.vertices:
            ws = sorted(((g.weight, BI[names[g.group]]) for g in v.groups if g.weight > 0.01), reverse=True)[:4]
            tot = sum(w for w, _ in ws) or 1
            vw.append([(BI['pelvis'], 1.0)] if not ws else [(b, w / tot) for w, b in ws])
        BBV = BVHTree.FromBMesh(bm); BF = [[v.index for v in f.verts] for f in bm.faces]; BP = [v.co.copy() for v in bm.verts]; BW = vw
    elif o.get('wbody'):
        # 貼片頂點：找身體表面最近的點，用那個三角形三個頂點的權重依重心座標內插（跟著表面一起動）
        vw = []
        for v in bm.verts:
            loc, _, fi, _ = BBV.find_nearest(v.co)
            ia, ib, ic = BF[fi]; A0 = BP[ia]; v0 = BP[ib] - A0; v1 = BP[ic] - A0; v2 = loc - A0
            d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
            den = (d00 * d11 - d01 * d01) or 1e-9
            bb = (d11 * d20 - d01 * d21) / den; cc = (d00 * d21 - d01 * d20) / den; acc = {}
            for wt, idx in ((1 - bb - cc, ia), (bb, ib), (cc, ic)):
                for bone, w in BW[idx]: acc[bone] = acc.get(bone, 0.0) + w * wt
            ws = sorted(((w, bn) for bn, w in acc.items() if w > 0.01), reverse=True)[:4]; tot = sum(w for w, _ in ws) or 1
            vw.append([(bn, w / tot) for w, bn in ws])
    vmat = [255] * len(bm.verts) if rdv is not None else [MI[o['mat']]] * len(bm.verts)
    for v in bm.verts:
        p, n = v.co, v.normal
        if sn is not None: n = Vector(sn[v.index * 3:v.index * 3 + 3])
        VP.append((p.x, p.z, -p.y)); VN.append((n.x, n.z, -n.y)); VM.append(vmat[v.index])
        VD.append(list(rdv[v.index * 8:v.index * 8 + 8]) + [cwv[v.index]] if rdv is not None else [255] * 8 + [0])
        if vw is not None:
            ws = list(vw[v.index]) + [(0, 0.0)] * (4 - len(vw[v.index]))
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
P2, N2, M2, J2, W2, D2, I2 = [], [], [], [], [], [], []
key = {}
for tri in IDX:
    ms = [VM[i] for i in tri]; mt = max(set(ms), key=ms.count)
    out = []
    for i in tri:
        k = (i, mt)
        if k not in key:
            key[k] = len(P2); P2.append(VP[i]); N2.append(VN[i]); M2.append(mt); J2.append(VJ[i]); W2.append(VW[i]); D2.append(VD[i])
        out.append(key[k])
    I2.append(out)
nv = len(P2); nt = len(I2)
# 身體頂點（材質碼 255）都排在最前面：部位距離＋折痕權重只存這 nb 個
nb = sum(1 for m in M2 if m == 255); assert all(m == 255 for m in M2[:nb]), 'body verts must come first'
# 量化：位置 ×32 存 int16；法線 int8；權重 uint8
buf = bytearray()
hdr = {'v': 2, 'nv': nv, 'nt': nt, 'nb': nb, 'mats': [[m[0], m[1], m[2], m[3]] for m in MATS], 'regs': [[REG[i], REGMAT[i]] for i in range(8)], 'anch': ANCH,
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
for dv in D2[:nb]: buf += bytes(dv)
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
