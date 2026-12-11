# Build index.html: put the 37 logo images into src/gridiron_base.html (which holds the LOGO_DATA placeholder).
# Run from anywhere: python3 tools/build.py   (an optional argument writes somewhere else, for checks)
import base64,os,json,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(root,'src','gridiron_base.html'),encoding='utf-8').read()
m={}
for d,pre in (('logos/cut/',''),('logos/special/cut/','_')):
    for f in sorted(os.listdir(os.path.join(root,d))):
        if f.endswith('.webp'):m[pre+f[:3]]='data:image/webp;base64,'+base64.b64encode(open(os.path.join(root,d,f),'rb').read()).decode()
assert len(m)==37,len(m)
ph='const TEAM_LOGO_SRC={/*LOGO_DATA: images are added back in after editing; leave this line as is*/};'
assert src.count(ph)==1
out=sys.argv[1] if len(sys.argv)>1 else os.path.join(root,'index.html')
open(out,'w',encoding='utf-8').write(src.replace(ph,'const TEAM_LOGO_SRC='+json.dumps(m,separators=(',',':'))+';'))
print('wrote',os.path.relpath(out,root))
