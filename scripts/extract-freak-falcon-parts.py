import bpy
import bmesh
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

# Rotate both ready-made wing assemblies inward/rearward so their long feather
# groups lie over the lion's spine, rather than extending laterally like normal
# falcon flight wings. Left (+X) turns toward -Z by +90 degrees around local Y;
# right (-X) turns toward -Z by -90 degrees. The head/neck remains independently
# skinned and animated; dorsal feathers are baked in the intended resting pose.
for bone_name, angle in (("Wing_Arm_L", 1.5707963267948966),
                         ("Wing_Arm_R", -1.5707963267948966)):
    pose_bone = armature.pose.bones.get(bone_name)
    if pose_bone is None:
        raise SystemExit(f"Missing dorsal wing root bone: {bone_name}")
    pose_bone.rotation_mode = "XYZ"
    pose_bone.rotation_euler[1] = angle

bpy.context.view_layer.update()
wing_armature_modifiers = [
    modifier for modifier in wings_obj.modifiers
    if modifier.type == "ARMATURE" and modifier.object == armature
]
if len(wing_armature_modifiers) != 1:
    raise SystemExit(f"Expected one Armature modifier on dorsal wing part; got {len(wing_armature_modifiers)}")

# Bake only the wing deformation into a static mesh, so the root orientation is
# stable on the lion's back. Preserve original feather/beak/eye materials and
# keep the Falcon armature on the head mesh for neck/head/jaw animation.
for obj in list(bpy.context.scene.objects):
    obj.select_set(False)
wings_obj.select_set(True)
bpy.context.view_layer.objects.active = wings_obj
bpy.ops.object.modifier_apply(modifier=wing_armature_modifiers[0].name)
for group in list(wings_obj.vertex_groups):
    wings_obj.vertex_groups.remove(group)

# The Falcon's chest sits closer to its head than the Lion's shoulders do.
# Move the baked feather brushes back onto the lion's upper back and raise them
# above the spine. Stretch only along the body axis to give the brush feathers
# a long dorsal run while preserving their individual source feather silhouettes.
wings_obj.location.y += 0.16
wings_obj.location.z -= 0.34
wings_obj.scale.z = 1.45
bpy.context.view_layer.update()

wings_obj.name = "FreakDorsalWings_Static"
wings_obj.data.name = "FreakDorsalWings_Static_Mesh"

# Keep the Falcon rig only for the falcon head/neck/jaw animation; remove the
# original whole-bird mesh from export.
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
        "Wing_Arm_L_rotation_y_radians": 1.5707963267948966,
        "Wing_Arm_R_rotation_y_radians": -1.5707963267948966,
        "bakedMeshOffset_y": 0.16,
        "bakedMeshOffset_z": -0.34,
        "bakedMeshScale_z": 1.45,
        "geometryBakedStatic": True,
        "headNeckJawRemainSkinned": True
    },
    "sourceMaterials": source_materials,
    "outputBytes": OUTPUT.stat().st_size
}
REPORT.write_text(json.dumps(report, indent=2), encoding="utf-8")
print(json.dumps(report, indent=2))
