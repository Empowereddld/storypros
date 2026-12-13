from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,os,sys
class Local(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def translate_path(self,path):
  return str(self.server.base / Path(super().translate_path(path.replace('/qa-asset/','/'))).relative_to(Path.cwd()))
def serve(root):
 http=ThreadingHTTPServer(('127.0.0.1',0),Local)
 http.base=Path(root).resolve()
 threading.Thread(target=http.serve_forever,daemon=True).start()
 return 'http://127.0.0.1:'+str(http.server_address[1])+'/'
def launch(p,kind='chromium'):
 return getattr(p,kind).launch(**({'executable_path':os.environ['QA_CHROMIUM']} if kind=='chromium' and os.getenv('QA_CHROMIUM') else {}))
