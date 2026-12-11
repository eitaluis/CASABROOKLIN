"""Optional second-stage Ara 0.18.1 optimizer: two approved teen presets.
Run Blender 4.x after baking the Schoolboy and Cool Kid GLBs offline.
blender -b -t 2 --python scripts/optimize-ara-house-npcs.py -- SCHOOLBOY.glb COOL_KID.glb OUTPUT
"""
import argparse, bpy, bmesh, math, sys
from pathlib import Path
from mathutils import Vector, Matrix

parser=argparse.ArgumentParser()
parser.add_argument("schoolboy",type=Path)
parser.add_argument("cool_kid",type=Path)
parser.add_argument("output",type=Path)
args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
args.output=args.output.resolve()
args.output.mkdir(parents=True,exist_ok=True)
files=[(args.schoolboy,"samir",1.55),(args.cool_kid,"nour",1.51)]
palette={"samir":{"shirt":"#ADC3C2","pants":"#253846","shoes":"#353B3F"},
         "nour":{"shirt":"#59678B","pants":"#353A37","shoes":"#403934"}}
budget=7800

def classify(name):
    name=name.lower()
    if name in ("skin","hair","eyes","eyebrows"):return name
    if any(w in name for w in ("skin details","eyelashes","tongue","teeth","headphone",
         "backpack","straps","laces","stitching","buckles","drawstring")):return None
    if any(w in name for w in ("shoe","sneaker")):return "shoes"
    if any(w in name for w in ("shorts","pants","waistband")):return "pants"
    if any(w in name for w in ("shirt","tee","uniform","sleeve","collar","button","pocket")):return "shirt"
    raise RuntimeError("Unclassified source material: "+name)

def color(hexcode):
    s=hexcode[1:]
    rgb=[int(s[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb)+(1,)

def map_image(mat,category,actor):
    if not mat or not mat.use_nodes:return None
    orig=next((n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED"),None)
    link=next(iter(orig.inputs["Base Color"].links),None) if orig else None
    source=link.from_node.image if link and link.from_node.type=="TEX_IMAGE" else None
    if source is None:return None
    clone=source.copy()
    size=512 if category in ("skin","hair") else 128
    clone.scale(size,size)
    use_alpha=category in ("hair","eyebrows")
    ext="png" if use_alpha else "jpg"
    clone.file_format="PNG" if use_alpha else "JPEG"
    out=args.output/f".{actor}-{category}.{ext}"
    clone.filepath_raw=str(out)
    if use_alpha:clone.save()
    else:clone.save(quality=88)
    return bpy.data.images.load(str(out),check_existing=False)

def material_for(category,source,actor):
    m=bpy.data.materials.new(actor+"_"+category)
    m.use_nodes=True
    nt=m.node_tree
    shader=next(n for n in nt.nodes if n.type=="BSDF_PRINCIPLED")
    shader.inputs["Roughness"].default_value=.72 if category!="eyes" else .43
    shader.inputs["Metallic"].default_value=0
    m.use_backface_culling=category not in ("hair","eyebrows")
    if category in palette[actor]:
        shader.inputs["Base Color"].default_value=color(palette[actor][category])
        return m
    image=map_image(source,category,actor)
    if image:
        tex=nt.nodes.new("ShaderNodeTexImage")
        tex.image=image
        nt.links.new(tex.outputs["Color"],shader.inputs["Base Color"])
        if category in ("hair","eyebrows"):
            nt.links.new(tex.outputs["Alpha"],shader.inputs["Alpha"])
            m.blend_method="CLIP"
            m.alpha_threshold=.40
    elif source:
        shader.inputs["Base Color"].default_value=source.diffuse_color
    return m

for src,actor,height in files:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src.resolve()))
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    arm,=tuple(o for o in bpy.context.scene.objects if o.type=="ARMATURE")
    if not meshes or not all(any(mod.type=="ARMATURE" for mod in o.modifiers) for o in meshes):
        raise RuntimeError("Rig/skinned mesh missing: "+actor)
    shared={}
    for obj in meshes:
        if obj.data.shape_keys:obj.shape_key_clear()
        labels=[classify(m.name) if m else None for m in obj.data.materials]
        for label,material in zip(labels,obj.data.materials):
            if label and label not in shared:shared[label]=material_for(label,material,actor)
        slot_names=list(shared)
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if labels[f.material_index] is None],context="FACES")
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context="VERTS")
        for f in bm.faces:f.material_index=slot_names.index(labels[f.material_index])
        bm.to_mesh(obj.data);bm.free()
        obj.data.materials.clear()
        for label in slot_names:obj.data.materials.append(shared[label])
        obj.data.update()
    meshes=[o for o in meshes if len(o.data.polygons)]
    for o in meshes:o.data.calc_loop_triangles()
    triangles=sum(len(o.data.loop_triangles) for o in meshes)
    ratio=min(1,budget/max(1,triangles))
    if ratio<1:
        for o in meshes:
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True);bpy.context.view_layer.objects.active=o
            dec=o.modifiers.new("NPC low detail",type="DECIMATE")
            dec.ratio=ratio;dec.use_collapse_triangulate=True
            bpy.ops.object.modifier_apply(modifier=dec.name)
    bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(x) for o in meshes for x in o.bound_box]
    low=min(v.z for v in pts);high=max(v.z for v in pts)
    center=Vector(((min(v.x for v in pts)+max(v.x for v in pts))*.5,
                   (min(v.y for v in pts)+max(v.y for v in pts))*.5,low))
    direction=sum((arm.matrix_world@b.head_local-arm.matrix_world@b.parent.head_local
                   for b in arm.data.bones if b.name in ("LeftToeBase","RightToeBase") and b.parent),Vector())
    direction.z=0
    angle=math.atan2(-1,0)-math.atan2(direction.y,direction.x) if direction.length>.0001 else 0
    adjust=Matrix.Rotation(angle,4,"Z")@Matrix.Scale(height/(high-low),4)@Matrix.Translation(-center)
    for o in bpy.context.scene.objects:
        if o.parent is None:o.matrix_world=adjust@o.matrix_world
    bpy.context.view_layer.update()
    out=args.output/(actor+".glb")
    bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",export_apply=False,
                              export_yup=True,export_animations=False,export_morph=False)
    for o in meshes:o.data.calc_loop_triangles()
    print(actor,sum(len(o.data.loop_triangles) for o in meshes),out.stat().st_size,len(shared),flush=True)
