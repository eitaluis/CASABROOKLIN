import bpy,math,os
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('assets/models/training-shabti-terracotta.glb'))
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH')
arm.animation_data_clear()
for b in arm.pose.bones:b.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update()
def aim(n,vec):
 b=arm.pose.bones[n]
 now=(b.tail-b.head).normalized();new=Vector(vec).normalized()
 q=now.rotation_difference(new)
 old=b.matrix.copy(); m=q.to_matrix().to_4x4()@old;m.translation=old.translation
 b.matrix=m;bpy.context.view_layer.update()
for n,v in {
 'spine_01':(0,-.04,1),'spine_02':(0,-.025,1),'spine_03':(0,-.05,1),'neck_01':(0,-.095,1),'Head':(0,-.09,1),
}.items():aim(n,v)
for s,sgn in [('l',1),('r',-1)]:
 aim('thigh_'+s,(-.067*sgn,0,-1));aim('calf_'+s,(-.086*sgn,0,-1))
 aim('foot_'+s,(.02*sgn,-.84,-.48));aim('ball_'+s,(.025*sgn,-1,0))
 aim('upperarm_'+s,(.075*sgn,-.03,-1));aim('lowerarm_'+s,(-.060*sgn,-.045,-1));aim('hand_'+s,(-.025*sgn,-.10,-1))
for n in ('hand_l','hand_r','foot_l','foot_r'):
 b=arm.pose.bones[n];print('CLOSED POSE',n,tuple(round(x,4) for x in b.head),tuple(round(x,4) for x in b.tail))
bpy.context.view_layer.update()
dep=bpy.context.evaluated_depsgraph_get()
data=bpy.data.meshes.new_from_object(mesh.evaluated_get(dep),preserve_all_data_layers=True,depsgraph=dep)
baked=bpy.data.objects.new('Shabti terracota · miniatura rígida',data)
bpy.context.collection.objects.link(baked);baked.matrix_world=mesh.matrix_world.copy()
world=[baked.matrix_world@v.co for v in baked.data.vertices]
centerX=(min(v.x for v in world)+max(v.x for v in world))/2
bottom=min(v.z for v in world);height=max(v.z for v in world)-bottom
feet=[v for v in world if v.z<bottom+height*.08]
centerY=(min(v.y for v in feet)+max(v.y for v in feet))/2
for v,x in zip(baked.data.vertices,world):v.co=(x-Vector((centerX,centerY,bottom)))*(.175/height)
baked.matrix_world=Matrix.Identity(4);baked.data.update()
bpy.context.view_layer.objects.active=baked;bpy.ops.object.select_all(action='DESELECT');baked.select_set(True)
d=baked.modifiers.new('Miniature decimation · preserve exact silhouette','DECIMATE');d.ratio=.21
bpy.ops.object.modifier_apply(modifier=d.name)
for im in bpy.data.images:
 if im.size[0]>512:
  im.scale(512,512);im.pack()
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/models/ritual-shabti-terracotta-mini.glb'),use_selection=True,export_animations=False,export_skins=False,export_image_format='JPEG',export_jpeg_quality=84,export_yup=True)
print('SILHOUETTE',tuple(round(x,4) for x in baked.dimensions),'triangles',sum(len(p.vertices)-2 for p in baked.data.polygons))
