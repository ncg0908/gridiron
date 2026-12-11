# Put an edited editor copy (from tools/make_editor_copy.py) back into src/: each marked part goes back to its file,
# and everything outside the parts goes back to src/page.html. Then run python3 tools/build.py.
# python3 tools/apply_editor_copy.py gridiron_for_editing.html
import os,re,json,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(root,'tools'));import build
s=open(sys.argv[1],encoding='utf-8',newline='').read()
s=re.sub(r'<head>\n<!-- NOTE FOR EDITORS:[^\n]*-->','<head>',s,count=1)
for k,v in json.load(open(os.path.join(root,'tools','icons.json'))).items():
    assert s.count(k)==1,k+' is missing or repeated'; s=s.replace(k,v)
starts={a.split('{}')[0]:(a,b) for a,b in build.MARK.values()}
rx=re.compile(r'(//@@part |/\*@@part |<!--@@part )([\w./-]+)(\*/|-->)?\n')
page=[];pos=0;n=0
while True:
    m=rx.search(s,pos)
    if not m:break
    path=m.group(2);a,b=build.MARK[os.path.splitext(path)[1]]
    assert m.group(0)==a.format(path),'marker line changed: '+m.group(0)
    e=s.find(b,m.end());assert e>=0,'no end marker for '+path
    page.append(s[pos:m.start()]+'<!--@include %s-->\n'%path)
    open(os.path.join(root,'src',path),'w',encoding='utf-8',newline='').write(s[m.end():e]);n+=1
    pos=e+len(b)
page.append(s[pos:])
assert '@@part' not in s[pos:] and '@@end' not in ''.join(page),'a marker line was changed or moved'
open(os.path.join(root,'src','page.html'),'w',encoding='utf-8',newline='').write(''.join(page))
build.assemble(root)   # checks every file in src/ is still used
print('put',n,'parts back into src/; now run python3 tools/build.py')
