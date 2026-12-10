# Make a smaller copy for AI editors with small upload limits: swaps the three app-icon images for ICON_DATA_1/2/3.
# python3 tools/make_editor_copy.py  ->  gridiron_for_editing.html (not committed)
import os,json
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(os.path.join(root,'src','gridiron_base.html'),encoding='utf-8').read()
for k,v in json.load(open(os.path.join(root,'tools','icons.json'))).items():
    assert s.count(v)==1; s=s.replace(v,k)
s=s.replace('<head>','<head>\n<!-- NOTE FOR EDITORS: LOGO_DATA and ICON_DATA_1, ICON_DATA_2, ICON_DATA_3 are placeholders for image data that is added back after editing (the file is too large with them). Leave them exactly as they are. -->',1)
open(os.path.join(root,'gridiron_for_editing.html'),'w',encoding='utf-8').write(s)
print('wrote gridiron_for_editing.html')
