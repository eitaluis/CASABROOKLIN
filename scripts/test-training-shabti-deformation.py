import bpy,math,os
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.fps=30
bpy.ops.import_scene.gltf(filepath=os.path.join(os.getcwd(),'Shabti-terracotta-animated.glb'))
r=next(o for o in s.objects if o.type=='ARMATURE')
m=next(o for o in s.objects if o.type=='MESH')
p0=[v.co.copy() for v in m.data.vertices]
edges=[(i,j,(p0[i]-p0[j]).length) for i,j in [e.vertices for e in m.data.edges] if (p0[i]-p0[j]).length>.004]
for tr in r.animation_data.nla_tracks:tr.mute=True
for a in bpy.data.actions:
 r.animation_data.action=a
 frames=[f for f in range(0,round(a.frame_range[1])+1,4)] if 'heavy' not in a.name else [0,4,8,12,14,20,24,32,35]
 worst=1.;p99=[];zmin=[]
 for f in frames:
  s.frame_set(f);d=bpy.context.evaluated_depsgraph_get();o=m.evaluated_get(d);me=o.to_mesh()
  p=[v.co.copy() for v in me.vertices]
  ratios=sorted((p[i]-p[j]).length/l for i,j,l in edges)
  p99.append(ratios[int(len(ratios)*.99)]);worst=max(worst,ratios[-1]);zmin.append(min(v.z for v in p));o.to_mesh_clear()
 print('DEFORM',a.name,'p99',round(max(p99),3),'max',round(worst,3),'floor',round(min(zmin),3),flush=True)
