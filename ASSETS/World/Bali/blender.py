import bpy,sys
from pathlib import Path
from mathutils import Vector
dest=Path(sys.argv[-1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(dest/'Bali.glb'))
s=bpy.context.scene
assert len([o for o in s.objects if o.type=='MESH'])==9
s.unit_settings.system='METRIC'
s.world=bpy.data.worlds.new('Bali')
s.world.color=(.52,.63,.74)
s.view_settings.view_transform='Standard'
bpy.ops.object.light_add(type='SUN',location=(-12000,13000,20000))
sun=bpy.context.object
sun.data.energy=2.2
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-12000,-46000,39000))
cam=bpy.context.object
cam.rotation_euler=(Vector((0,0,500))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=36000
cam.data.clip_start=1
cam.data.clip_end=150000
s.camera=cam
s.render.resolution_x=1600
s.render.resolution_y=1000
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   v=a.spaces.active
   v.clip_start=1;v.clip_end=200000
   v.region_3d.view_distance=30000
   v.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
   v.shading.color_type='TEXTURE'
   v.overlay.show_overlays=False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Bali.blend'),compress=True)
