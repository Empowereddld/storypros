"""Rebuild the private single-file review from an owner's trusted viewer template.
Usage: python scripts/flagship/pack.py ORIGINAL_HTML VITE_OUTPUT SHOTS FILMS OUT_HTML
No code or styles from the old app bundle are run or reused by this packer.
"""
import base64,hashlib,json,mimetypes,re,sys
from pathlib import Path
template,root,shots,films,output=map(Path,sys.argv[1:])
def digest(data):return hashlib.sha256(data).hexdigest()
data=template.read_bytes()
if digest(data)!='4fa8a2bb2fd0a7c6f35aa06f99d4ddcdfb721f54af9e9be127e016f48952367e':
 raise ValueError('Unexpected review template. Verify the shell and asset index before reuse.')
head=data.split(b'<script id="css"',1)[0].decode()
tail='<script>\nconst {stories,phases,meta}='+data.rsplit(b'const {stories,phases,meta}=',1)[1].decode()
schema=json.loads(tail.split('phases,meta}=',1)[1].split(';',1)[0])
media={}
for line in data.splitlines():
 if not line.startswith(b'<script type="application/octet-stream"'):continue
 index=int(line.split(b'id="media')[1].split(b'"')[0])
 mime=line.split(b'data-type="')[1].split(b'"')[0].decode()
 media[index]=(mime,base64.b64decode(line.split(b'>')[1].split(b'<')[0]))
del data
for key,index in schema['meta'].items():
 if key.startswith('after/'):media[index]=('image/jpeg',(shots/(key[6:]+'.jpg')).read_bytes())
 if key.startswith('motion/'):media[index]=('video/mp4',(films/(key[7:]+'.mp4')).read_bytes())
ids={digest(binary):i for i,(_,binary) in media.items()}
def content(p):
 data=p.read_bytes()
 typ=mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
 return typ,data
def asset(m):
 name=m[1]
 typ,data=content(root/name)
 key=digest(data)
 if key not in ids:
  index=max(media)+1
  ids[key]=index;media[index]=(typ,data)
 return 'parent.review.media('+str(ids[key])+')'
def style(m):
 typ,binary=content(root/m[1])
 return 'url("data:'+typ+';base64,'+base64.b64encode(binary).decode()+'")'
css=re.sub(r'url\("/qa-asset/([^"]+)"\)|url\(/qa-asset/([^\)]+)\)',lambda m:style([None,m[1] or m[2]]),(root/'app.css').read_text())
code=re.sub(r'"/qa-asset/([^"]+)"',asset,(root/'app.js').read_text())
# Same offline alternatives as the supplied viewer. The full app uses its original CDN URLs.
fallback={'family-dashboard.png':8,'hero-tablet.png':9,'preview-read-listen.png':10,
'preview-story-words.png':14,'preview-check-understanding-v2.png':9,'preview-order-retell-v3.png':11,
'preview-connect-to-you.png':12,'step-read-understand.png':10,'step-retell-support.png':11,
'step-connect-real-life.png':12,'family-cta.png':7,'community-circle-zoom.png':13}
def remote(m):
 if m[1].endswith('.mp4'):return '""'
 return 'parent.review.media('+str(fallback[m[1]])+')'
code=re.sub(r'"/__l5e/assets-v1/[^/]+/([^"]+)"',remote,code)
code=code.replace('"/qa-asset/"','""')
assert not any(x in code for x in ('__l5e/assets-v1/','.supabase.co','service_role','/qa-asset/','</script>'))
assert '/qa-asset/' not in css
head=head.replace('Story Pros | Private review','Story Pros | Combined private review')
head=head.replace('Play a story from Home or pick any screen below.', 'Choose Story Village for the walkable world. Its star shop uses a separate sample balance.').replace('Open <b>Screens</b> to visit','Open <b>Screens</b> to visit Story Village, the Story Room, the avatar studio, the star shop,')
head=head.replace('Movement uses still poses in this offline copy.', 'Movement uses local poses in this offline copy. Some landing illustrations and the carnival story use bundled fallback art.').replace('Screens from two local builds with the same sample family.','Before images come from the supplied review. After images show the combined build. Direct activity jumps use sample totals.')
head=head.replace('</head>','<style>#routes{grid-template-columns:repeat(auto-fit,minmax(min(185px,100%),1fr))}#routes button{min-height:44px}</style></head>')
tail=tail.replace('const routes=[','const routes=[\n ["Story Village",["/showcase","Village"],["/showcase#room","Story Room"],["/showcase#avatar","My avatar"],["/showcase#shop","Star shop"]],')
tail=tail.replace('review.options={path,phase,session};','review.options={path:path.split("#")[0],phase,session};')
tail=tail.replace('win.requestedPhase=phase;', 'win.requestedPhase=phase;if(path.includes("#"))win.location.hash=path.split("#")[1];')
tail=tail.replace('tab.allow="microphone";','tab.allow="microphone";')
with output.open('wb') as out:
 out.write((head+'<script id="css" type="text/plain">'+css+'</script>\n<script id="code" type="text/plain">'+code+'</script>\n').encode())
 for i,(mime,body) in media.items():
  out.write(f'<script type="application/octet-stream" id="media{i}" data-type="{mime}">'.encode()+base64.b64encode(body)+b'</script>\n')
 out.write(tail.encode())
print(len(media),'media items',output.stat().st_size,'bytes')
