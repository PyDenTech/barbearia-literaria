# A loja: xadrez, azulejo branco, cobre, espelhos, arcade, vassoura e varanda. Uso: Blender -b -P casa.py -- <teste|final>
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from comum import *
from bpy_extras.object_utils import world_to_camera_view as wcv
arg=sys.argv[sys.argv.index('--')+1:]; T=arg[0]=='teste'
limpar(); W,H=2560,1440; sc=cycles(W,H,40 if T else 224); sc.render.resolution_percentage=60 if T else 100; random.seed(3)
C=sc.collection
PRE=simples('preto','#101211',.3,.3); BR=simples('esmalte','#F3F2EC',.12,0,.7); CR=cromado(); CU=cobre(); LA=latao()
couro=N('couro'); vo=couro.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=9; tc=couro.n('ShaderNodeTexCoord'); couro.l(tc,'Object',vo,'Vector'); couro.bump(vo,'Distance',.12,.03); couro.set(Base_Color=hexlin('#141414'),Roughness=.33,Coat_Weight=.2); COURO=couro.m
def carvalho(nome,tons,esc=(.12,1.6,3),fio=(.5,14,20),rough=.4):
    m=N(nome); nz=m.ruido(1,8,.62,'Object',esc); nf=m.ruido(1,4,.7,'Object',fio); oi=m.n('ShaderNodeObjectInfo')
    r=m.rampa(nz,'Fac',[(.28,hexlin(tons[0])),(.5,hexlin(tons[1])),(.74,hexlin(tons[2]))]); r2=m.rampa(nf,'Fac',[(.35,(.72,.72,.72,1)),(.6,(1.04,1.04,1.04,1))])
    a=m.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); a.inputs[0].default_value=.8; m.t.links.new(r.outputs['Color'],a.inputs[6]); m.t.links.new(r2.outputs['Color'],a.inputs[7])
    v=m.rampa(oi,'Random',[(0,(.78,.78,.78,1)),(1,(1.1,1.08,1.05,1))]); b=m.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); b.inputs[0].default_value=1; m.t.links.new(a.outputs[2],b.inputs[6]); m.t.links.new(v.outputs['Color'],b.inputs[7]); m.t.links.new(b.outputs[2],m.b.inputs['Base Color'])
    m.set(Roughness=rough,Coat_Weight=.2,Coat_Roughness=.15); m.bump(nf,'Fac',.12,.03); return m.m
CARV=carvalho('carv',('#5A3318','#8F5A32','#B57F4C')); SOALHO=carvalho('soalho',('#8A5E38','#B0804F','#CBA06E'))
def bola(r,zc=0,n=14,sz=1): return [(r*math.sin(math.pi*i/n),zc-r*sz*math.cos(math.pi*i/n)) for i in range(n+1)]
def liso(o,k=2): u=o.modifiers.new('u','SUBSURF'); u.render_levels=k; u.levels=k; return o
# ---- chão: xadrez + soalho
pr=[simples('lp','#0F1110',.10,0,.5),simples('lb','#EDEDE7',.10,0,.5)]
bs=[caixa(f'l{i}',(0,0,-90),(2.96,2.96,.2),pr[i],.03,2) for i in (0,1)]
XF=9 # fronteira do soalho
for i in range(-9,14):
    for j in range(-8,3):
        cx,cy=i*3+1.5,j*3+4.5
        if cx>XF+3.2+(j+8)*-.0: continue
        o=bs[(i+j)%2].copy(); C.objects.link(o); o.location=(cx,cy,-.1); o.rotation_euler=(random.gauss(0,.0012),random.gauss(0,.0012),0)
caixa('perfil',(XF+3.08,-8,.0),(.16,40,.05),LA,.01)
tb=caixa('tab',(0,0,-95),(12,1.46,.2),SOALHO,.02,2)
for j in range(-22,8):
    of=random.uniform(0,12)
    for i in range(0,4):
        o=tb.copy(); C.objects.link(o); o.location=(XF+3.2+6+i*12.04-of+ (0),j*1.5,-.1)
        if o.location.x-6<XF+3.17: 
            # recortar por escala
            L=o.location.x+6-(XF+3.17)
            if L<=.2: bpy.data.objects.remove(o); continue
            o.scale.x=L/12; o.location.x=XF+3.17+L/2
# ---- parede branca de azulejo
ZT=27; YP=12
azb=azulejo('branco','#F4F6F2','#DDE3DD',.09); gr=simples('juntab','#A9B0AA',.9)
caixa('par',(6,YP+.2,ZT/2),(80,.3,ZT),gr,0); tw,th=3.0,1.5
az0=caixa('az',(0,0,-99),(tw-.05,.16,th-.05),azb,.04,2)
for r in range(0,int(ZT/th)):
    for c in range(-12,17):
        o=az0.copy(); C.objects.link(o); o.location=((c+(r%2)*.5)*tw,YP,r*th+th/2); o.rotation_euler=(random.gauss(0,.006),0,random.gauss(0,.006))
caixa('rodape',(6,YP-.12,.5),(80,.2,1),simples('rod','#0F2F24',.3),.05)
# pano de parede verde vidrado (como o fundo da loja)
azv=azulejo('verdep','#1F6B4C','#0B3A29')
av=caixa('azv',(0,0,-99),(tw-.05,.16,th-.05),azv,.04,2)
VX0,VX1=-24.0,-15.0
for r in range(0,int(ZT/th)):
    for c in range(-16,-7):
        x=(c+(r%2)*.5)*tw
        o=av.copy(); C.objects.link(o); o.location=(x-1.5*0,YP-.06,r*th+th/2); o.rotation_euler=(random.gauss(0,.01),0,random.gauss(0,.01))
# teto
caixa('teto',(6,-10,ZT+.2),(90,60,.4),simples('gesso','#F2F1EC',.9),0)
# ---- estações: bancada + lavatório + espelho de correia
def espelho(x,z,r=3.1):
    o=torno('esp_aro',[(r-.02,-.12),(r+.22,-.12),(r+.24,.10),(r+.02,.13),(r-.02,.10)],PRE,96); o.rotation_euler=(math.pi/2,0,0); o.location=(x,YP-.35,z)
    e=torno('esp',[(0,0),(r,0)],simples('espelho','#F3F6F6',.015,1),96); e.rotation_euler=(math.pi/2,0,0); e.location=(x,YP-.40,z)
    tx=simples('correia','#4A2413',.5); hz=z+r+2.2
    for s in (-1,1):
        a=math.radians(38); p=(x+s*(r+.2)*math.sin(a),YP-.35,z+(r+.2)*math.cos(a)); d=Vector((x,YP-.35,hz))-Vector(p)
        b=caixa('cor',(0,0,0),(d.length,.09,.34),tx,.03,2); b.location=(Vector(p)+Vector((x,YP-.35,hz)))/2; b.rotation_euler=(0,-math.atan2(d.z,d.x),0)
    k=torno('pino',[(0,0),(.32,0),(.32,.3),(.26,.36),(0,.36)],LA); k.rotation_euler=(math.pi/2,0,0); k.location=(x,YP-.3,hz)
def bancada(x,l=9.5):
    caixa('banc',(x,YP-2.4,8.1),(l,4.6,1.0),CARV,.06); 
    for s in(-1,1): caixa('gav',(x+s*l/4,YP-4.74,8.1),(l/2-.35,.06,.72),CARV,.03); torno('px',[(0,0),(.12,0),(.14,.2),(0,.24)],LA).matrix_world=Matrix.Translation((x+s*l/4,YP-4.76,8.1))@Matrix.Rotation(math.pi/2,4,'X')
    b=torno('lav',[(0,.1),(1.0,.1),(1.05,0),(1.2,.12),(2.1,1.1),(2.35,1.75),(2.4,1.8),(2.3,1.82),(2.05,1.2),(1.1,.35),(0,.3)],BR,96); b.location=(x-.6,YP-2.5,8.6); b.scale=(1.05,.86,1)
    tubo('torn',cotovelos([(x-.6,YP-.6,8.6),(x-.6,YP-.6,11.2),(x-.6,YP-2.1,11.2),(x-.6,YP-2.1,10.7)],.4),.13,CU)
    cores=['#17130F','#7C1D17','#C98A2B','#E9E5DA','#1D4A3A']
    for i in range(5):
        h=random.uniform(.9,1.7); r=random.uniform(.2,.3); f=torno('fr',[(0,0),(r,0),(r,h*.72),(r*.5,h*.82),(r*.5,h),(0,h)],simples(f'fr{i}',cores[i],.15,0,.6),32); f.location=(x+2.3+i*.62,YP-1.3-random.uniform(0,.8),8.6)
def lampada(x,z,y=YP-1.7):
    tubo('br',cotovelos([(x,YP,z+1.5),(x,y,z+1.5),(x,y,z+.5)],.4),.08,PRE)
    o=torno('cq',[(0,.7),(.26,.7),(.33,.55),(.33,.05),(.26,0)],PRE); o.location=(x,y,z)
    for i in range(6):
        a=i*math.pi/3; tubo('g',[(x+math.cos(a)*r,y+math.sin(a)*r,z+q) for r,q in((.3,.05),(.72,-.6),(.6,-1.25),(.24,-1.7))],.025,PRE,tipo='BEZIER')
    f=N('fil'); f.set(Emission_Color=hexlin('#FFA048'),Emission_Strength=26); b=liso(torno('bo',[(.18,0),(.2,-.15),(.38,-.55),(.42,-.84),(.33,-1.1),(.14,-1.26),(0,-1.28)],f.m)); b.location=(x,y,z)
    l=bpy.data.lights.new('b','POINT'); l.energy=700; l.color=hexlin('#FFB468')[:3]; l.shadow_soft_size=.4; q=bpy.data.objects.new('b',l); C.objects.link(q); q.location=(x,y-.6,z-.8)
def pendente(x,y,z):
    tubo('fio',[(x,y,ZT),(x,y,z+1.6)],.05,PRE)
    o=torno('abj',[(.25,1.7),(.35,1.6),(.4,1.2),(1.0,.95),(1.9,.25),(2.0,0),(1.94,0),(1.8,.25),(.95,.85),(.3,1.1)],PRE); o.location=(x,y,z)
    g=N('gl'); g.set(Emission_Color=hexlin('#FFD6A0'),Emission_Strength=14); b=torno('gb',bola(.52,.38),g.m); b.location=(x,y,z)
    l=bpy.data.lights.new('p','SPOT'); l.energy=1500; l.spot_size=2.2; l.spot_blend=.8; l.color=hexlin('#FFCE94')[:3]; l.shadow_soft_size=.6; q=bpy.data.objects.new('p',l); C.objects.link(q); q.location=(x,y,z-.2)
for x in (-9.5,3.2): espelho(x,14.6); bancada(x)
lampada(-15.6,18.2); lampada(-3.2,18.2); lampada(9.2,18.2)
# tubagem de cobre
yy=YP-.45
for li in ([(-40,yy,23.6),(9.2,yy,23.6),(9.2,yy,20.3)],[(-3.2,yy,23.6),(-3.2,yy,20.3)],[(-15.6,yy,23.6),(-15.6,yy,20.3)],[(-14.6,yy,0),(-14.6,yy,25.2),(40,yy,25.2)]): tubo('cb',cotovelos(li,.7),.17,CU)
for p in ((-22,yy,23.6),(-9,yy,23.6),(3,yy,23.6)):
    o=torno('jt',[(.2,-.22),(.27,-.22),(.27,.22),(.2,.22)],CU); o.location=p; o.rotation_euler=(0,math.pi/2,0)
# ---- cadeira de barbeiro
def cadeira(x,y,rot):
    e=bpy.data.objects.new('cad',None); C.objects.link(e); ps=[]
    def a(o): ps.append(o); return o
    a(torno('cb0',[(0,0),(3.05,0),(3.1,.12),(2.9,.3),(1.2,.62),(1.0,.8),(.95,1.2),(0,1.2)],CR,96))
    a(torno('cb1',[(0,1.1),(.72,1.1),(.72,3.4),(1.25,3.6),(1.3,4.0),(0,4.0)],BR,64))
    a(caixa('ass_base',(0,0,4.25),(4.9,4.9,.55),BR,.22,5))
    s=a(caixa('ass',(0,-.1,5.05),(4.5,4.9,1.15),COURO,.48,8))
    # encosto em gomos, inclinado
    enc=bpy.data.objects.new('enc',None); C.objects.link(enc); enc.location=(0,2.05,5.3); enc.rotation_euler=(math.radians(-13),0,0); ps.append(enc)
    for i in range(3):
        g=caixa('gomo',(0,0,1.05+i*1.72),(4.3,.95,1.68),COURO,.42,8); g.parent=enc
    cs=caixa('costas',(0,.5,2.8),(4.5,.35,5.3),BR,.16,5); cs.parent=enc
    for s_ in(-1,1): 
        t=tubo('vr',[(s_*.8,.35,5.2),(s_*.8,.35,6.6)],.12,CR); t.parent=enc
    ca=caixa('cabec',(0,.05,6.9),(2.9,.95,1.35),COURO,.42,8); ca.parent=enc
    for s_ in(-1,1):
        a(tubo('br',cotovelos([(s_*2.55,1.9,4.3),(s_*2.75,1.7,7.35),(s_*2.75,-2.3,7.35),(s_*2.55,-2.1,4.3)],.9),.2,BR))
        a(caixa('apoio',(s_*2.75,-.35,7.62),(.95,3.5,.42),COURO,.2,6))
        a(torno('disco',[(0,0),(.85,0),(.9,.1),(.8,.22),(0,.26)],CR)).matrix_world=Matrix.Translation((s_*2.42,.9,4.35))@Matrix.Rotation(s_*math.pi/2,4,'Y')
        a(tubo('pe',cotovelos([(s_*1.35,-2.3,4.2),(s_*1.35,-3.3,3.9),(s_*1.35,-4.6,1.35)],.5),.15,CR))
    a(caixa('pedal',(0,-4.75,1.35),(3.5,1.5,.2),CR,.09,4)).rotation_euler=(math.radians(24),0,0)
    for i in range(5): a(caixa('fr',(0,-5.25+i*.28,1.24+i*.125),(3.2,.09,.1),PRE,.03)).rotation_euler=(math.radians(24),0,0)
    a(tubo('alav',cotovelos([(.9,0,3.2),(2.9,-.3,3.2),(3.5,-.3,4.5)],.4),.1,CR))
    for p in ps: p.parent=e
    e.location=(x,y,0); e.rotation_euler=(0,0,math.radians(rot)); return e
cadeira(-9.2,.6,-30); cadeira(4.0,.8,27)
# ---- móvel branco com livros, coruja de loiça e máquina de escrever
MX,MY,ML,MP=13.4,7.6,5.6,4.4
bm=simples('movel','#F4F4EF',.35)
def prat(z0,z1,e=.22):
    for s in(-1,1): caixa('mv',(MX+s*(ML/2-e/2),MY,(z0+z1)/2),(e,MP,z1-z0),bm,.03)
alt=[1.0,4.6,8.2,11.8,15.4,19.0]
for z in alt: caixa('mp',(MX,MY,z),(ML-.1,MP-.06,.22),bm,.03)
prat(.9,19.16); caixa('mf',(MX,MY+MP/2-.05,10),(ML,.1,18.2),bm,0); caixa('mbase',(MX,MY,.45),(ML-.3,MP-.3,.9),PRE,.02)
cores=['#B3231B','#173F8A','#D9971B','#E9E7DE','#D4552A','#1B1D1C','#6B2A20','#4F6B57','#7A4A24','#C9BFA8','#33475B','#23423A','#8C7A5C','#8F1F3B','#2E6F73']
pg=simples('pag','#E9DDC0',.9); mats=[simples(f'lv{i}',c,.6) for i,c in enumerate(cores)]; frisos=[simples('fr_o','#D9B25F',.35,.4),simples('fr_b','#EDE6D6',.6)]
def fila(x0,x1,z,y,hm=2.6,deita=True):
    x=x0
    while x<x1-.3:
        w=random.uniform(.26,.58); h=random.uniform(hm*.76,hm); 
        if x+w>x1: break
        m=random.choice(mats); caixa('lv',(x+w/2,y,z+h/2),(w-.015,2.0,h),m,.05,3); fz=random.choice(frisos)
        for q in ((.14,.2) if random.random()<.5 else (.12,.84,.88)): caixa('fz',(x+w/2,y-1.005,z+h*q),(w-.03,.012,.05),fz,0)
        if random.random()<.6: caixa('tt',(x+w/2,y-1.005,z+h*.52),(w*.34,.012,h*.42),fz,0)
        x+=w
fila(MX-ML/2+.3,MX+ML/2-.3,4.71,MY-.9); fila(MX-ML/2+.3,MX+ML/2-.3,8.31,MY-.9); fila(MX-ML/2+.3,MX+.4,15.51,MY-.9,2.5); fila(MX-ML/2+.3,MX+ML/2-1.6,1.11,MY-.9,2.9)
# máquina de escrever
mq=simples('mq','#1E5A44',.22,.1,.6); zq=11.92
caixa('mq1',(MX,MY-1.0,zq+.45),(3.4,2.4,.8),mq,.25,6); caixa('mq2',(MX,MY-.35,zq+1.15),(3.0,1.2,.9),mq,.3,6)
r=torno('rolo',[(0,-1.75),(.12,-1.75),(.12,-1.6),(.28,-1.6),(.28,1.6),(.12,1.6),(.12,1.75),(0,1.75)],PRE); r.rotation_euler=(0,math.pi/2,0); r.location=(MX,MY-.3,zq+1.85)
caixa('folha',(MX,MY-.12,zq+2.45),(2.0,.03,1.5),simples('papel','#FBF8EF',.8),0).rotation_euler=(math.radians(-14),0,0)
for a_ in range(3):
    for b_ in range(9): k=torno('tc',[(0,0),(.12,0),(.13,.05),(.1,.08),(0,.08)],BR if (a_+b_)%7 else CR,20); k.location=(MX-1.24+b_*.3+a_*.08,MY-2.35+a_*.3,zq+.5+a_*.12)
# coruja de loiça (simplificada)
co=simples('coruja','#F6F4EC',.2,0,.6); ox,oy,oz=MX+1.5,MY-1.0,15.51
k=torno('cj',[(0,0),(.55,0),(.72,.25),(.82,.8),(.74,1.3),(.6,1.5),(.68,1.75),(.62,2.05),(.4,2.25),(0,2.3)],co,48); k.location=(ox,oy,oz); liso(k)
for s in(-1,1):
    e_=torno('ol',[(0,.08),(.1,.07),(.12,0)],simples('ol','#E8A81C',.1,0,1),24); e_.rotation_euler=(math.pi/2,0,s*.35); e_.location=(ox+s*.24,oy-.6,oz+1.82)
    e_=torno('ol2',[(0,.13),(.05,.12),(.06,0)],PRE,24); e_.rotation_euler=(math.pi/2,0,s*.35); e_.location=(ox+s*.24,oy-.6,oz+1.82)
    b=torno('as',[(0,0),(.2,.3),(.26,.8),(.18,1.2),(0,1.4)],co,24); liso(b); b.location=(ox+s*.68,oy-.1,oz+.15); b.scale=(.6,1.3,1)
b=torno('bico',[(0,0),(.08,.12),(.1,.24),(0,.26)],PRE,16); b.location=(ox,oy-.68,oz+1.5)
# ---- arcade
AX,AY,RA=20.6,4.6,-24
def arcade():
    e=bpy.data.objects.new('arc',None); C.objects.link(e); ps=[]; lw=5.6
    pf=[(3.0,0),(-2.6,0),(-2.6,7.2),(-3.5,7.9),(-3.3,8.7),(-1.5,9.5),(-.7,14.0),(-2.4,15.0),(-2.4,17.0),(3.0,17.0)]
    lat=N('lateral'); lat.set(Roughness=.25,Coat_Weight=.5); tc=lat.n('ShaderNodeTexCoord'); mp=lat.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.55,.55,.55); mp.inputs['Rotation'].default_value=(.6,0,.3); lat.l(tc,'Object',mp,'Vector')
    v=lat.n('ShaderNodeTexVoronoi',distance='MANHATTAN'); v.inputs['Scale'].default_value=1.5; lat.l(mp,'Vector',v,'Vector'); sp=lat.n('ShaderNodeSeparateColor'); lat.l(v,'Color',sp,'Color')
    rp=lat.rampa(sp,'Red',[(0,hexlin('#C21F17')),(.2,hexlin('#F0B321')),(.4,hexlin('#1C4FA8')),(.6,hexlin('#F2EFE6')),(.72,hexlin('#0E8A5B')),(.86,hexlin('#111111'))]); rp.color_ramp.interpolation='CONSTANT'; lat.l(rp,'Color',lat.b,'Base Color')
    for s in(-1,1):
        n=len(pf); th=.3; vs=[(s*lw/2-s*k_*th,y,z) for k_ in(0,1) for y,z in pf]; fs=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        o=malha('lat',vs,fs,lat.m); b=o.modifiers.new('b','BEVEL'); b.width=.06; b.segments=3; ps.append(o)
    inn=lw-.6
    def painel(p,q,mat,rec=.12,esp=.1):
        (y0,z0),(y1,z1)=p,q; L=math.hypot(y1-y0,z1-z0); an=math.atan2(z1-z0,y1-y0); o=caixa('pn',(0,(y0+y1)/2+rec*math.sin(an),(z0+z1)/2-rec*math.cos(an)*0),(inn,L,esp),mat,.02); o.rotation_euler=(an,0,0); ps.append(o); return o
    painel(pf[1],pf[2],lat.m); painel(pf[2],pf[3],PRE); painel(pf[3],pf[4],PRE); painel(pf[4],pf[5],lat.m,.0); painel(pf[7],pf[8],PRE); painel(pf[6],pf[7],PRE)
    ps.append(caixa('tp',(0,.3,16.95),(inn,5.4,.15),PRE,.02)); ps.append(caixa('cst',(0,2.9,8.5),(inn,.15,17),PRE,.02))
    ps.append(caixa('moldura',(0,-.75,11.8),(inn,.2,4.6),PRE,.03)); ps[-1].rotation_euler=(math.radians(-10),0,0)
    # ecrã: página de livro em pixéis
    ec=N('ecra'); tc=ec.n('ShaderNodeTexCoord'); ck=ec.n('ShaderNodeTexBrick'); ck.inputs['Color1'].default_value=hexlin('#3BE08F'); ck.inputs['Color2'].default_value=hexlin('#0C5C3A'); ck.inputs['Mortar'].default_value=hexlin('#04150E'); ck.inputs['Scale'].default_value=1.7; ck.inputs['Mortar Size'].default_value=.055; ck.inputs['Brick Width'].default_value=.55; ck.inputs['Row Height'].default_value=.3
    mp=ec.n('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0); ec.l(tc,'Object',mp,'Vector'); ec.l(mp,'Vector',ck,'Vector'); ec.l(ck,'Color',ec.b,'Emission Color'); ec.set(Base_Color=(0,0,0,1),Emission_Strength=.22,Roughness=.05,Coat_Weight=1)
    o=caixa('ecra',(0,-.92,11.85),(4.1,.1,3.3),ec.m,.04); o.rotation_euler=(math.radians(-10),0,0); ps.append(o)
    for txt,zz,sz in (('INSIRA',12.65,.82),('UM LIVRO',11.75,.72),('1 JOGADOR',10.75,.36)):
        ct=bpy.data.curves.new('te','FONT'); ct.body=txt; ct.align_x='CENTER'; ct.align_y='CENTER'; ct.size=sz; ct.extrude=.01
        try: ct.font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Courier New Bold.ttf')
        except Exception as ex: print('fonte',ex)
        g=N('txe'); g.set(Base_Color=(0,0,0,1),Emission_Color=hexlin('#7CFFB8' if sz>.5 else '#F7D46B'),Emission_Strength=3); ct.materials.append(g.m)
        q=bpy.data.objects.new('te',ct); C.objects.link(q); q.rotation_euler=(math.radians(80),0,0); q.location=(0,-1.03+(zz-11.85)*math.tan(math.radians(10)),zz); ps.append(q)
    mq=N('marq'); mq.set(Base_Color=hexlin('#F7D46B'),Emission_Color=hexlin('#FFB72E'),Emission_Strength=1.5); ps.append(caixa('marq',(0,-2.52,16.0),(inn-.2,.1,1.55),mq.m,.04))
    cu_=bpy.data.curves.new('tx','FONT'); cu_.body='BARBAIROS'; cu_.align_x='CENTER'; cu_.align_y='CENTER'; cu_.size=.8; cu_.extrude=.02
    try: cu_.font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Rockwell.ttc')
    except Exception as ex: print('fonte',ex)
    t=bpy.data.objects.new('tx',cu_); C.objects.link(t); cu_.materials.append(simples('txm','#7A120D',.4)); t.rotation_euler=(math.pi/2,0,0); t.location=(0,-2.6,15.98); ps.append(t)
    for s in(-1,1):
        x=s*1.25-.55; ps.append(torno('jb',[(0,0),(.3,0),(.3,.05),(.08,.08),(.07,.75),(.0,.75)],PRE)); ps[-1].location=(x,-2.7,8.95); ps[-1].rotation_euler=(math.radians(24),0,0)
        ps.append(torno('jj',bola(.22),simples('bola','#D31F17',.1,0,1),32)); ps[-1].location=(x,-3.05,9.75)
        for i in range(6):
            q=torno('bt',[(0,.14),(.13,.13),(.17,.06),(.18,0)],simples(f'bt{i}{s}',['#D31F17','#F0B321','#1C4FA8','#F2EFE6','#0E8A5B','#D31F17'][i],.15,0,1),24); q.location=(x+.62+(i%3)*.42,-2.95+(i//3)*.5,8.85+(i//3)*.22); q.rotation_euler=(math.radians(24),0,0); ps.append(q)
    for p in ps: p.parent=e
    e.location=(AX,AY,0); e.rotation_euler=(0,0,math.radians(RA)); return e
arcade()
# ---- vassoura voadora suspensa
def vassoura():
    e=bpy.data.objects.new('vas',None); C.objects.link(e); ps=[]
    mc=carvalho('cabo_v',('#2E1609','#4A2612','#6B3B1E'),(.4,3,3),(1.2,20,20),.3)
    P=[Vector(p) for p in((-2.5,0,0),(1,0,.25),(4.5,0,-.55),(7.5,0,-.75),(10.2,0,-1.7))]; ps.append(tubo('cabo',P,.24,mc,tipo='BEZIER'))
    pm=[simples(f'palha{i}',c,.75) for i,c in enumerate(('#3B1D0E','#55301A','#2A140A','#6A4124'))]
    for i in range(520):
        a=random.uniform(0,2*math.pi); r=math.sqrt(random.random()); q=Vector((0,math.cos(a),math.sin(a))); L=random.uniform(6.6,8.0)-r*1.1
        pts=[Vector((-2.0,0,0))+q*.26*r,Vector((-3.4,0,-.02))+q*.85*r,Vector((-5.2,0,-.05))+q*1.05*r,Vector((-2.2-L,0,-.1))+q*(.30*r+random.uniform(0,.12))]
        ps.append(tubo('pl',pts,random.uniform(.028,.05),random.choice(pm),tipo='BEZIER',res=1))
    for k in range(3):
        o=torno('ab',[(.36,-.13),(.43,-.1),(.43,.1),(.36,.13)],LA); o.rotation_euler=(0,math.pi/2,0); o.location=(-2.05+k*.38,0,.02+k*.02); ps.append(o)
    for s in(-1,1): ps.append(tubo('es',[(-1.2,s*.2,-.2),(-1.5,s*.7,-1.6),(-2.2,s*.75,-2.7),(-1.2,s*.75,-3.0)],.09,LA,tipo='BEZIER'))
    for x in(-4.2,6.0): ps.append(tubo('fio',[(x,0,.6 if x<0 else -.4),(x,0,8)],.018,simples('nylon','#BFC4C2',.3)))
    for p in ps: p.parent=e
    e.location=(3.0,1.5,20.9); e.rotation_euler=(math.radians(4),math.radians(3),math.radians(-9)); return e
vassoura()
# ---- flâmulas (cores da loja, sem brasões)
def flamula(x,z,c1,c2,h=7,w=2.6):
    n=10; vs=[];fs=[]
    for j in range(n+1):
        zz=-h*j/n; 
        for i in range(5):
            u=i/4-.5; corte=max(0,(j-(n-2))/2)*(1-abs(u)*2)*-1.1*0
            vs.append((u*w,-.06*math.sin(j*.9+i*.8),zz+(1.1*(1-abs(u)*2) if j==n else 0)))
    for j in range(n):
        for i in range(4): k=j*5+i; fs.append((k,k+1,k+6,k+5))
    m=N('fl'); tc=m.n('ShaderNodeTexCoord'); ck=m.n('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value=1/ (w/4)*1.0; ck.inputs['Color1'].default_value=hexlin(c1); ck.inputs['Color2'].default_value=hexlin(c2); mp=m.n('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,math.pi/4,0); mp.inputs['Location'].default_value=(0,.5,0); m.l(tc,'Object',mp,'Vector'); m.l(mp,'Vector',ck,'Vector'); m.l(ck,'Color',m.b,'Base Color'); m.set(Roughness=.85,Sheen_Weight=.3)
    o=malha('flam',vs,fs,m.m,True); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.05; ss=o.modifiers.new('u','SUBSURF'); ss.render_levels=2; o.location=(x,YP-.4,z)
    t=torno('vf',[(0,-w/2-.25),(.09,-w/2-.25),(.09,w/2+.25),(0,w/2+.25)],LA,20); t.rotation_euler=(0,math.pi/2,0); t.location=(x,YP-.4,z)
flamula(-17.9,21.6,'#173F8A','#0F2A5E'); flamula(-3.2,16.6,'#A31C16','#C98A2B',5.6,2.2)
# ---- plantas
def planta(x,y,h,n=26,esc=1):
    v=torno('vaso',[(0,0),(.95*esc,0),(1.25*esc,1.9*esc),(1.32*esc,1.95*esc),(1.2*esc,2.0*esc),(1.1*esc,1.7*esc),(0,1.7*esc)],BR); v.location=(x,y,0)
    fm=[]
    for i,c in enumerate(('#1E5B33','#2F7A3F','#17452A')): m=N('folha'); m.set(Base_Color=hexlin(c),Roughness=.32,Subsurface_Weight=.15,Subsurface_Scale=.05); fm.append(m.m)
    for i in range(n):
        a=random.uniform(0,2*math.pi); hh=random.uniform(.45,1)*h; ab=random.uniform(.5,2.2)*esc; b0=Vector((x,y,1.7*esc)); top=b0+Vector((math.cos(a)*ab,math.sin(a)*ab,hh))
        tubo('cl',[b0,b0.lerp(top,.5)+Vector((0,0,hh*.12)),top],.035,fm[2],tipo='BEZIER',res=2)
        L=random.uniform(1.3,2.1)*esc; la=L*.36; vs=[];fs=[]; m_=9
        for j in range(m_):
            t=j/(m_-1); ww=la*math.sin(math.pi*min(1,t**.75))+.005; dz=-.45*L*t*t
            for s in(-1,0,1): vs.append((t*L,s*ww,dz+(.14*ww if s else 0)))
        for j in range(m_-1):
            for s in(0,1): k=j*3+s; fs.append((k,k+1,k+4,k+3))
        o=malha('fo',vs,fs,random.choice(fm),True); o.location=top; o.rotation_euler=(random.uniform(-.4,.4),random.uniform(-.7,.25),a+random.uniform(-.5,.5)); u=o.modifiers.new('u','SUBSURF'); u.render_levels=1
planta(-3.4,8.6,8.2,30,1.0); planta(25.6,8.8,9.5,40,1.2)
pendente(-9.5,3.0,20.2); pendente(16.5,2,21.2)
# ---- varanda / janela à direita, sol de fim de tarde
hd='/Users/pydentech/Documents/Jogos-AI/assets_src/downloads/qwantani_sunset_puresky/qwantani_sunset_puresky_4k.hdr'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=hexlin('#DCE8EE'); w.node_tree.nodes['Background'].inputs[1].default_value=.55
sol=bpy.data.lights.new('sol','SUN'); sol.energy=8; sol.angle=.012; sol.color=hexlin('#FFD9A8')[:3]; so=bpy.data.objects.new('sol',sol); C.objects.link(so); so.rotation_euler=(Vector((-1.0,.62,-.62))).to_track_quat('-Z','Y').to_euler()
# caixilhos que projetam sombra de janela
XJ=38
for y0 in (-30,-20,-10,0,10): caixa('cx',(XJ,y0,12),(.5,.7,30),bm,.05)
for z0 in (.5,13.5,24): caixa('cz',(XJ,-10,z0),(.5,42,.8 if z0<24 else 5),bm,.05)
caixa('par_e',(-33,-10,13),(.4,60,28),simples('pe','#ECEDE8',.8),0)
# porta de varanda na parede do fundo
def varanda(x,l=8.4,z0=.9,z1=21.5):
    ceu=N('ceu'); tc=ceu.n('ShaderNodeTexCoord'); sx=ceu.n('ShaderNodeSeparateXYZ'); ceu.l(tc,'Generated',sx,'Vector'); rp=ceu.rampa(sx,'Z',[(0,hexlin('#F6D9A8')),(.45,hexlin('#F3E6CC')),(1,hexlin('#A9CBE0'))]); ceu.l(rp,'Color',ceu.b,'Emission Color'); ceu.set(Base_Color=(0,0,0,1),Emission_Strength=1.35)
    caixa('ceu',(x,YP-.12,(z0+z1)/2),(l,.05,z1-z0),ceu.m,0)
    vf=[simples('fo1','#3E7A46',.6),simples('fo2','#2B5B38',.6)]
    for i in range(90):
        o=torno('mt',[(0,-.5),(.42,-.2),(.5,.1),(.3,.4),(0,.5)],vf[i%2],8); q=random.random(); o.location=(x+random.uniform(-l/2+.6,l/2-.6),YP-.3,z0+random.uniform(.2,4.6)*q+.3); o.scale=(random.uniform(.6,1.3),.12,random.uniform(.8,1.8)); o.rotation_euler=(0,random.uniform(-.8,.8),0)
    for i in range(13): caixa('gd',(x-l/2+i*l/12,YP-.42,z0+3),(.09,.06,6),PRE,0)
    caixa('gd',(x,YP-.45,z0+6),(l,.16,.22),PRE,.03)
    for q in (-l/2,0,l/2): caixa('cv',(x+q,YP-.6,(z0+z1)/2),(.55 if q else .5,.5,z1-z0+.62),bm,.05)
    for q in (z0,z1,z1-5.2): caixa('ch',(x,YP-.6,q),(l+.44,.44,.55),bm,.05)
    for s_ in(-1,1): torno('px',[(0,0),(.16,0),(.18,.3),(0,.36)],LA).matrix_world=Matrix.Translation((x+s_*.55,YP-.85,9.6))@Matrix.Rotation(math.pi/2,4,'X')
varanda(30.2)
# o que os espelhos veem: uma estante cheia do outro lado da sala (só para reflexos)
refl=[]
def rf(o): o.visible_camera=False; o.visible_diffuse=False; o.visible_shadow=False; o.visible_transmission=False; refl.append(o); return o
def em(c,k): m=N('rf'); m.set(Base_Color=(0,0,0,1),Emission_Color=hexlin(c),Emission_Strength=k); return m.m
rf(caixa('rfp',(-10,-50,14),(70,.2,34),em('#1D4F3B',.55),0)); ml=[em(c,.6) for c in cores]; mb=em('#D9D6CB',.75)
for z in range(0,8):
    zz=5+z*3.4; rf(caixa('rfs',(-10,-48.4,zz),(62,2.6,.3),mb,0)); x=-40
    while x<20:
        wd=random.uniform(.5,1.05)
        if random.random()<.93: h=random.uniform(2,2.9); rf(caixa('rfl',(x+wd/2,-48.6,zz+.15+h/2),(wd-.04,2,h),random.choice(ml),0))
        x+=wd
for x in (8,): 
    l=torno('rfb',[(0,-.9),(.7,-.6),(.9,0),(.6,.7),(0,.9)],em('#FFC477',9),24); l.location=(x,-44,19.5); rf(l)
A=area('jan',(35,-12,13),(0,4,8),18,7000,'#FFF3E2',22); A.visible_glossy=False; A.visible_camera=False
B=area('fr',(-4,-30,18),(0,6,8),20,3800,'#EAF2F6',12); B.visible_glossy=False; B.visible_camera=False
cam=camara((4.4,-41,13),(4.4,8,13),34); cam.data.sensor_fit='HORIZONTAL'; cam.data.angle=math.radians(57); cam.data.shift_y=-.062
sc.view_settings.exposure=.0
bpy.context.view_layer.update()
pts={'vassoura':(-1.5,1.5,20.9),'xadrez':(-2.6,2,0),'cadeira':(4,-1,7),'livros':(MX,MY-2,9.6),'arcade':(AX-.5,AY-3,5),'maquina':(MX,MY-2,12.9),'espelho':(-9.5,YP-1,14.6),'luz':(29.6,YP-1,15.5)}
os.makedirs(AQUI+'/out',exist_ok=True)
json.dump({k:[round(wcv(sc,cam,Vector(p)).x,4),round(1-wcv(sc,cam,Vector(p)).y,4)] for k,p in pts.items()},open(AQUI+'/out/meta_casa.json','w'))
sc.render.filepath=AQUI+('/out/teste_casa.png' if T else '/out/casa.png'); bpy.ops.render.render(write_still=True)
