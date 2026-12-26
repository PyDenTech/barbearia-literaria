# Uso: Blender -b -P estante.py -- <desktop|mobile> <teste|base|puxar|poste>
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from comum import *
import numpy as np
arg=sys.argv[sys.argv.index('--')+1:]; LAY=arg[0]; MODO=arg[1]; SO=arg[2] if len(arg)>2 else None
D=json.load(open(AQUI+'/livros.json')); B={b['id']:b for b in D['books']}; IDX={b['id']:i for i,b in enumerate(D['books'])}
MOB=LAY=='mobile'
W,H=(1080,2160) if MOB else (2560,1640)
limpar(); sc=cycles(W,H,{'teste':40,'base':192}.get(MODO,56))
random.seed(7)
PROF=1.62
atlas=bpy.data.images.load(AQUI+'/atlas.png'); atlas.colorspace_settings.name='Non-Color'
def mat_capa(b,lombada):
    m=N('capa_'+b['id']); couro=b['style']=='bands'
    base=hexlin(b['cloth'])
    nz=m.ruido(2.2,5,.6); var=m.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); var.inputs[0].default_value=1
    r=m.rampa(nz,'Fac',[(.25,(.72,.72,.72,1)),(.7,(1.08,1.08,1.08,1))]); var.inputs[6].default_value=base; m.t.links.new(r.outputs['Color'],var.inputs[7]); cor=var.outputs[2]
    # desgaste nas arestas
    geo=m.n('ShaderNodeNewGeometry'); pr=m.rampa(geo,'Pointiness',[(.53,(0,0,0,1)),(.62,(1,1,1,1))]); des=m.n('ShaderNodeMix',data_type='RGBA')
    ml=m.n('ShaderNodeMath',operation='MULTIPLY'); m.l(pr,'Color',ml,0); ml.inputs[1].default_value=.35
    m.t.links.new(ml.outputs[0],des.inputs[0]); m.t.links.new(cor,des.inputs[6]); des.inputs[7].default_value=tuple(min(1,c*2+.10) for c in base[:3])+(1,); cor=des.outputs[2]
    rough=.62 if not couro else .42; m.set(Roughness=rough,Specular_IOR_Level=.35)
    if not couro: m.set(Sheen_Weight=.25,Sheen_Roughness=.5)
    if couro:
        vo=m.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=34; tc=m.n('ShaderNodeTexCoord'); m.l(tc,'Object',vo,'Vector'); bp=m.bump(vo,'Distance',.25,.015)
    else:
        tc=m.n('ShaderNodeTexCoord'); w1=m.n('ShaderNodeTexWave',bands_direction='Z'); w1.inputs['Scale'].default_value=26; w1.inputs['Distortion'].default_value=1.2; m.l(tc,'Object',w1,'Vector')
        w2=m.n('ShaderNodeTexWave',bands_direction='X'); w2.inputs['Scale'].default_value=26; w2.inputs['Distortion'].default_value=1.2; m.l(tc,'Object',w2,'Vector')
        ad=m.n('ShaderNodeMath',operation='ADD'); m.l(w1,'Fac',ad,0); m.l(w2,'Fac',ad,1); bp=m.bump(ad,'Value',.16,.006)
    if lombada:
        uv=m.n('ShaderNodeUVMap'); im=m.n('ShaderNodeTexImage',image=atlas,interpolation='Cubic'); m.l(uv,'UV',im,'Vector')
        sp=m.n('ShaderNodeSeparateColor'); m.l(im,'Color',sp,'Color')
        lab=m.n('ShaderNodeMix',data_type='RGBA'); m.t.links.new(sp.outputs['Green'],lab.inputs[0]); m.t.links.new(cor,lab.inputs[6]); lab.inputs[7].default_value=hexlin(b.get('label','#FFFFFF'))
        # tinta com falhas de uso
        ge=m.ruido(14,6,.7); gr=m.rampa(ge,'Fac',[(.30,(.55,.55,.55,1)),(.42,(1,1,1,1))]); mk=m.n('ShaderNodeMath',operation='MULTIPLY'); m.l(sp,'Red',mk,0); m.l(gr,'Color',mk,1)
        ink=m.n('ShaderNodeMix',data_type='RGBA'); m.l(mk,'Value',ink,0); m.t.links.new(lab.outputs[2],ink.inputs[6]); ink.inputs[7].default_value=hexlin(b['ink']); cor=ink.outputs[2]
        if b['foil']:
            mt=m.n('ShaderNodeMath',operation='MULTIPLY'); m.l(mk,'Value',mt,0); mt.inputs[1].default_value=.45; m.l(mt,'Value',m.b,'Metallic'); ro=m.n('ShaderNodeMapRange'); m.l(mk,'Value',ro,'Value'); ro.inputs['To Min'].default_value=rough; ro.inputs['To Max'].default_value=.27; m.l(ro,'Result',m.b,'Roughness')
        inv=m.n('ShaderNodeMath',operation='SUBTRACT'); inv.inputs[0].default_value=1; m.l(sp,'Red',inv,1); b2=m.n('ShaderNodeBump'); b2.inputs['Strength'].default_value=.35; b2.inputs['Distance'].default_value=.012; m.l(inv,'Value',b2,'Height'); m.l(bp,'Normal',b2,'Normal'); m.l(b2,'Normal',m.b,'Normal')
    m.t.links.new(cor,m.b.inputs['Base Color']); return m.m
def mat_pag():
    m=N('paginas'); nz=m.ruido(1,3,.7,'Object',(140,2,2)); r=m.rampa(nz,'Fac',[(.3,hexlin('#B79E72')),(.65,hexlin('#EFE3C6'))]); m.l(r,'Color',m.b,'Base Color'); m.bump(nz,'Fac',.5,.02); m.set(Roughness=.85); return m.m
PAG=mat_pag()
def livro(b,x,recuo=0,tomba=0):
    """x = lado esquerdo; origem no canto inferior frontal ao centro"""
    w,h=b['w'],b['h']; col=bpy.data.collections.new('L_'+b['id']); sc.collection.children.link(col)
    e=bpy.data.objects.new('E_'+b['id'],None); col.objects.link(e); mc=mat_capa(b,False); ml=mat_capa(b,True); t=.035; sob=.05
    ps=[]
    for s in (-1,1): ps.append(caixa('placa',(s*(w/2-t/2),PROF/2+.07,h/2),(t,PROF-.06,h),mc,.012,2,col))
    # lombada curva
    bo=.055+.05*w; n=20; R=w/2; vs=[];uv=[];fs=[]; nz=60
    nerv=[ (100+(5-k)*(1560-200)/5)/1560*h for k in range(6) if not(b['t'] and k==2)] if b['style']=='bands' else []
    for j in range(nz+1):
        z=h*j/nz
        for i in range(n+1):
            a=i/n*2-1; xx=a*R; y=-bo*(1-abs(a)**2.6)+.03*0
            if nerv:
                q=min(abs(z-k) for k in nerv); y-=.035*math.exp(-(q/.03)**2)*(1-abs(a)**8)
            # vinco junto às placas
            y+=.05*math.exp(-((1-abs(a))/.05)**2)
            vs.append((xx,y+.03,z)); uv.append((i/n,j/nz))
    for j in range(nz):
        for i in range(n): k=j*(n+1)+i; fs.append((k,k+1,k+n+2,k+n+1))
    lo=malha('lombada',vs,fs,ml,True,col); ul=lo.data.uv_layers.new(); idx=IDX[b['id']]; CX=D['cols']; cx=idx%CX; cy=idx//CX
    for lp in lo.data.loops:
        u,v=uv[lp.vertex_index]; ul.data[lp.index].uv=((cx+u)/CX,1-(cy+1-v)/2)
    so=lo.modifiers.new('s','SOLIDIFY'); so.thickness=.03; so.offset=-1; ps.append(lo)
    if nerv: 
        su=lo.modifiers.new('ss','SUBSURF'); su.levels=su.render_levels=1
    ps.append(caixa('miolo',(0,PROF/2+.02,h/2),(w-2*t-.004,PROF-.14,h-2*sob),PAG,.01,2,col))
    # cabeceado
    hb=tubo('cabeceado',[(-w/2+t,.045,h-sob+.012),(w/2-t,.045,h-sob+.012)],.02,simples('cab_'+b['id'],b['ink'],.8),col); ps.append(hb)
    for p in ps: p.parent=e
    e.location=(x+w/2,recuo,0); e.rotation_euler=(0,tomba,0); e['base']=recuo; return e
# ---------- composição
if MOB: ordem=['f9','corte','barba','ritual','corte-barba','miudos','livros','f3']; x0=-2.37
else: ordem=['f8','f7','f3','f1','corte','f5','barba','f2','ritual','f4','corte-barba','f6','miudos','f9','livros','f10']; x0=-5.2
E={}; x=x0; extra=[]
for k in ordem:
    b=B[k]; rec=random.uniform(-.03,.09) if k[0]=='f' and k[1:].isdigit() else random.uniform(-.04,.02)
    E[k]=livro(b,x,rec); x+=b['w']+random.uniform(.012,.03)
fimx=x
# parede de azulejo vidrado
az=[azulejo('verde','#1F6B4C','#0B3A29')]; TW,TH=1.5,.75; PY=PROF+.42
gr=simples('junta','#0A2019',.9); parede=caixa('parede',(0,PY+.12,4),(34,.1,16),gr,0)
bt=caixa('azulejo0',(0,0,-50),(TW-.035,.12,TH-.035),az[0],.03,3)
L=9 if MOB else 13
for r in range(-1,16):
    for c in range(-int(L/TW)-1,int(L/TW)+2):
        o=bt.copy(); sc.collection.objects.link(o); o.location=((c+(r%2)*.5)*TW,PY+random.uniform(-.008,.008),r*TH+.3); o.rotation_euler=(random.gauss(0,.010),random.gauss(0,.0015),random.gauss(0,.010))
# prateleira de madeira
MADE='/Users/pydentech/Documents/Jogos-AI/assets_src/downloads/plywood/plywood'
import glob
if not os.path.exists(MADE+'_diff_2k.jpg'): print('MADEIRAS',glob.glob(MADE.rsplit('/',1)[0]+'/*')); 
m=N('carvalho'); nz=m.ruido(1,8,.62,'Object',(.35,5,9)); nf=m.ruido(1,4,.7,'Object',(1.5,40,60)); r=m.rampa(nz,'Fac',[(.28,hexlin('#4B2A14')),(.5,hexlin('#8A5630')),(.72,hexlin('#B27A48'))])
r2=m.rampa(nf,'Fac',[(.35,(.6,.6,.6,1)),(.6,(1.05,1.05,1.05,1))]); mm=m.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mm.inputs[0].default_value=.8; m.t.links.new(r.outputs['Color'],mm.inputs[6]); m.t.links.new(r2.outputs['Color'],mm.inputs[7]); m.t.links.new(mm.outputs[2],m.b.inputs['Base Color'])
m.set(Roughness=.38,Coat_Weight=.3,Coat_Roughness=.18); m.bump(nf,'Fac',.18,.02); carv=m.m
YF=-.62
caixa('prat',(0,(PY+YF)/2,-.16),(30,PY-YF,.32),carv,.035,4)
# tubos de cobre
cu=cobre()
def braçadeira(p,rot=(0,0,0)):
    o=torno('junta',[(.115,-.12),(.15,-.12),(.15,.12),(.115,.12)],cu); o.location=p; o.rotation_euler=rot
if MOB:
    linhas=[[(-3,PY-.2,7.55),(1.98,PY-.2,7.55),(1.98,PY-.2,-6)]]
else:
    linhas=[[(-9,PY-.2,6.45),(4.25,PY-.2,6.45),(4.25,PY-.2,9)],[(5.02,PY-.2,-6),(5.02,PY-.2,9)]]
for li in linhas: tubo('cobre',cotovelos(li,.32),.095,cu)
if MOB: braçadeira((1.98,PY-.2,5.9)); braçadeira((-.6,PY-.2,7.55),(0,math.pi/2,0))
else: braçadeira((-2.4,PY-.2,6.45),(0,math.pi/2,0)); braçadeira((5.02,PY-.2,3.4)); braçadeira((2.6,PY-.2,6.45),(0,math.pi/2,0))
# poste e taça com pincel
PO=None
if not MOB:
    pe,PO=poste(h=2.95,r=.27); pe.location=(fimx+.62,.62,0)
    # taça de barbear + pincel
    lou=simples('louca','#F1F0EA',.12,0,.8); bx=fimx+1.50
    t=torno('taca',[(0,.02),(.24,.02),(.27,0),(.30,.03),(.30,.07),(.40,.16),(.47,.34),(.49,.52),(.505,.53),(.51,.52),(.49,.33),(.42,.15),(.3,.1),(0,.09)],lou); t.location=(bx,.35,0)
    es=N('espuma'); es.set(Base_Color=hexlin('#FBFAF5'),Roughness=.7,Subsurface_Weight=.5,Subsurface_Scale=.1); es.bump(es.ruido(9,4,.6),'Fac',.6,.08)
    s=torno('espuma',[(.485,.44),(.46,.5),(.36,.58),(.2,.63),(0,.65)],es.m); s.location=(bx,.35,0)
    ca=simples('cabo','#141210',.12,0,.7); pi=bpy.data.objects.new('pincel',None); sc.collection.objects.link(pi)
    for o in (torno('cabo',[(0,0),(.13,0),(.15,.05),(.15,.12),(.10,.22),(.085,.32),(.12,.42),(.14,.46)],ca),torno('anel',[(.143,.45),(.15,.46),(.15,.54),(.143,.55)],latao())): o.parent=pi
    pel=N('pelo'); nzp=pel.ruido(1,3,.6,'Object',(60,60,3)); rp=pel.n('ShaderNodeTexCoord'); sz=pel.n('ShaderNodeSeparateXYZ'); pel.l(rp,'Object',sz,'Vector'); rr=pel.rampa(sz,'Z',[(.55,hexlin('#D8CDB8')),(.72,hexlin('#2C2420')),(.9,hexlin('#EFE8DA'))]); pel.l(rr,'Color',pel.b,'Base Color'); pel.bump(nzp,'Fac',.9,.05); pel.set(Roughness=.8)
    o=torno('pelo',[(.13,.54),(.16,.62),(.215,.8),(.235,.95),(.2,1.06),(.1,1.12),(0,1.13)],pel.m); o.parent=pi
    pi.location=(bx-.12,.32,.34); pi.rotation_euler=(math.radians(180-28),math.radians(26),0); pi.location=(bx+.30,.10,1.36)
# candeeiro de gaiola
def candeeiro(p):
    pr=simples('ferro','#0E0F0E',.35,.6); vx,vy,vz=p
    tubo('braco',cotovelos([(vx,PY,vz+.75),(vx,vy,vz+.75),(vx,vy,vz+.28)],.2),.045,pr)
    o=torno('casq',[(0,.36),(.13,.36),(.17,.28),(.17,.02),(.13,0)],pr); o.location=(vx,vy,vz)
    for i in range(6):
        a=i*math.pi/3; pts=[(vx+math.cos(a)*r,vy+math.sin(a)*r,vz+z) for r,z in ((.15,.02),(.36,-.3),(.30,-.62),(.12,-.86))]; tubo('g',pts,.012,pr,tipo='BEZIER')
    for r,z in ((.36,-.3),(.12,-.86)): tubo('ga',[(vx+math.cos(i*math.pi/12)*r,vy+math.sin(i*math.pi/12)*r,vz+z) for i in range(24)],.013,pr,ciclico=True)
    g=N('bolbo'); g.set(Base_Color=hexlin('#FFE2B0'),Roughness=.03,Transmission_Weight=1,IOR=1.2)
    o=torno('bolbo',[(.09,0),(.1,-.08),(.2,-.28),(.22,-.42),(.17,-.56),(.07,-.63),(0,-.64)],g.m); o.location=(vx,vy,vz)
    f=N('fil'); f.set(Emission_Color=hexlin('#FF9A3C'),Emission_Strength=90); tubo('fil',[(vx-.05,vy,vz-.08),(vx-.09,vy,vz-.4),(vx-.03,vy,vz-.14),(vx+.03,vy,vz-.42),(vx+.08,vy,vz-.12),(vx+.09,vy,vz-.4)],.007,f.m)
    l=bpy.data.lights.new('b','POINT'); l.energy=95; l.color=hexlin('#FFB062')[:3]; l.shadow_soft_size=.16; o=bpy.data.objects.new('b',l); sc.collection.objects.link(o); o.location=(vx,vy-.02,vz-.38)
candeeiro((1.42,PY-.75,4.45) if MOB else (4.62,PY-.75,4.1))
# mundo e luzes
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=hexlin('#9FB6BC'); w.node_tree.nodes['Background'].inputs[1].default_value=.16
if MOB:
    J=area('janela',(-6,-7,6.5),(0,.5,1.2),5,900,'#F3F8FF',6); F=area('enche',(5,-9,2.5),(0,.5,1.2),5,170,'#FFE9CF')
    CAMZ=3.6; cam=camara((0,-19,CAMZ),(0,.4,CAMZ-.75),70)
else:
    J=area('janela',(-9,-7,6),(-1,.5,1.2),6,1450,'#F3F8FF',6); F=area('enche',(8,-9,2.5),(1,.5,1.2),6,240,'#FFE9CF')
    cam=camara((0,-17,3.35),(0,.4,2.28),62)
J.visible_glossy=False; F.visible_glossy=False
# reflexos controlados: faixas finas só para o brilho do vidrado e dos dourados
for (px,pz,tw,th,fo) in ([(-7,5.5,.6,5,420),(6.5,6.5,.5,4,240)] if MOB else [(-15,5,.7,6,800),(13.5,7,.7,5,620)]):
    a=area('faixa',(px,-10,pz),(0,1,1.6),tw,fo,'#EAF3FF',th); a.visible_diffuse=False
# ajustar sensor para largura visível
from bpy_extras.object_utils import world_to_camera_view as wcv
cam.data.sensor_fit='HORIZONTAL'
alvo_l=4.28 if MOB else 10.9
bpy.context.view_layer.update()
d=(Vector((0,0,1.3))-cam.location).length; cam.data.angle=2*math.atan(alvo_l/2/d)
# encostar o fundo do enquadramento à aresta inferior da prateleira
bpy.context.view_layer.update()
_y=wcv(sc,cam,Vector((0,YF,-.32))).y
cam.data.shift_y+=(_y-0)*H/W
bpy.context.view_layer.update()
def proj(p):
    v=wcv(sc,cam,Vector(p)); return v.x,1-v.y
def rect(k):
    b=B[k]; e=E[k]; xs=[];ys=[]
    for dx in (-b['w']/2,b['w']/2):
        for z in (0,b['h']):
            a,c=proj((e.location.x+dx,e.location.y-.08,z)); xs.append(a);ys.append(c)
    return [min(xs),min(ys),max(xs),max(ys)]
def pose(k,t):
    """t 0..1 livro a sair da estante: inclina pelo topo, avança e sobe um nada"""
    e=E[k]; b=B[k]; ang=math.radians(17)*math.sin(min(t*1.35,1)*math.pi/2); e.rotation_euler=(ang,0,0); e.location.y=e['base']-.62*t; e.location.z=.0+.10*t+ (0)
    # rodar em torno da aresta inferior frontal: já é a origem
OUT=AQUI+'/out/'; os.makedirs(OUT,exist_ok=True)
serv=['corte','barba','ritual','corte-barba','miudos','livros']
if MODO=='teste':
    if SO: pose(SO,1)
    sc.render.resolution_percentage=60; sc.render.filepath=OUT+f'teste_{LAY}.png'; bpy.ops.render.render(write_still=True)
elif MODO=='base':
    sc.render.filepath=OUT+f'base_{LAY}.png'; bpy.ops.render.render(write_still=True)
    meta={'w':W,'h':H,'livros':{k:rect(k) for k in serv},'prat':[proj((0,YF,0))[1],proj((0,YF,-.32))[1]]}
    if PO: 
        a=proj((pe.location.x-.5,.3,3.0)); c=proj((pe.location.x+.5,.3,0)); meta['poste']=[a[0],a[1],c[0],c[1]]
    json.dump(meta,open(OUT+f'meta_{LAY}.json','w'),indent=1)
elif MODO in('puxar','poste'):
    NF=14; sc.render.use_border=True; sc.render.use_crop_to_border=True; cx={}
    def corta(x0,y0,x1,y1):
        x0,y0=max(0,x0),max(0,y0);x1,y1=min(1,x1),min(1,y1)
        X0,Y0,X1,Y1=round(x0*W/8)*8,round(y0*H/8)*8,round(x1*W/8)*8,round(y1*H/8)*8
        r=sc.render; r.border_min_x=X0/W; r.border_max_x=X1/W; r.border_max_y=1-Y0/H; r.border_min_y=1-Y1/H; return [X0,Y0,X1-X0,Y1-Y0]
    if MODO=='puxar':
        for k in serv:
            if SO and k!=SO: continue
            r=rect(k); lw=r[2]-r[0]; lh=r[3]-r[1]
            cx[k]=corta(r[0]-lw*.55-(.02),r[1]-lh*.30,r[2]+lw*.55+.02,r[3]+lh*.20)
            for f in range(1,NF+1):
                t=f/NF; pose(k,t); sc.render.filepath=OUT+f'px_{LAY}_{k}_{f:02d}.png'; bpy.ops.render.render(write_still=True)
            pose(k,0)
        json.dump(cx,open(OUT+f'crops_{LAY}.json','w'))
    else:
        a=proj((pe.location.x-.36,.3,2.55)); c=proj((pe.location.x+.36,.3,.35)); q=corta(a[0],a[1],c[0],c[1]); json.dump(q,open(OUT+'crop_poste.json','w'))
        for f in range(24):
            PO.rotation_euler.z=2*math.pi*f/24/1; sc.render.filepath=OUT+f'poste_{f:02d}.png'; bpy.ops.render.render(write_still=True)
