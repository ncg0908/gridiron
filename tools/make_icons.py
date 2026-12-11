# Make the app icons (home-screen icon, browser tab icon, install manifest) from the league logo, put them into
# src/assets/app-icons.html and record them in tools/icons.json. Run from anywhere: python3 tools/make_icons.py, then tools/build.py
import base64,io,json,os,re
from PIL import Image,ImageDraw,ImageFilter
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
logo=Image.open(os.path.join(root,'logos','special','cut','GFL.webp')).convert('RGBA')
def icon(n,q=False):
    S=n*4   # draw large, then shrink, for smooth edges
    bg=Image.new('RGBA',(S,S),(14,22,38,255))
    glow=Image.new('L',(S,S),0);ImageDraw.Draw(glow).ellipse((S*.12,S*.08,S*.88,S*.84),fill=255)
    glow=glow.filter(ImageFilter.GaussianBlur(S*.14))
    bg=Image.composite(Image.new('RGBA',(S,S),(34,56,96,255)),bg,glow)
    L=logo.copy();k=S*.86/max(L.size);L=L.resize((round(L.width*k),round(L.height*k)),Image.LANCZOS)
    sh=Image.new('RGBA',L.size,(0,0,0,0));sh.putalpha(L.getchannel('A').point(lambda a:a*.55));sh=sh.filter(ImageFilter.GaussianBlur(S*.02))
    x,y=(S-L.width)//2,(S-L.height)//2
    bg.alpha_composite(sh,(x,y+round(S*.015)));bg.alpha_composite(L,(x,y))
    im=bg.resize((n,n),Image.LANCZOS).convert('RGB')
    if q:im=im.quantize(256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.FLOYDSTEINBERG)   # the big one: a 256-colour palette halves its size and looks the same
    b=io.BytesIO();im.save(b,'PNG',optimize=True);return base64.b64encode(b.getvalue()).decode()
p=os.path.join(root,'src','assets','app-icons.html');s=open(p,encoding='utf-8',newline='').read()
i180,i96,i192,i512=icon(180),icon(96),icon(192),icon(512,True)
def sub(rx,val):
    global s;m=re.search(rx,s);assert m;s=s[:m.start(1)]+val+s[m.end(1):];return val
d1=sub(r'<link rel="apple-touch-icon" href="data:image/png;base64,([^"]+)"',i180)
d2=sub(r'<link rel="icon" type="image/png" href="data:image/png;base64,([^"]+)"',i96)
m=re.search(r'<link rel="manifest" href="data:application/manifest\+json;base64,([^"]+)"',s);man=json.loads(base64.b64decode(m.group(1)))
man['icons']=[{'src':'data:image/png;base64,'+i192,'sizes':'192x192','type':'image/png'},{'src':'data:image/png;base64,'+i512,'sizes':'512x512','type':'image/png','purpose':'any'}]
d3=sub(r'<link rel="manifest" href="data:application/manifest\+json;base64,([^"]+)"',base64.b64encode(json.dumps(man).encode()).decode())
open(p,'w',encoding='utf-8',newline='').write(s)
json.dump({'ICON_DATA_1':d1,'ICON_DATA_2':d2,'ICON_DATA_3':d3},open(os.path.join(root,'tools','icons.json'),'w'))
print('icons updated')
