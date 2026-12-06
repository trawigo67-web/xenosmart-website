r"""Mailcut Business: baut aus der Live-App (app/static/index.html) die Business-Fassung (business-app.html).

Aufruf: python3 patch_biz_app.py index.html business-app.html
Alles als genaue Ersetzungen; jede Stelle muss genau einmal vorkommen.
"""
import sys
from pathlib import Path

src, dst = sys.argv[1], sys.argv[2]
s = Path(src).read_text()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f"Stelle {n}x statt {count}x: {old[:90]!r}")
    s = s.replace(old, new)


# ---------------------------------------------------------------- Kopf / Marke
rep('<meta name="theme-color" content="#1d4ed8">', '<meta name="theme-color" content="#0b1f4d">')
rep('<link rel="manifest" href="/manifest.webmanifest">', '<link rel="manifest" href="/business.webmanifest">')
rep('<link rel="icon" href="/icon.svg" type="image/svg+xml">', '<link rel="icon" href="/biz-icon.svg" type="image/svg+xml">')
rep('<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<link rel="apple-touch-icon" href="/biz-apple-touch-icon.png">')
rep('<meta name="apple-mobile-web-app-title" content="Mailcut">', '<meta name="apple-mobile-web-app-title" content="Mailcut Biz">\n<script>window.MCB=1;</script>')
rep('<title>Mailcut Familie</title>', '<title>Mailcut Business</title>')
rep('</head>\n<body', '''<style>
/* Mailcut Business */
.bz-tag{display:inline-block;font-size:.72rem;font-weight:800;border-radius:6px;padding:1px 6px;margin-inline-end:4px;vertical-align:1px}
.bz-tag.firma{background:#0b1f4d;color:#facc15}.bz-tag.privat{background:var(--line);color:var(--muted,#5b6478)}
.bz-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bz-seg button{min-height:52px;border-radius:14px;border:2px solid var(--line);background:var(--card,#fff);font-weight:700;font:inherit;font-weight:700;color:inherit}
.bz-seg button[aria-pressed=true]{border-color:#0b1f4d;background:#0b1f4d;color:#fff}
.bz-kpi{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bz-kpi div{background:var(--bg);border-radius:14px;padding:12px}
.bz-kpi b{display:block;font-size:1.25rem}
.bz-tbl{width:100%;border-collapse:collapse;font-size:.92rem}
.bz-tbl td,.bz-tbl th{padding:8px 6px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top}
.bz-tbl td.n{text-align:end;white-space:nowrap}
.bz-brand{display:inline-flex;align-items:center;gap:6px}
.bz-brand small{background:#facc15;color:#0b1f4d;font-weight:800;font-size:.68rem;border-radius:99px;padding:2px 7px;display:inline-block!important;width:auto!important;white-space:nowrap}
</style>
</head>
<body''')

# ---------------------------------------------------------------- KI: Auslesen
rep('return `Du bist ein sorgfältiger Assistent für deutsche Haushaltspost.',
    'return `${window.MCB?"Du bist ein sorgfältiger Assistent für die Post eines kleinen Betriebs in Deutschland (Geschäftspost und private Post des Inhabers).":"Du bist ein sorgfältiger Assistent für deutsche Haushaltspost."}')
rep('"volltext":"der erkannte Text des Briefs, max 4000 Zeichen"}',
    '${window.MCB?BZ_PROMPT_FIELDS:""}"volltext":"der erkannte Text des Briefs, max 4000 Zeichen"}')
rep('''    if(!d.data.assigneeId && d.data.recipientId) d.data.assigneeId=d.data.recipientId;
    d.step="review";''', '''    if(window.MCB) Object.assign(d.data, bzFromAI(r, d.data));
    if(!d.data.assigneeId && d.data.recipientId) d.data.assigneeId=d.data.recipientId;
    d.step="review";''')

# ---------------------------------------------------------------- Neuer Brief / Speichern
rep('''function newDraft(){ return {pages:[], step:"pick", data:{status:"neu", receivedAt:todayStr(), recipientId:"", assigneeId:S.me||"", priority:"mittel", category:"sonstiges", tasks:[], dueKind:"antwort"}, analyzing:false, aiText:""}; }''',
    '''function newDraft(){ return {pages:[], step:"pick", data:{status:"neu", receivedAt:todayStr(), recipientId:"", assigneeId:S.me||"", priority:"mittel", category:"sonstiges", tasks:[], dueKind:"antwort", ...(window.MCB?{bereich:"firma"}:{})}, analyzing:false, aiText:""}; }''')
rep('''purpose:x.purpose||"", reference:x.reference||"", keep:x.keep||"",
    summary:''', '''purpose:x.purpose||"", reference:x.reference||"", keep:x.keep||"", ...(window.MCB?bzBody(x):{}),
    summary:''')

# Prüfen-Formular: Bereich + Belegdaten direkt unter dem Absender
rep('''    ${inp("sender",x.sender,t("sender"))}
    <label class="f">${esc(t("summary"))}<textarea class="i" data-f="summary">''',
    '''    ${inp("sender",x.sender,t("sender"))}
    ${window.MCB?bzReview(x):""}
    <label class="f">${esc(t("summary"))}<textarea class="i" data-f="summary">''')

# Brief-Ansicht: Belegdaten im Bereich „Planen“
rep('''        ${l.status==="warten"?inp("d:followUp",l.followUp,t("followUp"),"date"):""}`;''',
    '''        ${l.status==="warten"?inp("d:followUp",l.followUp,t("followUp"),"date"):""}${window.MCB?bzSheet(l):""}`;''')

# ---------------------------------------------------------------- Listen
rep('''    if(f.cat && l.category!==f.cat) return false;''', '''    if(f.cat && l.category!==f.cat) return false;
    if(window.MCB && f.bz && bzArea(l)!==f.bz) return false;''')
rep('''  <div class="chips" role="group" aria-label="${esc(t("status"))}">${sts.map(([k,lab])=>`<button class="chip" type="button" data-fs="${k}" aria-pressed="${f.status===k}">${esc(lab)}</button>`).join("")}</div>''',
    '''  <div class="chips" role="group" aria-label="${esc(t("status"))}">${sts.map(([k,lab])=>`<button class="chip" type="button" data-fs="${k}" aria-pressed="${f.status===k}">${esc(lab)}</button>`).join("")}</div>
  ${window.MCB?bzChips():""}''')
rep('''  const sub=[l.sender, CATS[l.category]?L(CATS[l.category]):"", l.amount?euro(l.amount):""].filter(Boolean).join(" · ");''',
    '''  const sub=[l.sender, window.MCB&&l.belegart&&BZ_BELEG[l.belegart]?bzL(BZ_BELEG[l.belegart]):(CATS[l.category]?L(CATS[l.category]):""), l.amount?euro(l.amount):""].filter(Boolean).join(" · ");''')
rep('''<span class="mid"><span class="ttl">${l.example?''', '''<span class="mid"><span class="ttl">${window.MCB?bzTag(l):""}${l.example?''')

# ---------------------------------------------------------------- Start / Firma
rep('''    <button class="qt" type="button" data-go="${window.ZF?"mails":"schreiben"}"><span class="wico">${I.mic}</span><b>${esc(t(window.ZF?"mStartBtn":"wStartBtn"))}</b></button>''',
    '''    ${window.MCB?`<button class="qt" type="button" data-go="buero"><span class="wico">${I.down}</span><b>${esc(t("bzOffice"))}</b></button><a class="qt" href="/business/mail" style="text-decoration:none;color:inherit"><span class="wico">${I.mail}</span><b>${esc(t("bzMail"))}</b></a>`:`<button class="qt" type="button" data-go="${window.ZF?"mails":"schreiben"}"><span class="wico">${I.mic}</span><b>${esc(t(window.ZF?"mStartBtn":"wStartBtn"))}</b></button>`}''')
rep('''  <div class="hello"><div><h1>${esc(t("hello"))}${me?", "+esc(me.name):""}</h1></div></div>''',
    '''  <div class="hello"><div><h1>${esc(t("hello"))}${me?", "+esc(me.name):""}</h1>${window.MCB&&S.settings.familyName?`<span class="small muted">🏢 ${esc(S.settings.familyName)}</span>`:""}</div></div>''')
rep('''  return `<h1>${esc(t("family"))}</h1>
  <section class="card stack"><h2>${esc(t("whoAreYou"))}</h2>''', '''  return `<h1>${esc(t("family"))}</h1>
  ${window.MCB?`<button class="btn pri big" type="button" data-go="buero" style="justify-content:flex-start">${I.down}<span style="flex:1;text-align:start">${esc(t("bzOffice"))}</span>${I.chev}</button>
  <a class="btn big" href="/business/mail" style="justify-content:flex-start;text-decoration:none">${I.mail}<span style="flex:1;text-align:start">${esc(t("bzMail"))}</span>${I.chev}</a>`:""}
  <section class="card stack"><h2>${esc(t("whoAreYou"))}</h2>''')
rep('''<option value="child" ${m.role==="child"?"selected":""}>${esc(t("child"))}</option></select>''',
    '''<option value="child" ${m.role==="child"?"selected":""}>${esc(t("child"))}</option>${window.MCB?`<option value="mitarbeiter" ${m.role==="mitarbeiter"?"selected":""}>${esc(t("bzRoleStaff"))}</option><option value="berater" ${m.role==="berater"?"selected":""}>${esc(t("bzRoleAdvisor"))}</option>`:""}</select>''')

# ---------------------------------------------------------------- Business-Modul
MODULE = Path(__file__).with_name("biz_module.js").read_text()
rep('''const VIEWS = {start:viewStart, briefe:viewBriefe, neu:viewNeu, fristen:viewFristen, familie:viewFamilie, budget:viewBudget, schreiben:viewSchreiben, mails:viewMails};''',
    '''const VIEWS = {start:viewStart, briefe:viewBriefe, neu:viewNeu, fristen:viewFristen, familie:viewFamilie, budget:viewBudget, schreiben:viewSchreiben, mails:viewMails};
''' + MODULE)

# ---------------------------------------------------------------- Anmeldung & Kopf: Business-Marke
rep('fam:"Familienname"', 'fam:"Firmenname"')
rep('fam:"Aile adı"', 'fam:"Firma adı"')
rep('hello:"Schluss mit dem Papierkram.",sub:"Briefe fotografieren, verstehen, Fristen im Griff – für die ganze Familie."',
    'hello:"Geschäftspost im Griff.",sub:"Rechnungen und Briefe fotografieren, verstehen, Fristen einhalten – und jeden Monat ein fertiges Paket für den Steuerberater. Für Läden, Handwerker und kleine Firmen."')
rep('hello:"Kâğıt derdine son.",sub:"Mektupları fotoğrafla, anla, son tarihleri kaçırma – bütün aile için."',
    'hello:"İş postası kontrol altında.",sub:"Fatura ve mektupları fotoğrafla, anla, süreleri kaçırma – her ay mali müşavir için hazır paket. Dükkânlar, ustalar ve küçük firmalar için."')
rep('"go": "Continue", "hello": "No more paperwork stress.", "sub": "Photograph letters, understand them, keep deadlines under control – for the whole family."',
    '"go": "Continue", "fam": "Company name", "hello": "Business mail under control.", "sub": "Photograph invoices and letters, understand them, meet deadlines – and get a ready package for your tax advisor every month. For shops, trades and small companies."')
rep('<h1>Mailcut</h1>', '<h1>Mailcut <span style="background:#facc15;color:#0b1f4d;border-radius:10px;padding:2px 10px;font-size:.5em;vertical-align:middle">Business</span></h1>')
rep('#0f2a8a,#1d4ed8', '#071536,#0b1f4d')
rep('rx="22" fill="#1d4ed8"', 'rx="22" fill="#0b1f4d"', 2)
rep('stroke="#1d4ed8" stroke-width="6"', 'stroke="#0b1f4d" stroke-width="6"', 2)
rep('stroke="#1d4ed8" stroke-width="12"', 'stroke="#0b1f4d" stroke-width="12"', 2)
rep('<div style="min-width:0"><b>Mailcut</b>', '<div style="min-width:0"><b class="bz-brand">Mailcut <small>Business</small></b>')

# ---------------------------------------------------------------- Scanner-Knopf im Erfassen
rep('<label class="btn big" for="fileIn">${I.img}<span>${esc(t("pickFiles"))}</span></label>',
    '<label class="btn big" for="fileIn">${I.img}<span>${esc(t("pickFiles"))}</span></label>${window.MCB?bzScanBtn():""}')
rep('<label class="btn" for="fileIn">${I.img}<span>${esc(t("photos"))}</span></label></div>`}',
    '<label class="btn" for="fileIn">${I.img}<span>${esc(t("photos"))}</span></label></div>${window.MCB?bzScanBtn(true):""}`}')
rep('.bz-brand{display:inline-flex;align-items:center;gap:6px}', '.bz-brand{display:inline-flex;align-items:center;gap:6px}\n.bz-modal{position:fixed;inset:0;z-index:400;background:rgba(5,10,25,.55);display:flex;align-items:center;justify-content:center;padding:12px;padding-bottom:calc(12px + env(safe-area-inset-bottom))}\n.bz-mc{width:100%;max-width:560px;max-height:calc(100dvh - 24px);overflow:auto;margin:0;gap:12px}\n.bz-mc h2{margin:0}\n.bz-files{display:flex;flex-direction:column;gap:6px}\n.bz-file{display:flex;gap:12px;align-items:center;width:100%;text-align:start;border:1px solid var(--line);border-radius:12px;background:var(--surface,#fff);padding:10px 12px;font:inherit;color:inherit;min-height:52px;cursor:pointer}\n.bz-fn{display:flex;flex-direction:column;min-width:0}.bz-fn b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bz-fn small{color:var(--muted)}')

Path(dst).write_text(s)
print("ok", len(s))
