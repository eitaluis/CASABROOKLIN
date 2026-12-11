"""Convert the two approved Microsoft Rocketbox source avatars, Blender 4.x only.
blender -b -t 2 --python scripts/bake-rocketbox-npc.py -- SOURCE_DIR OUT_DIR
Each SOURCE_DIR/<avatar> contains Export/*.fbx and Textures/*_color.tga.
"""
import argparse, math, sys
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

parser=argparse.ArgumentParser()
parser.add_argument("source",type=Path)
parser.add_argument("out",type=Path)
args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
args.out.mkdir(parents=True,exist_ok=True)
models=[
    ("Female_Child_02","cf011","mina",1.22),
    ("Male_Child_01","cm001","child-02",1.25),
]
for name,tex_id,key,height in models:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    folder=args.source/name
    result=bpy.ops.import_scene.fbx(filepath=str(folder/"Export"/(name+".fbx")),
                                    use_anim=False, use_image_search=False)
    if "FINISHED" not in result:
        raise RuntimeError(f"FBX import failed: {name} {result}")
    mesh,=tuple(o for o in bpy.context.scene.objects if o.type=="MESH")
    arm,=tuple(o for o in bpy.context.scene.objects if o.type=="ARMATURE")
    if not any(m.type=="ARMATURE" for m in mesh.modifiers):
        raise RuntimeError(f"Skin was not imported: {name}")
    bpy.context.view_layer.update()
    pts=[mesh.matrix_world@Vector(x) for x in mesh.bound_box]
    low=min(v.z for v in pts); high=max(v.z for v in pts)
    center=Vector(((min(v.x for v in pts)+max(v.x for v in pts))*.5,
                   (min(v.y for v in pts)+max(v.y for v in pts))*.5,low))
    scale=height/(high-low)
    toes=[b for b in arm.data.bones if b.name.casefold().endswith(" toe0")]
    forward=Vector((0,-1,0))
    if toes:
        direction=sum((arm.matrix_world@b.head_local-arm.matrix_world@b.parent.head_local
                       for b in toes if b.parent),Vector())
        direction.z=0
        if direction.length>.0001:
            forward=direction.normalized()
    angle=math.atan2(-1,0)-math.atan2(forward.y,forward.x)
    adjust=Matrix.Rotation(angle,4,"Z")@Matrix.Scale(scale,4)@Matrix.Translation(-center)
    for o in bpy.context.scene.objects:
        if o.parent is None:
            o.matrix_world=adjust@o.matrix_world
    bpy.context.view_layer.update()
    for part in ("body","head"):
        material=next(m for m in mesh.data.materials if m.name.casefold().startswith(tex_id+"_"+part))
        material.use_nodes=True
        material.blend_method="OPAQUE"
        tree=material.node_tree
        tree.nodes.clear()
        out=tree.nodes.new("ShaderNodeOutputMaterial")
        shader=tree.nodes.new("ShaderNodeBsdfPrincipled")
        shader.inputs["Roughness"].default_value=.78
        shader.inputs["Metallic"].default_value=0
        tree.links.new(shader.outputs["BSDF"],out.inputs["Surface"])
        albedo=bpy.data.images.load(str(folder/"Textures"/f"{tex_id}_{part}_color.tga"),check_existing=False)
        albedo.scale(512,512)
        albedo.file_format="JPEG"
        albedo.filepath_raw=str(args.out.resolve()/f".{key}-{part}.jpg")
        albedo.save(quality=88)
        im=bpy.data.images.load(albedo.filepath_raw,check_existing=False)
        nt=tree.nodes.new("ShaderNodeTexImage"); nt.image=im
        tree.links.new(nt.outputs["Color"],shader.inputs["Base Color"])
    target=args.out/f"{key}.glb"
    result=bpy.ops.export_scene.gltf(filepath=str(target.resolve()), export_format="GLB",
                                    export_animations=False, export_apply=False, export_yup=True,
                                    export_morph=False, export_lights=False, export_cameras=False)
    if "FINISHED" not in result or not target.is_file(): raise RuntimeError(f"GLB export failed: {name}")
    mesh.data.calc_loop_triangles()
    print(f"{key}: {len(mesh.data.loop_triangles)} tris | {len(arm.data.bones)} bones | {target.stat().st_size} bytes",flush=True)
