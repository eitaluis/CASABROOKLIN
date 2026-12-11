"""Optional second-stage Ara 0.18.1 optimizer: two approved teen presets.
Run Blender 4.x after baking the Schoolboy and Cool Kid GLBs offline.
blender -b -t 2 --python scripts/optimize-ara-house-npcs.py -- SCHOOLBOY.glb COOL_KID.glb OUTPUT
"""
import argparse, bpy, bmesh, math, re, sys, json, struct
import numpy as np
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
    name=re.sub(r"\.\d{3}$","",name.lower())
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

def raw_materials(path):
    data=path.read_bytes()
    length=struct.unpack_from("<I",data,12)[0]
    meta=json.loads(data[20:20+length])
    binary=memoryview(data)[28+length:]
    lookup={}
    for m in meta["materials"]:
        key=m["name"].lower()
        pbr=m.get("pbrMetallicRoughness",{})
        slot=pbr.get("baseColorTexture",{}).get("index")
        factor=pbr.get("baseColorFactor",(1,1,1,1))
        if slot is None:
            lookup[key]=(None,None,factor)
            continue
        im=meta["images"][meta["textures"][slot]["source"]]
        view=meta["bufferViews"][im["bufferView"]]
        off=view.get("byteOffset",0)
        lookup[key]=(binary[off:off+view["byteLength"]],im["mimeType"],factor)
    return lookup

def map_image(category,actor):
    payload,mime,factor=raw_src.get(category,(None,None,(1,1,1,1)))
    if payload is None:return None
    raw=args.output/f".{actor}-{category}-original.{('png' if mime=='image/png' else 'jpg')}"
    raw.write_bytes(payload)
    clone=bpy.data.images.load(str(raw),check_existing=False)
    size=512 if category in ("skin","hair") else 128
    clone.scale(size,size)
    if any(abs(x-1)>.001 for x in factor[:3]):
        pix=np.empty(size*size*4,dtype=np.float32)
        clone.pixels.foreach_get(pix)
        pix.reshape(-1,4)[:,:3]*=np.array(factor[:3],dtype=np.float32)
        clone.pixels.foreach_set(pix)
        clone.update()
    use_alpha=category in ("hair","eyebrows")
    ext="png" if use_alpha else "jpg"
    clone.file_format="PNG" if use_alpha else "JPEG"
    out=args.output/f".{actor}-{category}.{ext}"
    clone.filepath_raw=str(out)
    clone.save()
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
    image=map_image(category,actor)
    if image:
        tex=nt.nodes.new("ShaderNodeTexImage")
        tex.image=image
        nt.links.new(tex.outputs["Color"],shader.inputs["Base Color"])
        if category in ("hair","eyebrows"):
            nt.links.new(tex.outputs["Alpha"],shader.inputs["Alpha"])
            if hasattr(m,"blend_method"):
                m.blend_method="CLIP"
                if hasattr(m,"alpha_threshold"):m.alpha_threshold=.40
            elif hasattr(m,"surface_render_method"):m.surface_render_method="DITHERED"
    elif source:
        shader.inputs["Base Color"].default_value=source.diffuse_color
    return m

for src,actor,height in files:
    raw_src=raw_materials(src)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src.resolve()))
    for static in list(bpy.context.scene.objects):
        if static.type=="MESH" and not any(mod.type=="ARMATURE" for mod in static.modifiers):
            bpy.data.objects.remove(static,do_unlink=True)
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
        material_indices=[p.material_index for p in obj.data.polygons]
        obj.data.materials.clear()
        for label in slot_names:obj.data.materials.append(shared[label])
        for polygon,index in zip(obj.data.polygons,material_indices):
            polygon.material_index=index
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
            bpy.ops.object.modifier_move_to_index(modifier=dec.name,index=0)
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
