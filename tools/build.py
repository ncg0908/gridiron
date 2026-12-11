# Build index.html, the single file that is the game, from the source files in src/:
#   src/page.html          the page itself, with <!--@include path--> lines where each part goes
#   src/styles/*.css       the look              src/assets/       app icons
#   src/js/core|sim|ratings|stories|field|ui/*.js   the game's code, by area
# Parts are put in exactly where their include line stands (the include line and its line break are replaced
# by the file, byte for byte), so the order in page.html is the order the code runs in. The 37 team logos from
# logos/ are then added where the LOGO_DATA line is.
# Run from anywhere: python3 tools/build.py   (an optional argument writes somewhere else, for checks)
# The whole page must come out the same as before the code was split up: tests/suites/load.js checks the build.
import base64,os,json,re,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INC=re.compile(r'<!--@include ([\w./-]+)-->\n')
# For the one-file editor copy (tools/make_editor_copy.py), each part can be wrapped in marker lines that say
# which file it came from, written as a comment in the part's own language, so tools/apply_editor_copy.py can put
# an edited copy back into src/.
MARK={'.js':('//@@part {}\n','//@@end\n'),'.css':('/*@@part {}*/\n','/*@@end*/\n'),'.html':('<!--@@part {}-->\n','<!--@@end-->\n')}
def assemble(root=root,marks=False):
    """the whole page from src/, without the team logos"""
    srcdir=os.path.join(root,'src');used=[]
    def part(m):
        p=m.group(1);used.append(p)
        body=open(os.path.join(srcdir,p),encoding='utf-8',newline='').read()
        if not marks:return body
        a,b=MARK[os.path.splitext(p)[1]];assert body.endswith('\n'),p+' must end with a line break'
        return a.format(p)+body+b
    page=INC.sub(part,open(os.path.join(srcdir,'page.html'),encoding='utf-8',newline='').read())
    assert '<!--@include' not in page,'an include line is malformed (each must end its line)'
    on_disk=sorted(os.path.relpath(os.path.join(d,f),srcdir) for d,_,fs in os.walk(srcdir) for f in fs if f!='page.html' and not f.startswith('.'))
    missing=sorted(set(on_disk)-set(used))
    assert not missing,'files in src/ that page.html does not include: '+', '.join(missing)
    return page
def logos(root=root):
    m={}
    for d,pre in (('logos/cut/',''),('logos/special/cut/','_')):
        for f in sorted(os.listdir(os.path.join(root,d))):
            if f.endswith('.webp'):m[pre+f[:3]]='data:image/webp;base64,'+base64.b64encode(open(os.path.join(root,d,f),'rb').read()).decode()
    assert len(m)==37,len(m)
    return m
PH='const TEAM_LOGO_SRC={/*LOGO_DATA: images are added back in after editing; leave this line as is*/};'
def build(root=root):
    src=assemble(root);assert src.count(PH)==1
    return src.replace(PH,'const TEAM_LOGO_SRC='+json.dumps(logos(root),separators=(',',':'))+';')
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(root,'index.html')
    open(out,'w',encoding='utf-8',newline='').write(build())
    print('wrote',os.path.relpath(out,root))
