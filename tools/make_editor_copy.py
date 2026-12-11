# Make a smaller one-file copy for AI editors with small upload limits: the whole page from src/, with the three
# app-icon images swapped for ICON_DATA_1/2/3 and each part marked with the src/ file it came from.
# python3 tools/make_editor_copy.py  ->  gridiron_for_editing.html (not committed)
# After editing it, put the changes back into src/ with: python3 tools/apply_editor_copy.py gridiron_for_editing.html
import os,json,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(root,'tools'));import build
s=build.assemble(root,marks=True)
for k,v in json.load(open(os.path.join(root,'tools','icons.json'))).items():
    assert s.count(v)==1; s=s.replace(v,k)
s=s.replace('<head>','<head>\n<!-- NOTE FOR EDITORS: LOGO_DATA and ICON_DATA_1, ICON_DATA_2, ICON_DATA_3 are placeholders for image data that is added back after editing (the file is too large with them). Leave them exactly as they are. Also leave every @@part and @@end marker line as it is: they say which source file each part belongs to. -->',1)
open(os.path.join(root,'gridiron_for_editing.html'),'w',encoding='utf-8',newline='').write(s)
print('wrote gridiron_for_editing.html')
