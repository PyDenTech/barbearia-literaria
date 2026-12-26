import json,sys,html
d=json.load(open('livros.json'));CW,CH=d['cell'];U=560
# R = tinta, G = etiqueta. Fundo preto. Texto lê de baixo para cima, como nas lombadas portuguesas.
o=[f'''<meta charset=utf8><link rel=stylesheet href="https://fonts.bunny.net/css?family=grenze:500,600,700"><style>
*{{box-sizing:border-box}}body{{margin:0;background:#000;width:{CW*d['cols']}px;height:{CH*2}px;position:relative;font-family:Grenze;color:#f00}}
.c{{position:absolute;overflow:hidden}} .v{{position:absolute;left:50%;top:50%;white-space:nowrap;transform:translate(-50%,-50%) rotate(-90deg);line-height:.8}}
.r{{position:absolute;left:0;right:0;background:#f00}} .lab{{position:absolute;left:0;right:0;background:#0f0}}</style>''']
for i,b in enumerate(d['books']):
  x=(i%d['cols'])*CW;y=(i//d['cols'])*CH;s=b['style'];t=html.escape(b['t'])
  # a célula é esticada para w x h: compensar proporção
  asp=(b['w']*1.12/CW)/(b['h']/CH); W=CW*asp
  inner=''
  def rule(top,h,sty=''): return f'<div class=r style="top:{top}px;height:{h}px;{sty}"></div>'
  if s=='big':
    fs=min(W*0.80,(CH*0.62)/(max(len(b['t']),4)*0.40)); inner+=f'<div class=v style="font-size:{fs:.0f}px;font-weight:600;letter-spacing:-.01em">{t}</div>'
    for p in (70,CH-84): inner+=rule(p,14)
    for p in (104,CH-108): inner+=rule(p,4)
  elif s=='check':
    fs=min(W*0.66,(CH-4*W/6-150)/(len(b['t'])*.40)); inner+=f'<div class=v style="font-size:{fs:.0f}px;font-weight:600">{t}</div>'
    q=W/6
    for r in range(2):
      for c in range(6):
        if (r+c)%2==0:
          for base in (54,CH-54-2*q): inner+=f'<div class=r style="left:{c*q}px;right:auto;width:{q+.5}px;top:{base+r*q}px;height:{q+.5}px"></div>'
  elif s=='mid':
    fs=min(W*0.52,CH*.68/(len(b['t'])*.42)); inner+=f'<div class=v style="font-size:{fs:.0f}px;font-weight:600">{t}</div>'
    for p in (60,80,CH-64,CH-84): inner+=rule(p,5)
    q=W*.34
    for cy in (150,CH-150): inner+=f'<div style="position:absolute;left:{W/2-q/2}px;top:{cy-q/2}px;width:{q}px;height:{q}px;border:6px solid #f00;transform:rotate(45deg)"></div>'
  elif s=='small':
    fs=min(W*0.5,CH*.7/(len(b['t'])*.38)); inner+=f'<div class=v style="font-size:{fs:.0f}px;font-weight:500">{t}</div>'
    for p in (90,CH-94): inner+=rule(p,5)
  elif s=='label':
    lh=CH*.70; inner+=f'<div class=lab style="top:{(CH-lh)/2}px;height:{lh}px"></div>'
    fs=min(W*0.50,lh*.88/(len(b['t'])*.38)); inner+=f'<div class=v style="font-size:{fs:.0f}px;font-weight:600">{t}</div>'
    for p in ((CH-lh)/2+12,(CH+lh)/2-16,70,CH-74): inner+=rule(p,5)
  elif s=='bands':
    for k in range(6):
      if t and k==2: continue
      p=100+k*(CH-200)/5; inner+=rule(p-22,4)+rule(p+20,4)
    if t:
      inner+=f'<div class=lab style="top:{100+(CH-200)/5+34}px;height:{(CH-200)*3/5-68}px;opacity:0"></div>'
      # título entre nervos, em linhas horizontais
      parts=['Dom','Quixote','de la','Mecha']; seg=(CH-200)/5*1.0
      inner+=f'<div style="position:absolute;left:0;right:0;top:{100+seg}px;height:{2*seg}px;display:grid;place-content:center;text-align:center;font-size:{W*.30:.0f}px;font-weight:700;line-height:.95">'+'<br>'.join(parts)+'</div>'
  elif s=='rules':
    for p in (80,96,300,316,CH-300,CH-316,CH-80,CH-96): inner+=rule(p,5)
    q=W*.3; inner+=f'<div style="position:absolute;left:{W/2-q/2}px;top:{CH/2-q/2}px;width:{q}px;height:{q}px;background:#f00;transform:rotate(45deg)"></div>'
  o.append(f'<div class=c style="left:{x}px;top:{y}px;width:{W:.1f}px;height:{CH}px;transform-origin:0 0;transform:scaleX({1/asp:.4f})">{inner}</div>')
open('atlas.html','w').write(''.join(o))
