import bpy
import bmesh
from mathutils import Vector
import json
import pathlib
import sys

SOURCE = pathlib.Path("assets/models/vinish-peregrine-falcon.glb")
OUTPUT = pathlib.Path("assets/models/vinish-peregrine-head-and-dorsal-wings.glb")
REPORT = pathlib.Path("assets/models/freak-component-extraction.json")

HEAD_GROUPS = {"Neck1", "Neck2", "Head", "Jaw"}
WING_GROUPS = {
    "Wing_Arm_L", "Wing_Fore_L", "Wing_Hand_L",
    "Wing_Arm_R", "Wing_Fore_R", "Wing_Hand_R",
    *{f"{prefix}{i}_{side}" for side in ("L", "R")
      for prefix, count in (("Prim", 5), ("Sec", 5), ("Ter", 2))
      for i in range(1, count + 1)}
}
MIN_WEIGHT = 0.18

if not SOURCE.exists():
    raise SystemExit(f"Missing source GLB: {SOURCE}")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SOURCE))

mesh_objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
skinned_meshes = [
    obj for obj in mesh_objects
    if any(mod.type == "ARMATURE" and mod.object for mod in obj.modifiers)
]
print("Imported mesh objects:", [
    {
        "name": obj.name,
        "vertices": len(obj.data.vertices),
        "polygons": len(obj.data.polygons),
        "vertexGroups": len(obj.vertex_groups),
        "armatureModifiers": [mod.object.name for mod in obj.modifiers if mod.type == "ARMATURE" and mod.object]
    }
    for obj in mesh_objects
])
if len(skinned_meshes) != 1:
    raise SystemExit(f"Expected one skinned source mesh; found {len(skinned_meshes)}")

source_mesh = skinned_meshes[0]
armature_modifiers = [m for m in source_mesh.modifiers if m.type == "ARMATURE" and m.object]
armature = armature_modifiers[0].object

group_index_to_name = {g.index: g.name for g in source_mesh.vertex_groups}
head_indices = {idx for idx, name in group_index_to_name.items() if name in HEAD_GROUPS}
wing_indices = {idx for idx, name in group_index_to_name.items() if name in WING_GROUPS}
if not head_indices or len(wing_indices) < 10:
    raise SystemExit(f"Required skin groups missing. Head={head_indices}; wing groups={len(wing_indices)}")

def face_score(poly, group_indices):
    total = 0.0
    for vertex_index in poly.vertices:
        vertex = source_mesh.data.vertices[vertex_index]
        total += sum(g.weight for g in vertex.groups if g.group in group_indices)
    return total / max(1, len(poly.vertices))

total_source_faces = len(source_mesh.data.polygons)
source_materials = sorted({m.name for m in source_mesh.data.materials if m})
head_faces = []
wing_faces = []
overlap_faces = 0
for poly in source_mesh.data.polygons:
    h = face_score(poly, head_indices)
    w = face_score(poly, wing_indices)
    if h >= MIN_WEIGHT and h > w:
        head_faces.append(poly.index)
    elif w >= MIN_WEIGHT:
        wing_faces.append(poly.index)
    if h >= MIN_WEIGHT and w >= MIN_WEIGHT:
        overlap_faces += 1

if len(head_faces) < 100 or len(wing_faces) < 500:
    raise SystemExit(
        f"Extraction too small: head={len(head_faces)} faces, "
        f"wings={len(wing_faces)} faces from {len(source_mesh.data.polygons)} total"
    )

def make_part(name, keep_faces):
    obj = source_mesh.copy()
    obj.data = source_mesh.data.copy()
    obj.name = name
    obj.data.name = name + "_Mesh"
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    keep = set(keep_faces)
    delete_faces = [face for face in bm.faces if face.index not in keep]
    bmesh.ops.delete(bm, geom=delete_faces, context="FACES")
    loose_verts = [vert for vert in bm.verts if not vert.link_faces]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    return obj

head_obj = make_part("FreakFalconHead", head_faces)
wings_obj = make_part("FreakDorsalWings", wing_faces)

# Preserve the original Peregrine armature and skin weights for both partitions.
# The source author confirms that native Idle/Walk/Call fold each flight feather
# flat against the back. The runtime plays these clips; do not bake a guessed
# static transform or replace the author-authored wing rig.
head_armature_modifiers = [
    modifier for modifier in head_obj.modifiers
    if modifier.type == "ARMATURE" and modifier.object == armature
]
wing_armature_modifiers = [
    modifier for modifier in wings_obj.modifiers
    if modifier.type == "ARMATURE" and modifier.object == armature
]
if len(head_armature_modifiers) != 1 or len(wing_armature_modifiers) != 1:
    raise SystemExit(
        "Both falcon partitions must retain exactly one Armature modifier; "
        f"head={len(head_armature_modifiers)}, wings={len(wing_armature_modifiers)}"
    )

# The Peregrine wing origins sit beside the bird's head/chest. On a lion, that
# would place the folded feathers inside the mane. Shift both complete wing
# bone subtrees toward the lion's mid-back, preserving all native action curves.
for obj in list(bpy.context.scene.objects):
    obj.select_set(False)
armature.select_set(True)
bpy.context.view_layer.objects.active = armature
bpy.ops.object.mode_set(mode="EDIT")
edit_bones = armature.data.edit_bones

def shift_bone_subtree(root_name, offset):
    root_bone = edit_bones.get(root_name)
    if root_bone is None:
        raise SystemExit(f"Missing Falcon bone for assembly offset: {root_name}")
    stack = [root_bone]
    while stack:
        bone = stack.pop()
        bone.head += Vector(offset)
        bone.tail += Vector(offset)
        stack.extend(list(bone.children))

shift_bone_subtree("Wing_Arm_L", (0.0, 0.10, -0.48))
shift_bone_subtree("Wing_Arm_R", (0.0, 0.10, -0.48))
bpy.ops.object.mode_set(mode="OBJECT")
bpy.context.view_layer.update()

# Keep the original source armature for the two skinned partitions; remove the
# whole-bird source mesh so only falcon head/neck/jaw and feather geometry export.
bpy.data.objects.remove(source_mesh, do_unlink=True)
for obj in list(bpy.context.scene.objects):
    obj.select_set(False)

head_obj.select_set(True)
wings_obj.select_set(True)
armature.select_set(True)
bpy.context.view_layer.objects.active = armature
OUTPUT.parent.mkdir(parents=True, exist_ok=True)

bpy.ops.export_scene.gltf(
    filepath=str(OUTPUT),
    export_format="GLB",
    use_selection=True,
    export_animations=True,
    export_skins=True,
    export_morph=True,
    export_materials="EXPORT",
    export_image_format="AUTO"
)

report = {
    "source": str(SOURCE),
    "output": str(OUTPUT),
    "totalSourceFaces": total_source_faces,
    "headFaces": len(head_faces),
    "dorsalWingFaces": len(wing_faces),
    "overlapFaces": overlap_faces,
    "threshold": MIN_WEIGHT,
    "headWeightGroups": sorted(group_index_to_name[i] for i in head_indices),
    "wingWeightGroups": sorted(group_index_to_name[i] for i in wing_indices),
    "dorsalWingPose": {
        "sourceRigPosePreserved": True,
        "nativeFoldClips": ["Idle", "Walk", "Call"],
        "nativeFlightClipsDeferred": ["Fly", "Glide"],
        "geometryBakedStatic": False,
        "headNeckJawRemainSkinned": True,
        "dorsalWingsRemainSkinned": True,
        "customBoneRotations": [],
        "wingRootOffsetsInArmatureSpace": {
            "Wing_Arm_L": [0.0, 0.10, -0.48],
            "Wing_Arm_R": [0.0, 0.10, -0.48]
        }
    },
    "sourceMaterials": source_materials,
    "outputBytes": OUTPUT.stat().st_size
}
REPORT.write_text(json.dumps(report, indent=2), encoding="utf-8")
print(json.dumps(report, indent=2))
