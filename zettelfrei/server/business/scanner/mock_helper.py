"""Test-Doppel des Mailcut Scanner-Helfers (gleiches HTTP-Protokoll wie Mailcut-Scanner.cmd), nur für automatische Tests.
Start: python3 mock_helper.py <ordner-mit-scans> <beispielbild.jpg>"""
import json, os, sys, time, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ORIGINS = {"https://app.mailcut.de", "https://mailcut.app", "https://www.mailcut.app", "http://localhost:8090", "http://127.0.0.1:8090"}
FOLDER = os.path.abspath(sys.argv[1]); SAMPLE = open(sys.argv[2], "rb").read()
SCANS = {}; TYPES = {".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png"}
MODE = {"fail": os.environ.get("MOCK_FAIL", "")}

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def cors(self):
        o = self.headers.get("Origin")
        ok = bool(o) and o in ORIGINS
        if ok:
            self.send_header("Access-Control-Allow-Origin", o); self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS"); self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Mailcut")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        return ok, o
    def out(self, code, obj=None, raw=None, ctype="application/json; charset=utf-8"):
        b = raw if raw is not None else json.dumps(obj).encode()
        self.send_response(code); self.cors(); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_OPTIONS(self):
        o = self.headers.get("Origin"); self.send_response(204 if o in ORIGINS else 403); self.cors(); self.end_headers()
    def guard(self):
        o = self.headers.get("Origin")
        if o not in ORIGINS or self.headers.get("X-Mailcut") != "1": self.out(403, {"error": "forbidden"}); return False
        return True
    def files(self):
        fs = [f for f in os.listdir(FOLDER) if os.path.splitext(f)[1].lower() in TYPES]
        fs.sort(key=lambda f: -os.path.getmtime(os.path.join(FOLDER, f)))
        return [{"name": f, "size": os.path.getsize(os.path.join(FOLDER, f)), "time": time.strftime("%Y-%m-%dT%H:%M:%S", time.localtime(os.path.getmtime(os.path.join(FOLDER, f))))} for f in fs[:30]]
    def do_GET(self):
        global FOLDER
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        if not self.guard(): return
        if u.path == "/status": return self.out(200, {"ok": True, "version": "1.0", "scanners": [{"id": "wia-1", "name": "Testscanner HP OfficeJet"}], "folder": FOLDER, "files": len(self.files())})
        if u.path == "/folder": return self.out(200, {"folder": FOLDER, "files": self.files()})
        if u.path == "/page":
            i = (q.get("id") or [""])[0]
            return self.out(200, raw=SCANS[i], ctype="image/jpeg") if i in SCANS else self.out(404, {"error": "nopage"})
        if u.path == "/file":
            n = (q.get("name") or [""])[0]
            if not n or any(c in n for c in '\\/:*?"<>|') or ".." in n: return self.out(400, {"error": "name"})
            p = os.path.join(FOLDER, n)
            if not os.path.isfile(p): return self.out(404, {"error": "nofile"})
            return self.out(200, raw=open(p, "rb").read(), ctype=TYPES[os.path.splitext(n)[1].lower()])
        self.out(404, {"error": "notfound"})
    def do_POST(self):
        global FOLDER
        u = urllib.parse.urlparse(self.path)
        if not self.guard(): return
        n = int(self.headers.get("Content-Length") or 0); b = json.loads(self.rfile.read(n) or b"{}")
        if u.path == "/scan":
            if MODE["fail"]: return self.out(500, {"error": MODE["fail"]})
            time.sleep(0.8); SCANS.clear(); stamp = time.strftime("%Y%m%d_%H%M%S")
            k = 3 if b.get("source") == "feeder" else 1
            pages = []
            for i in range(1, k + 1):
                pid = f"{stamp}_{i}"; SCANS[pid] = SAMPLE; pages.append({"id": pid, "name": f"Scan_{pid}.jpg", "mime": "image/jpeg", "size": len(SAMPLE)})
            return self.out(200, {"pages": pages})
        if u.path == "/folder":
            p = b.get("path") or ""
            if not os.path.isdir(p): return self.out(400, {"error": "nofolder"})
            FOLDER = os.path.abspath(p); return self.out(200, {"folder": FOLDER, "files": self.files()})
        self.out(404, {"error": "notfound"})

ThreadingHTTPServer(("localhost", 47321), H).serve_forever()
