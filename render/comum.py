# Materiais e utilitários partilhados pelas cenas Barbairos (Blender 5, Cycles). 1 unidade = 1 dm.
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix
AQUI=os.path.dirname(os.path.abspath(__file__))
def hexlin(h,a=1):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(a,)
def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def cycles(w,h,samples=128,alpha=False):
    s=bpy.context.scene; s.render.engine='CYCLES'
    p=bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type='METAL'; p.get_devices()
    for d in p.devices: d.use=True
    c=s.cycles; c.device='GPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.01
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8; c.glossy_bounces=4; c.transmission_bounces=8
    c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.render.film_transparent=alpha; s.render.use_persistent_data=True
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if alpha else 'RGB'
    return s
class N:
    """Açúcar para nós."""
    def __init__(s,nome):
        s.m=bpy.data.materials.new(nome); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear()
        s.out=s.n('ShaderNodeOutputMaterial'); s.b=s.n('ShaderNodeBsdfPrincipled'); s.l(s.b,'BSDF',s.out,'Surface')
    def n(s,tipo,**k):
        x=s.t.nodes.new(tipo)
        for a,v in k.items(): setattr(x,a,v)
        return x
    def l(s,a,ao,b,bi): s.t.links.new(a.outputs[ao],b.inputs[bi])
    def set(s,**k):
        for a,v in k.items(): s.b.inputs[a.replace('_',' ')].default_value=v
        return s
    def ruido(s,esc,det=4,rough=.5,coord='Object',escala=(1,1,1)):
        tc=s.n('ShaderNodeTexCoord'); mp=s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=escala
        nz=s.n('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=esc; nz.inputs['Detail'].default_value=det; nz.inputs['Roughness'].default_value=rough
        s.l(tc,coord,mp,'Vector'); s.l(mp,'Vector',nz,'Vector'); return nz
    def bump(s,no,saida,forca=.2,dist=.02,normal=None):
        b=s.n('ShaderNodeBump'); b.inputs['Strength'].default_value=forca; b.inputs['Distance'].default_value=dist
        s.l(no,saida,b,'Height')
        if normal: s.l(normal,'Normal',b,'Normal')
        s.l(b,'Normal',s.b,'Normal'); return b
    def rampa(s,no,saida,pts):
        r=s.n('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)<len(pts): e.new(.5)
        for i,(p,c) in enumerate(pts): e[i].position=p; e[i].color=c
        s.l(no,saida,r,'Fac'); return r
def simples(nome,cor,rough=.5,metal=0,coat=0,**k):
    m=N(nome); m.set(Base_Color=hexlin(cor),Roughness=rough,Metallic=metal,Coat_Weight=coat,**k); return m.m
def cobre():
    m=N('cobre'); nz=m.ruido(3,6,.6); r=m.rampa(nz,'Fac',[(.3,hexlin('#B4633A')),(.62,hexlin('#D98A5B')),(.8,hexlin('#7A3F25'))])
    m.l(r,'Color',m.b,'Base Color'); m.set(Metallic=1,Roughness=.24); m.bump(m.ruido(30,2),'Fac',.05,.01); return m.m
def cromado(): return simples('cromado','#E4E7E8',.07,1)
def latao(): return simples('latao','#D9A441',.18,1)
def madeira(caminho,escala=(.1,.1,.1),tom='#FFFFFF',rough=.45,rot=(0,0,0)):
    m=N('madeira'); tc=m.n('ShaderNodeTexCoord'); mp=m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=escala; mp.inputs['Rotation'].default_value=rot
    m.l(tc,'Object',mp,'Vector')
    im=m.n('ShaderNodeTexImage'); im.image=bpy.data.images.load(caminho+'_diff_2k.jpg'); im.projection='BOX'; im.projection_blend=.2; m.l(mp,'Vector',im,'Vector')
    mx=m.n('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; m.t.links.new(im.outputs['Color'],mx.inputs[6]); mx.inputs[7].default_value=hexlin(tom)
    m.t.links.new(mx.outputs[2],m.b.inputs['Base Color'])
    m.bump(im,'Color',.25,.02); m.set(Roughness=rough,Coat_Weight=.25,Coat_Roughness=.2); return m.m
def azulejo(nome,claro,escuro,rough=.07):
    m=N(nome); oi=m.n('ShaderNodeObjectInfo'); r=m.rampa(oi,'Random',[(0,hexlin(escuro)),(1,hexlin(claro))])
    nz=m.ruido(1.1,3,.5,'Object'); mx=m.n('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='OVERLAY'; mx.inputs[0].default_value=.45
    m.t.links.new(r.outputs['Color'],mx.inputs[6]); m.t.links.new(nz.outputs['Fac'],mx.inputs[7]); m.t.links.new(mx.outputs[2],m.b.inputs['Base Color'])
    m.set(Roughness=rough,Coat_Weight=.6,Coat_Roughness=.03,Specular_IOR_Level=.6)
    m.bump(m.ruido(1.6,2,.4),'Fac',.22,.06); return m.m
def malha(nome,verts,faces,mat=None,liso=False,col=None):
    me=bpy.data.meshes.new(nome); me.from_pydata(verts,[],faces); me.update(); o=bpy.data.objects.new(nome,me)
    (col or bpy.context.scene.collection).objects.link(o)
    if mat: me.materials.append(mat)
    if liso:
        for p in me.polygons: p.use_smooth=True
    return o
def caixa(nome,c,d,mat=None,bev=.02,seg=3,col=None):
    x,y,z=[v/2 for v in d]
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o=malha(nome,v,f,mat,True,col); o.location=c
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='NONE'; w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def torno(nome,perfil,mat=None,seg=64,col=None):
    """perfil: [(raio,z)...] de baixo para cima."""
    v=[];f=[];n=len(perfil)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in perfil: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        j=(i+1)%seg
        for k in range(n-1): f.append((i*n+k,j*n+k,j*n+k+1,i*n+k+1))
    o=malha(nome,v,f,mat,True,col)
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth=True
    e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(38); return o
def tubo(nome,pts,raio,mat,col=None,ciclico=False,tipo='POLY',res=6):
    cu=bpy.data.curves.new(nome,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=raio; cu.bevel_resolution=res; cu.use_fill_caps=True
    if tipo=='POLY':
        sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for p,q in zip(sp.points,pts): p.co=(*q,1)
    else:
        sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
        for p,q in zip(sp.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
        sp.resolution_u=24
    sp.use_cyclic_u=ciclico
    o=bpy.data.objects.new(nome,cu); (col or bpy.context.scene.collection).objects.link(o); cu.materials.append(mat); return o
def cotovelos(pts,r=.3,n=8):
    """arredonda os cantos de uma linha de tubo"""
    out=[Vector(pts[0])]
    for a,b,c in zip(pts,pts[1:],pts[2:]):
        a,b,c=map(Vector,(a,b,c)); u=(a-b).normalized(); w=(c-b).normalized(); p0=b+u*r; p2=b+w*r
        for i in range(n+1):
            t=i/n; out.append(p0*(1-t)**2+b*2*t*(1-t)+p2*t*t)
    out.append(Vector(pts[-1])); return out
def area(nome,loc,alvo,tam,forca,cor='#FFFFFF',tam_y=None):
    l=bpy.data.lights.new(nome,'AREA'); l.energy=forca; l.color=hexlin(cor)[:3]; l.size=tam
    if tam_y: l.shape='RECTANGLE'; l.size_y=tam_y
    o=bpy.data.objects.new(nome,l); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def camara(loc,alvo,lente=50,shift=(0,0)):
    c=bpy.data.cameras.new('cam'); c.lens=lente; c.shift_x,c.shift_y=shift; o=bpy.data.objects.new('cam',c); bpy.context.scene.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o; return o
def poste(col=None,h=2.7,r=.27):
    """Poste de barbeiro. Devolve (empty, objeto das riscas)."""
    cr=cromado(); e=bpy.data.objects.new('poste',None); bpy.context.scene.collection.objects.link(e); ps=[]
    ps.append(torno('p_base',[(0,0),(r*1.75,0),(r*1.75,.06),(r*1.6,.11),(r*1.25,.14),(r*1.2,.2),(r*1.45,.25),(r*1.45,.42),(r*1.3,.47),(r*1.05,.48)],cr,col=col))
    zt=h-.62
    ps.append(torno('p_topo',[(r*1.05,zt),(r*1.3,zt+.01),(r*1.45,zt+.06),(r*1.45,zt+.2),(r*1.2,zt+.25),(r*1.2,zt+.29)]+[(r*1.2*math.cos(a),zt+.29+r*1.15*math.sin(a)) for a in [i*math.pi/2/12 for i in range(1,12)]]+[(r*.16,zt+.29+r*1.15),(r*.2,zt+.29+r*1.35),(0,zt+.29+r*1.5)],cr,col=col))
    m=N('riscas'); tc=m.n('ShaderNodeTexCoord'); sx=m.n('ShaderNodeSeparateXYZ'); m.l(tc,'Object',sx,'Vector')
    at=m.n('ShaderNodeMath',operation='ARCTAN2'); m.l(sx,'Y',at,0); m.l(sx,'X',at,1)
    d=m.n('ShaderNodeMath',operation='DIVIDE'); m.l(at,'Value',d,0); d.inputs[1].default_value=2*math.pi
    zz=m.n('ShaderNodeMath',operation='MULTIPLY'); m.l(sx,'Z',zz,0); zz.inputs[1].default_value=.92
    s=m.n('ShaderNodeMath',operation='ADD'); m.l(d,'Value',s,0); m.l(zz,'Value',s,1)
    fr=m.n('ShaderNodeMath',operation='FRACT'); m.l(s,'Value',fr,0)
    ra=m.rampa(fr,'Value',[(0,hexlin('#F4F1EA')),(.25,hexlin('#C01A16')),(.5,hexlin('#F4F1EA')),(.75,hexlin('#1B3F92'))]); ra.color_ramp.interpolation='CONSTANT'
    m.l(ra,'Color',m.b,'Base Color'); m.l(ra,'Color',m.b,'Emission Color'); m.set(Emission_Strength=.35,Roughness=.4)
    ri=torno('p_riscas',[(r*.86,.46),(r*.86,zt+.03)],m.m,col=col); ps.append(ri)
    g=N('vidro'); g.set(Base_Color=(1,1,1,1),Roughness=.01,Transmission_Weight=1,IOR=1.45)
    ps.append(torno('p_vidro',[(r,.46),(r,zt+.03)],g.m,col=col))
    for p in ps: p.parent=e
    return e,ri
