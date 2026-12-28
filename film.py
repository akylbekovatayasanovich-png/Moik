import os,sys
exec(compile(open('cellar.py').read(),'cellar.py','exec'))
a,z=map(int,sys.argv[-2:])
if a>=900:
 exec(compile(open('house.py').read(),'house.py','exec'))
if "save_project" in sys.argv:b.ops.wm.save_as_mainfile(filepath=os.path.abspath("output/complete.blend"),compress=True)
s.render.use_persistent_data=True
s.cycles.samples=5
s.cycles.max_bounces=3
s.cycles.transparent_max_bounces=5
s.render.resolution_x=576;s.render.resolution_y=1024
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.compression=12
for f in range(*map(int,sys.argv[-2:])):
 s.frame_set(f);s.render.filepath=os.path.abspath('output/%04d.png'%f)
 b.ops.render.render(write_still=True)
