"""Effort acting for the four-turn shot. All offsets in head space."""
def respiration(k):
    # Two breaths, slightly longer on release.
    a=tau*k/40
    return sin(a+.19*sin(a))

def animate_expression():
    from math import exp
    root=V((.36,0,7.87))*scale
    def window(k,a,b,c,d):
        return ease((k-a)/(b-a))*ease((d-k)/(d-c))
    def weight(name):
        return dict(w[name])
    def both(name):
        return {**weight(name+'.R'),**weight(name+'.L')}
    upper,lower=both('orbicularis03'),both('orbicularis04')
    jaw,lip,corner=weight('jaw'),weight('oris01'),both('oris07')
    def morph(ob,name,delta):
        if not ob.data.shape_keys:ob.shape_key_add(name='Basis')
        m=ob.shape_key_add(name=name,from_mix=False)
        for i,p in enumerate(m.data):
            local=p.co-root if ob==body else p.co
            if local.z<-.14:continue
            x,y,z=local*1000
            p.co+=V(delta(i,x,y,z))*.001
        return m
    def lid(i,x,y,z):
        u=upper.get(i,0);l=lower.get(i,0)
        bell=exp(-((abs(y)-34)/13.2)**2)
        return (.85*bell*(u+l),0,bell*(2.9*l-10.4*u))
    def opening(i,x,y,z):
        if x<25:return (0,0,0)
        amount=min(1,jaw.get(i,0)*.45+lip.get(i,0)*1.44+corner.get(i,0)*.84)
        return (-amount*1.4,y*.018*amount,-6.2*amount*(1+y*.004))
    def effort(i,x,y,z):
        if x<80:return (0,0,0)
        side=1 if y>0 else -1
        y=abs(y)
        brow=exp(-((y-19)/17)**2-((z-50)/7)**2)
        cheek=exp(-((y-40)/17)**2-((z-15)/14)**2)
        nose=exp(-((y-14)/7)**2-((z+8)/7)**2)
        return (.7*cheek+.5*brow,side*(1.1*nose-.85*brow),1.45*cheek-2.2*brow)
    # The central incisors sit just behind the lip, with the laterals
    # set slightly higher and farther back along the dental arch.
    enamel=mat('Mouth | Enamel','d7c5ac',0,.38)
    for side in (-1,1):
        for y,x,z,width,angle in [(4.2,119,-35.7,8.3,.08),(11.8,117.6,-35,6.9,.29),(18,114,-34.8,6.4,.65)]:
            tooth=box('Mouth | Incisor',V((x,side*y,z))*.001,V((5,width,10))*.001,enamel,.0012)
            tooth.parent=head
            tooth.rotation_euler.z=side*angle
    blink=morph(body,'Lid sweep',lid)
    inhale=morph(body,'Open jaw',opening)
    strain=morph(body,'Concentration',effort)
    wrinkles=[];lashes=[];eyes=[]
    for ob in list(head.children):
        if ob.name.startswith('Brow |'):
            wrinkles.append(morph(ob,'Knit',effort))
        elif ob.name.startswith('Eye | Lashes'):
            lashes.append(morph(ob,'Follow lid',lambda i,x,y,z:(.8,0,-7.6*exp(-((abs(y)-34)/12.5)**2))))
        elif ob.name.startswith(('Eye | Iris','Eye | Highlight')):
            side=-1 if (ob.location.y if 'Highlight' in ob.name else ob.data.vertices[0].co.y)<0 else 1
            pivot=V((.0976,.033*side,.0343))
            eyes.append((ob,pivot,ob.location.copy()))
        elif ob.name.startswith('Jaw | Stubble'):
            beard=morph(ob,'Follow chin',lambda i,x,y,z:V((-.55,0,-2.45))*ease((x-43)/25)*ease((-z-44)/14))
    for k in range(81):
        load=rise(k)
        air=respiration(k)
        open_amount=.085+.55*load+.25*(.5+.5*air)
        squeeze=.083*load+.022*(.5+.5*air)
        close=window(k,14,16,16.3,20)
        for m,value in [(a,squeeze+(1-squeeze)*close) for a in [blink,*lashes]]+[
            (a,load*.88) for a in [strain,*wrinkles]]+[(inhale,open_amount),(beard,open_amount)]:
            m.value=value
            m.keyframe_insert(data_path='value',frame=k+1)
        # Saccade leads the turn. Eyes recentre before the head does.
        turn=window(k,40,43,55,58)
        swivel=window(k,43,52,56,67)
        yaw=-.29*turn+.22*swivel+.033*window(k,5,7,12,14)
        gaze=Quaternion((0,0,1),yaw)@rotate(2*load-2.5*turn+1.4*sin(tau*k/80))
        for ob,centre,offset in eyes:
            ob.rotation_mode='QUATERNION'
            ob.rotation_quaternion=gaze
            ob.location=centre+gaze@(offset-centre)
            ob.keyframe_insert(data_path='location',frame=k+1)
            ob.keyframe_insert(data_path='rotation_quaternion',frame=k+1)
    scene.frame_set(1)
