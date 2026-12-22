"""Project joint centres from the two saved poses using identical camera tracks."""
import bpy,sys,json,math
from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0,str(Path(__file__).parent))
import transfer

base=Path(__file__).resolve().parents[2]/'out/genesis'
def project(folder):
    bpy.ops.wm.open_mainfile(filepath=str(base/folder/'Genesis.blend'))
    scene=bpy.context.scene
    if folder=='texture':transfer.setup(scene)
    ob=bpy.data.objects
    rig=ob['Rider | performance rig']
    for item in ob:
        if item.type=='MESH':item.hide_viewport=True
    def xy(pos):
        p=world_to_camera_view(scene,scene.camera,pos)
        assert p.z>0
        return [round(p.x*1152,2),round((1-p.y)*768,2)]
    data=[]
    for i in range(1,82):
        scene.frame_set(i)
        arms=[];elbows=[];height=[]
        for s in 'RL':
            a,b,c=[rig.matrix_world@rig.pose.bones[j+'.'+s].head for j in ('upperarm','lowerarm','hand')]
            arms.append([xy(p) for p in (a,b,c)])
            elbows.append(round(math.degrees((a-b).angle(c-b)),1))
            height.append(a.z)
        data.append(dict(arms=arms,elbows=elbows,delta=round((height[0]-height[1])*1000,1),
                         lean=round(math.degrees(ob['Tyre contact axis'].rotation_euler.x),1)))
    assert data[-1]==data[0]
    return data[:-1]

old=project('texture')
new=project('transfer')
for before,after in zip(old,new):
    assert before['lean']==after['lean']
    for a,b in zip(before['arms'],after['arms']):
        assert math.dist(a[2],b[2])<.1
assert max(abs(p['delta']) for p in old)<.1
assert max(abs(p['delta']) for p in new)>15
(base/'transfer'/'joint_tracks.json').write_text(json.dumps([old,new]))
print('PASS matched cameras, handlebar positions and loop')
