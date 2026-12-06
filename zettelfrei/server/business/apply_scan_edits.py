"""Einmalige Quelltext-Änderungen für den Scanner (biz_module.js, patch_biz_app.py, patch_main.py)."""
from pathlib import Path
B = Path("/home/claude/biz")

def edit(name, pairs):
    p = B / name; s = p.read_text()
    for a, b in pairs:
        if b in s and a not in s: continue  # schon erledigt
        assert s.count(a) == 1, (name, s.count(a), a[:70]); s = s.replace(a, b)
    p.write_text(s)

edit("biz_module.js", [
    ('  if(ds.bzact){ bzExport(ds.bzact); return; }', '  if(ds.bzact==="zip"||ds.bzact==="csv"){ bzExport(ds.bzact); return; }'),
    ('  else if(a === "scanclose") bzScanClose();', '  else if(a === "scanclose"){ if(b.tagName === "LABEL") setTimeout(bzScanClose, 250); else bzScanClose(); }'),
])

ADD = r"""
# ---------------------------------------------------------------- Scanner-Knopf im Erfassen
rep('<label class="btn big" for="fileIn">${I.img}<span>${esc(t("pickFiles"))}</span></label>',
    '<label class="btn big" for="fileIn">${I.img}<span>${esc(t("pickFiles"))}</span></label>${window.MCB?bzScanBtn():""}')
rep('<label class="btn" for="fileIn">${I.img}<span>${esc(t("photos"))}</span></label></div>`}',
    '<label class="btn" for="fileIn">${I.img}<span>${esc(t("photos"))}</span></label></div>${window.MCB?bzScanBtn(true):""}`}')
rep('.bz-brand{display:inline-flex;align-items:center;gap:6px}', '.bz-brand{display:inline-flex;align-items:center;gap:6px}\n.bz-modal{position:fixed;inset:0;z-index:400;background:rgba(5,10,25,.55);display:flex;align-items:center;justify-content:center;padding:12px;padding-bottom:calc(12px + env(safe-area-inset-bottom))}\n.bz-mc{width:100%;max-width:560px;max-height:calc(100dvh - 24px);overflow:auto;margin:0;gap:12px}\n.bz-mc h2{margin:0}\n.bz-files{display:flex;flex-direction:column;gap:6px}\n.bz-file{display:flex;gap:12px;align-items:center;width:100%;text-align:start;border:1px solid var(--line);border-radius:12px;background:var(--surface,#fff);padding:10px 12px;font:inherit;color:inherit;min-height:52px;cursor:pointer}\n.bz-fn{display:flex;flex-direction:column;min-width:0}.bz-fn b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bz-fn small{color:var(--muted)}')
"""
p = B / "patch_biz_app.py"; s = p.read_text()
if "Scanner-Knopf im Erfassen" not in s:
    s = s.replace("\nPath(dst).write_text(s)", ADD + "\nPath(dst).write_text(s)"); p.write_text(s)

edit("patch_main.py", [(
    '@app.get("/business/")\ndef business_slash():',
    '@app.get("/business/Mailcut-Scanner.cmd")\ndef business_scanner_helper():\n    return FileResponse(STATIC / "Mailcut-Scanner.cmd", media_type="application/octet-stream", filename="Mailcut-Scanner.cmd",\n                        headers={"Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"})\n\n\n@app.get("/business/")\ndef business_slash():')])
print("ok")
