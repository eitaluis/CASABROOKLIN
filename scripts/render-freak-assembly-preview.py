import bpy
import bmesh
from mathutils import Matrix, Vector
from pathlib import Path

LION = Path("assets/models/vinish-lion-freak.glb")
FALCON_PARTS = Path("assets/models/vinish-peregrine-head-and-dorsal-wings.glb")
OUTPUT = Path("/tmp/freak-assembly-preview.png")
LION_SCALE = 1.12
FALCON_SCALE = 1.55

if not LION.exists() or not FALCON_PARTS.exists():
    raise SystemExit("Local Lion or extracted Peregrine GLB is missing")

bpy.ops.wm.read_factory_settings(use_empty=True)

def import_glb(path):
    before = set(bpy.data.objects)
    actions_before = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported = list(set(bpy.data.objects) - before)
    imported_actions = list(set(bpy.data.actions) - actions_before)
    return imported, imported_actions

def apply_idle_pose(objects, actions, label):
    armature = next((obj for obj in objects if obj.type == "ARMATURE"), None)
    idle = next((action for action in actions if "idle" in action.name.lower()), None)
    if armature is None or idle is None:
        print(f"{label}: no Idle action/armature found; using rest pose",
              {"actions": [action.name for action in actions]})
        return None
    armature.animation_data_create()
    armature.animation_data.action = idle
    frame = int((idle.frame_range[0] + idle.frame_range[1]) * 0.5)
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    print(f"{label}: applied {idle.name} at frame {frame}, range={tuple(idle.frame_range)}")
    return idle.name

def make_root(name, objects, scale):
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    imported = set(objects)
    top_level = [obj for obj in objects if obj.parent not in imported]
    if not top_level:
        raise SystemExit(f"No imported root objects found for {name}")
    for obj in top_level:
        world = obj.matrix_world.copy()
        obj.parent = root
        obj.matrix_parent_inverse = Matrix.Identity(4)
        obj.matrix_basis = world
    root.scale = (scale, scale, scale)
    bpy.context.view_layer.update()
    return root

lion_objects, lion_actions = import_glb(LION)
lion_root = make_root("Freak_Lion_Root", lion_objects, LION_SCALE)
# Lion clips animate individual nodes and do not use an armature; leave the body at rest for this still preview.
lion_head = next((obj for obj in lion_objects if obj.name == "Head"), None)
if lion_head is None:
    raise SystemExit("Lion Head pivot was not found in preview import")
# Retain only the authored mane material groups, matching the runtime.
lion_head.data = lion_head.data.copy()
mane_slots = {
    index for index, material in enumerate(lion_head.data.materials)
    if material and "mane" in material.name.lower()
}
if mane_slots:
    bm = bmesh.new()
    bm.from_mesh(lion_head.data)
    remove_faces = [face for face in bm.faces if face.material_index not in mane_slots]
    if remove_faces:
        bmesh.ops.delete(bm, geom=remove_faces, context="FACES")
    bm.to_mesh(lion_head.data)
    bm.free()
else:
    lion_head.hide_render = True
    lion_head.hide_viewport = True

falcon_objects, falcon_actions = import_glb(FALCON_PARTS)
falcon_root = make_root("Freak_Falcon_Parts_Root", falcon_objects, FALCON_SCALE)
apply_idle_pose(falcon_objects, falcon_actions, "Peregrine")
armature = next((obj for obj in falcon_objects if obj.type == "ARMATURE"), None)
if armature is None or armature.pose is None:
    raise SystemExit("Extracted Falcon parts have no armature")
head_bone = armature.pose.bones.get("Head")
required_bones = ["Neck1", "Neck2", "Jaw", "Wing_Arm_L", "Wing_Arm_R"]
if head_bone is None or any(armature.pose.bones.get(name) is None for name in required_bones):
    raise SystemExit("Extracted Falcon armature is missing required head/wing bones")

# Match the runtime's compensating parent sockets. The imported GLB has the
# legacy wing-root correction already baked into its rest pose; this Blender
# vector is the axis-converted equivalent of the Three.js socket [0, .56, -.32].
bpy.context.view_layer.objects.active = armature
bpy.ops.object.mode_set(mode="EDIT")
edit_bones = armature.data.edit_bones
for side in ("L", "R"):
    root_bone = edit_bones.get(f"Wing_Arm_{side}")
    if root_bone is None:
        raise SystemExit(f"Missing Wing_Arm_{side} in preview rig")
    stack = [root_bone]
    while stack:
        bone = stack.pop()
        bone.head += Vector((0.0, 0.32, 0.56))
        bone.tail += Vector((0.0, 0.32, 0.56))
        stack.extend(list(bone.children))
bpy.ops.object.mode_set(mode="OBJECT")
bpy.context.view_layer.update()
head_bone.scale = (1.25, 1.25, 1.25)
target = lion_head.matrix_world.translation.copy()
# GLTF [0, .04, .12] maps to Blender [0, -.12, .04].
target += Vector((0.0, -0.12, 0.04))
source = (armature.matrix_world @ head_bone.matrix).translation.copy()
falcon_root.location += target - source
bpy.context.view_layer.update()

def world_bounds(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    if not mesh or not mesh.vertices:
        return None
    points = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
    evaluated.to_mesh_clear()
    minimum = tuple(round(min(point[axis] for point in points), 3) for axis in range(3))
    maximum = tuple(round(max(point[axis] for point in points), 3) for axis in range(3))
    size = tuple(round(maximum[axis] - minimum[axis], 3) for axis in range(3))
    return {"min": minimum, "max": maximum, "size": size}

for obj in lion_objects + falcon_objects:
    if obj.type == "MESH":
        material_faces = {}
        for polygon in obj.data.polygons:
            if polygon.material_index < len(obj.material_slots):
                mat_name = obj.material_slots[polygon.material_index].name
            else:
                mat_name = "none"
            material_faces[mat_name] = material_faces.get(mat_name, 0) + 1
        print("Freak mesh bounds:", obj.name, world_bounds(obj), "materials/faces:", material_faces)

for bone_name in ["Chest", "Neck1", "Neck2", "Head", "Jaw", "Wing_Arm_L", "Wing_Arm_R"]:
    bone = armature.pose.bones.get(bone_name)
    if bone is not None:
        print("Freak Falcon bone:", bone_name,
              tuple(round(v, 3) for v in (armature.matrix_world @ bone.matrix).translation))

# Keep the same authored materials but tint the falcon's feather palette toward
# the Egyptian rust/ochre description. This is only a review render.
for material in bpy.data.materials:
    name = material.name.lower()
    if name == "plumage":
        tint = (0.63, 0.23, 0.12, 1.0)
    elif name == "feather":
        tint = (0.74, 0.43, 0.19, 1.0)
    elif name == "beak":
        tint = (0.12, 0.075, 0.05, 1.0)
    elif "fur_mane" in name:
        tint = (0.32, 0.13, 0.08, 1.0) if "dark" in name else (0.50, 0.23, 0.13, 1.0)
    elif "fur_lion" in name:
        tint = (0.58, 0.23, 0.13, 1.0) if "light" not in name else (0.70, 0.35, 0.20, 1.0)
    else:
        tint = None
    if tint is None:
        continue
    material.diffuse_color = tint
    if material.use_nodes:
        principled = next((n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        color_input = principled.inputs.get("Base Color") if principled else None
        if color_input is not None and not color_input.is_linked:
            color_input.default_value = tint

# Floor and studio lighting.
scene = bpy.context.scene
floor_mat = bpy.data.materials.new("Preview floor")
floor_mat.diffuse_color = (0.16, 0.19, 0.20, 1)
bpy.ops.mesh.primitive_plane_add(size=20, location=(0, -0.04, 0))
floor = bpy.context.object
floor.name = "Preview floor"
floor.data.materials.append(floor_mat)

world = bpy.data.worlds.new("Freak preview world")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.075, 0.09, 0.10, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6

def area_light(name, location, energy, size):
    data = bpy.data.lights.new(name, type="AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = location
    direction = Vector((0, 0.8, 0)) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

area_light("Key softbox", (3.5, 5.0, 4.5), 1150, 4.0)
area_light("Rim softbox", (-3.5, 3.4, -2.8), 850, 3.2)
area_light("Front fill", (-1.5, 2.8, 4.0), 450, 3.0)

camera_data = bpy.data.cameras.new("Freak preview camera")
camera = bpy.data.objects.new("Freak preview camera", camera_data)
scene.collection.objects.link(camera)
camera.location = (3.8, 2.25, 4.2)
target_point = Vector((0, 0.78, 0))
direction = target_point - camera.location
camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
camera_data.type = "ORTHO"
camera_data.ortho_scale = 4.7
scene.camera = camera

scene.render.engine = "CYCLES"
scene.cycles.samples = 8
scene.cycles.use_denoising = True
scene.render.resolution_x = 720
scene.render.resolution_y = 540
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = str(OUTPUT)
scene.render.film_transparent = False
scene.view_settings.view_transform = "AgX"

# Front three-quarter view: head, beak and neck transition.
bpy.ops.render.render(write_still=True)
print("Freak front preview written to", OUTPUT)

# Side/top three-quarter view: dorsal feather roots should sit behind the Lion mane.
camera.location = (4.5, 3.25, 0.15)
target_point = Vector((0, 0.92, 0))
direction = target_point - camera.location
camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
scene.render.filepath = "/tmp/freak-assembly-preview-side.png"
bpy.ops.render.render(write_still=True)
print("Freak side/top preview written to", scene.render.filepath)

# Head close-up without the wing mesh: inspect beak profile and the neck-to-mane join.
wing_meshes = [obj for obj in falcon_objects if obj.type == "MESH" and "Wings" in obj.name]
for wing_mesh in wing_meshes:
    wing_mesh.hide_render = True
head_world = (armature.matrix_world @ head_bone.matrix).translation.copy()
camera.location = head_world + Vector((1.15, 0.58, 2.35))
direction = head_world - camera.location
camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
camera_data.ortho_scale = 1.85
scene.render.filepath = "/tmp/freak-assembly-preview-head.png"
bpy.ops.render.render(write_still=True)
print("Freak head close-up written to", scene.render.filepath)

# Record diagnostic counts in the log.
meshes = [obj for obj in falcon_objects if obj.type == "MESH"]
skinned = [obj for obj in meshes if any(mod.type == "ARMATURE" for mod in obj.modifiers)]
print("Freak preview assembly:",
      {"lionObjects": len(lion_objects), "lionActions": [a.name for a in lion_actions],
       "falconObjects": len(falcon_objects), "falconActions": [a.name for a in falcon_actions],
       "falconMeshes": len(meshes), "skinnedMeshes": len(skinned),
       "headBone": head_bone.name, "requiredBones": required_bones,
       "alignedHead": tuple(round(v, 4) for v in (armature.matrix_world @ head_bone.matrix).translation)})
