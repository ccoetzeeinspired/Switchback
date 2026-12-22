"""Split base triangles along pattern lines once, then reuse weights for all poses."""
def cut_pattern(surface, np):
    skin=(197,127,84,2)
    ivory=(250,241,223,0)
    ink=(24,46,51,0)
    bib=(28,36,55,3)
    cloth=(5,87,91,1)
    # Rest coordinates are shared by both pedal cycles.
    attr=surface.attributes
    level=[]
    for i,v in enumerate(surface.vertices):
        p=attr['Pattern'].data[i].value*26-10
        z=attr['Collar'].data[i].value
        if z>6.2 and p<=7.01:p=min(7.,z)
        level.append(p)
    bands=[(-5.82,ivory),(-5.69,cloth),(-5.28,ivory),(-1.96,skin),
           (-1.79,bib),(-1.73,cloth),(2.35,bib),(4.36,cloth),(4.51,ink),
           (4.98,ivory),(6.78,cloth),(7.12,skin),(7.99,cloth),(8.06,ink),
           (8.25,ivory),(11.77,skin),(100,(23,28,41,0))]
    cache={};mix=[];colours=[];triangles=[]
    def vertex(q,dye):
        a,b,t,_=q
        key=(a,b,t,dye)
        if key not in cache:
            cache[key]=len(mix)
            mix.append((a,b,t))
            colours.append(dye)
        return cache[key]
    for face in surface.polygons:
        ids=face.vertices[:]
        for j in range(1,len(ids)-1):
            tri=[ids[0],ids[j],ids[j+1]]
            rest=[(k,k,0.,level[k]) for k in tri]
            for limit,dye in bands:
                if not rest:break
                if min(r[3] for r in rest)>=limit:continue
                low=[];high=[]
                for index,end in enumerate(rest):
                    start=rest[index-1]
                    if (start[3]<limit)!=(end[3]<limit):
                        # Every new crossing lies on one original mesh edge.
                        a,b=sorted({*start[:2],*end[:2]})
                        cut=(a,b,(limit-level[a])/(level[b]-level[a]),limit)
                        low.append(cut);high.append(cut)
                    (low if end[3]<limit else high).append(end)
                # The arm curve also crosses the numeric neck interval.
                paint=cloth if limit==7.12 and max(attr['Collar'].data[k].value for k in tri)<6.7 else dye
                vs=[vertex(q,paint) for q in low]
                for k in range(1,len(vs)-1):triangles.append((vs[0],vs[k],vs[k+1]))
                rest=high
    left,right,fraction=np.array(mix).T
    def pose(data):
        values=data[left.astype(int)]*(1-fraction[:,None])+data[right.astype(int)]*fraction[:,None]
        normal=values[:,3:]
        normal*=32767/np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1)
        return values
    return triangles,colours,pose
