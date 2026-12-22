"""Soft-tissue correctives shared by the rider, the jersey and its sewn details."""
def contact_shapes():
    from math import exp
    shell=bpy.data.objects['Apex | four-way stretch jersey']
    panels=bpy.data.objects['Apex | jersey tailoring']
    for part in [shell,panels]:
        if not part.data.shape_keys:part.shape_key_add(name='Basis')

    def bell(x):
        return exp(-x*x)
    for side,sign in [('R',-1),('L',1)]:
        suffix='.'+side
        reach=reach_samples[side]
        short=min(reach)
        span=max(.001,max(reach)-short)
        blade=[]
        for part in [body,shell,panels]:
            # Rest-space ramps also carry the reflective bars and chevrons.
            shape=part.shape_key_add(name='Scapula'+suffix,from_mix=False)
            blade.append(shape)
            for pt in shape.data:
                x,y,z=pt.co*1000
                y*=sign
                if not (0<y<300 and 397<z<700):continue
                back=ease((25-x)/65)*ease(y/46)
                ridge=bell((z-557-.50*(y-106))/29)*bell((y-110)/70)
                plate=bell((y-103-.23*(z-512))/43)*bell((z-515)/67)
                hollow=bell((y-54)/24)*bell((z-530)/70)
                cap=bell((y-205)/43)*bell((z-595)/52)*bell((x-21)/68)
                pt.co+=V((-back*(.006*ridge+.010*plate-.003*hollow),
                          sign*(.005*cap+.002*back*plate),.006*cap+.003*back*ridge))
        # Forearm bulk fades into two narrow ridges near the wrist.
        forearm=body.shape_key_add(name='Forearm'+suffix,from_mix=False)
        start=joint('lowerarm01'+suffix)
        axis=joint('wrist'+suffix)-start
        tangent=axis.normalized()
        outside=V((0,sign,0))
        outside=(outside-tangent*outside.dot(tangent)).normalized()
        cross=tangent.cross(outside)*sign
        for i,wgt in groups['lowerarm'+suffix].items():
            p=forearm.data[i].co
            t=(p-start).dot(axis)/axis.length_squared
            if not .03<t<.98:continue
            normal=(p-start-axis*t).normalized()
            u=normal.dot(outside);v=normal.dot(cross)
            front=ease((u+.2)/1.1)
            muscle=bell((t-.29)/.23)*(.30+.70*front)*(.35+.65*bell((v-.18+.4*t)/.48))
            tendon=bell((t-.77)/.19)*front*(bell((v-.18)/.14)+.64*bell((v+.29)/.13))
            p+=normal*wgt*(.0055*muscle+.002*tendon)*ease(t/.17)*ease((.98-t)/.14)
        for k,d in enumerate(reach):
            reach_fraction=(d-short)/span
            beat=.5+.5*cos(tau*k/20-.22+(pi if sign>0 else 0))
            power=beat*(.28+.72*rise(k))
            for key in blade:
                key.value=.28+.39*power+.32*(1-reach_fraction)
                key.keyframe_insert(data_path='value',frame=k+1)
            forearm.value=.31+.47*power+.19*reach_fraction
            forearm.keyframe_insert(data_path='value',frame=k+1)
    scene.frame_set(1)
contact_shapes()
