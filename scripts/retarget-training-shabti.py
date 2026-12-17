import bpy,os,glob,math
from mathutils import Vector,Matrix
w=os.getcwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=os.path.join(w,'Shabti-terracotta-Skin.glb'))
target=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH')
print('TARGET',target.matrix_world,list(target.data.bones.keys()))
files={os.path.splitext(os.path.basename(p))[0]:p for p in glob.glob(os.path.join(w,'shabti-rig-donors','*.glb')) if os.path.getsize(p)>1000}
files['sword_heavy_combo']=files.get('sword_heavy_combo') or os.path.join(w,'brooklyn-shabti-kinemiq-dec17/sword-heavy-source.glb')
target.animation_data_create()
scene=bpy.context.scene
for label,path in files.items():
 before=set(bpy.context.scene.objects)
 bpy.ops.import_scene.gltf(filepath=path)
 made=set(bpy.context.scene.objects)-before
 donor=next(o for o in made if o.type=='ARMATURE')
 old=donor.animation_data.action
 start,end=(round(v) for v in old.frame_range)
 action=bpy.data.actions.new(label)
 for t in target.animation_data.nla_tracks:t.mute=True
 target.animation_data.action=action
 prev={}
 target_root=target.pose.bones['root']; target_root.matrix_basis=Matrix.Identity(4)
 for fr in range(start,end+1):
  scene.frame_set(fr);bpy.context.view_layer.update()
  for j in target.pose.bones:
   j.matrix_basis=Matrix.Identity(4)
  for j in target.pose.bones:
   if j.name=='root' or j.name not in donor.pose.bones: continue
   src=donor.pose.bones[j.name]
   # Both rigs are +Z up and -Y forward in Blender, but donor T-pose and Shabti A-pose
   # need a bind-axis correction that preserves oriented shoulder, knee, and wrist motion.
   tr=j.bone.matrix_local.to_quaternion()
   sr=src.bone.matrix_local.to_quaternion()
   src_delta=src.matrix.to_quaternion()@sr.inverted()
   y=Vector((0,1,0))
   axis=(tr@y).rotation_difference(sr@y)
   rot=(src_delta@axis@tr).normalized()
   parent_ofs=j.parent.bone.matrix_local.inverted()@j.bone.matrix_local
   pr=j.parent.matrix.to_quaternion()
   j.rotation_mode='QUATERNION'
   q=(parent_ofs.to_quaternion().inverted()@pr.inverted()@rot).normalized()
   if j.name in prev and prev[j.name].dot(q)<0:q.negate()
   prev[j.name]=q.copy()
   j.rotation_quaternion=q
   bpy.context.view_layer.update()
  # Maintain a planted stance without stealing horizontal translation from gameplay.
  heel=min((target.pose.bones[n].head.z for n in ('ball_l','ball_r')))
  shift=max(-.12,min(.17,.024-heel))
  # The pelvis local basis differs from the source but the correction is world Z only.
  pelvis=target.pose.bones['pelvis']
  pelvis.location=pelvis.bone.matrix_local.to_3x3().inverted()@Vector((0,0,shift))
  for j in target.pose.bones:
   if j.name=='root': continue
   j.keyframe_insert('rotation_quaternion',frame=fr,group=j.name)
   if j.name=='pelvis':
    j.keyframe_insert('location',frame=fr,group=j.name)
 target.animation_data.action=None
 track=target.animation_data.nla_tracks.new();track.name=label
 strip=track.strips.new(label,start,action);strip.name=label
 for o in made: bpy.data.objects.remove(o,do_unlink=True)
 print('RETARGETED',label,start,end,os.path.getsize(path))
for t in target.animation_data.nla_tracks:t.mute=False
# Export all individual named NLA tracks; no donor geometry, no root travel.
for ob in bpy.context.selected_objects:ob.select_set(False)
target.select_set(True);mesh.select_set(True);bpy.context.view_layer.objects.active=target
bpy.ops.export_scene.gltf(filepath=os.path.join(w,'Shabti-terracotta-animated.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_materials='EXPORT',export_image_format='AUTO')
