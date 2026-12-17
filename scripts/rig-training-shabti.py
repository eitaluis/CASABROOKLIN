import bpy,bmesh,math,os,sys
from mathutils import Vector
cwd=os.getcwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(cwd,'ancient egyptian character 3d model.glb'))
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=mesh;mesh.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# Keep intentionally original geometry/material/color, with pose-friendly geometry and smaller maps.
# Original Tripo glTF duplicates by UV/normal loop. Weld the physical topology
# while keeping UV coordinates on independently retained polygon corners.
bm=bmesh.new();bm.from_mesh(mesh.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00011)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh.data);bm.free();mesh.data.update()
mod=mesh.modifiers.new('Game topology simplification','DECIMATE');mod.ratio=.18;bpy.ops.object.modifier_apply(modifier=mod.name)
for im in list(bpy.data.images):
 if im.size[0]>1024: im.scale(1024,1024);im.update();im.pack()
# View projections are GLTF x, height y, front +z, transformed to Blender x, -z, y.
def point(x,h,d=0):return (x,-d,h)
def vec(v):return Vector(point(*v))
data=bpy.data.armatures.new('Shabti skeleton');rig=bpy.data.objects.new('Shabti terracotta',data);bpy.context.collection.objects.link(rig)
mesh.select_set(False);rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
defs={
 'root':((0,0,0),(0,.12,0),None),
 'pelvis':((0,.465,-.008),(0,.591,-.006),'root'),
 'spine_01':((0,.591,-.006),(0,.661,-.004),'pelvis'),
 'spine_02':((0,.661,-.004),(0,.724,-.006),'spine_01'),
 'spine_03':((0,.724,-.006),(0,.804,-.012),'spine_02'),
 'neck_01':((0,.804,-.012),(0,.871,-.012),'spine_03'),
 'Head':((0,.871,-.012),(0,.994,-.012),'neck_01'),
}
for side,s in [('l',1),('r',-1)]:
 suffix='_'+side
 for name,h,t,p in [
 ('clavicle',(.025,.785,-.012),(.102,.76,-.011),'spine_03'),
 ('upperarm',(.102,.76,-.011),(.161,.642,-.014),'clavicle'),
 ('lowerarm',(.161,.642,-.014),(.218,.515,-.011),'upperarm'),
 ('hand',(.218,.515,-.011),(.242,.437,-.001),'lowerarm'),
 ('thigh',(.065,.466,-.013),(.083,.27,-.006),'pelvis'),
 ('calf',(.083,.27,-.006),(.107,.073,-.028),'thigh'),
 ('foot',(.107,.073,-.028),(.124,.027,.037),'calf'),
 ('ball',(.124,.027,.037),(.135,.022,.065),'foot')]:
  defs[name+suffix]=((h[0]*s,*h[1:]),(t[0]*s,*t[1:]),p if p in ('spine_03','pelvis') else p+suffix)
for n,(h,t,p) in defs.items():
 j=data.edit_bones.new(n);j.head=vec(h);j.tail=vec(t);j.use_deform=n!='root';j.align_roll(Vector((0,-1,0)))
 if p:j.parent=data.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
# Alternative interior heat weighting; compare distortion before use.
mesh.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('HEAT_COVERAGE',sum(bool(v.groups) for v in mesh.data.vertices),len(mesh.data.vertices))
mesh.name='Shabti original Tripo mesh'
for ob in bpy.context.selected_objects:ob.select_set(False)
mesh.select_set(True);rig.select_set(True)
bpy.context.view_layer.objects.active=rig
out=os.path.join(cwd,'Shabti-terracotta-Skin.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_animations=False,export_materials='EXPORT',export_tangents=False,export_image_format='AUTO')
print('SHABTI_OUTPUT',out,len(mesh.data.vertices),len(mesh.data.polygons),len(data.bones))
