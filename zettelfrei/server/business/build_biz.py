"""Baut business.html aus business.src.html (Korrekturen + Flaggen). Aufruf: python3 build_biz.py ziel.html"""
import sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
s=open('business.src.html').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
rep('''    w.body = String(j.text).trim(); if(j.betreff && (w.mode==="new"||w.mode==="forward"||change) && !(w.mode!=="new"&&w.subjectLocked)) w.subject = w.mode==="new"||w.mode==="forward"?(w.subject||String(j.betreff)):w.subject;
    if(w.mode==="new" && !w.subject) w.subject = String(j.betreff||"");''','''    w.body = String(j.text).trim();
    if(w.mode==="new" && !w.subject.trim() && j.betreff) w.subject = String(j.betreff).trim();''')
rep(' onclick="event.stopPropagation()"','',2)
rep('''    case "back": history.length>1 && location.hash ? history.back() : go("inbox"); stopAll(); break;''','''    case "back": stopAll(); if(S.view==="write" && S.w && S.w.mode!=="new" && S.w.stage!=="sent" && S.msg && S.msg.text) go("mail"); else { if(S.view==="write"&&S.w&&S.w.stage==="sent") S.w=null; go("inbox"); } break;''')
rep('''    case "lang": setLang(v); break;''','''    case "lang": if(S.view==="auth"||!S.me) readAuth(); setLang(v); break;''')
rep('''  const h = location.hash.slice(1);
  S.view = "inbox";''','''  const h = location.hash.slice(1);
  S.view = "inbox";
  if(!h.startsWith("mail/") && h!=="settings" && h!=="write") history.replaceState(null,"","#inbox");''')
s=s.replace('/*FLAGS*/{}', open('flags.json').read())
open(sys.argv[1],'w').write(s)
print(len(s))
