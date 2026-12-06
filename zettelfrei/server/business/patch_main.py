"""Mailcut Business: Ergänzungen an app/main.py (genaue Ersetzungen, idempotent prüfbar).

Aufruf: python3 patch_main.py pfad/zu/app/main.py
- eigene KI-Kontingent-Art "biz" für Mailcut Business (E-Mails erklären / schreiben), Haiku
- Familien eines Admins sind immer aktiv
- Ordner "Gesendet" und Suche im Posteingang, Nachladen älterer E-Mails
- E-Mail als gelesen markieren, Anhänge herunterladen
- Oberfläche /business mit eigenem Manifest und Symbolen
"""
import sys
from pathlib import Path

p = Path(sys.argv[1])
s = p.read_text()
if "MAILCUT BUSINESS" in s:
    sys.exit("schon gepatcht")


def rep(old, new, count=1):
    global s
    if s.count(old) != count:
        sys.exit(f"Stelle nicht eindeutig ({s.count(old)}x): {old[:80]!r}")
    s = s.replace(old, new)


# 1) Kontingent für Business-KI-Hilfen
rep('''# Notbremse: höchstens''', '''# MAILCUT BUSINESS: eigene KI-Hilfen pro Familie und Monat für die E-Mail-Oberfläche /business
BIZ_LIMITS = {
    "trial": int(os.environ.get("BIZ_LIMIT_TRIAL", "150")),
    "family": int(os.environ.get("BIZ_LIMIT_FAMILY", "600")),
    "pro": int(os.environ.get("BIZ_LIMIT_PRO", "2000")),
}
# Notbremse: höchstens''')

rep('''        "helps": {"used": used.get("help", 0), "limit": max(0, lim["helps"] + (b["helps"] if b else 0))},
    }''', '''        "helps": {"used": used.get("help", 0), "limit": max(0, lim["helps"] + (b["helps"] if b else 0))},
        "biz": {"used": used.get("biz", 0), "limit": BIZ_LIMITS.get(plan, BIZ_LIMITS["family"])},
    }''')

rep('''    kind = "scan" if imgs else "help"
    plan = eff_plan(u)''', '''    kind = "scan" if imgs else ("biz" if b.get("biz") else "help")
    plan = eff_plan(u)''')
rep('''    q = st["scans" if kind == "scan" else "helps"]''', '''    q = st[{"scan": "scans", "help": "helps", "biz": "biz"}[kind]]''')
rep('''    if AI_PROVIDER == "mock":  # nur fuer lokale Tests
        text = json.dumps(''', '''    if AI_PROVIDER == "mock" and kind == "biz":  # nur fuer lokale Tests (Business)
        if "MCB:explain" in prompt:
            text = json.dumps({"kurz": "Test: Die Firma fragt nach einem Termin naechste Woche.", "wichtig": "mittel",
                               "tun": ["Termin bestaetigen"], "frist": "", "betrag": "", "art": "termin",
                               "warnung": "", "vorschlaege": ["Termin zusagen", "Anderen Tag vorschlagen", "Absagen"]})
        else:
            text = "```json\\n" + json.dumps({"betreff": "Re: Test", "text": "Sehr geehrte Damen und Herren,\\n\\nvielen Dank. Der Termin passt mir.\\n\\nMit freundlichen Gruessen", "rueck": "Test-Rueckuebersetzung", "fehlt": []}) + "\\n```"
        prov, tin, tout, model = "mock", 0, 0, "mock"
    elif AI_PROVIDER == "mock" and "kleinen Betriebs" in prompt:  # nur fuer lokale Tests (Business-Brief)
        text = json.dumps({"betreff": "Rechnung Stromlieferung November", "absender": "Stadtwerke Köln", "kategorie": "sonstiges", "briefdatum": "2026-11-12",
                           "zusammenfassung": "Rechnung fuer Strom im Laden.", "zusammenfassungTr": "Dukkanin elektrik faturasi.", "aufgaben": ["Bezahlen"],
                           "frist": {"datum": "2026-12-20", "art": "zahlung", "sicherheit": "hoch"}, "betrag": 238.0, "iban": "DE89370400440532013000",
                           "bereich": "firma", "belegart": "eingangsrechnung", "rechnungsnr": "RE-2026-4711", "netto": 200.0, "ustSatz": 19, "ust": 38.0,
                           "brutto": 238.0, "ustId": "DE123456789", "buchKat": "energie", "leistungsdatum": "2026-11-01"})
        prov, tin, tout, model = "mock", 0, 0, "mock"
    elif AI_PROVIDER == "mock":  # nur fuer lokale Tests
        text = json.dumps(''')

rep('''def eff_plan(row: dict) -> str:
    """Welcher Tarif für die KI-Kontingente gilt: trial, family oder pro."""
    if row.get("plan") == "pro":
        return "pro"''', '''def _admin_family(fam) -> bool:
    if not ADMIN_EMAILS or not fam:
        return False
    with closing(db()) as c:
        mails = {r["email"].lower() for r in c.execute("SELECT email FROM users WHERE family_id=?", (fam,))}
    return bool(mails & ADMIN_EMAILS)


def eff_plan(row: dict) -> str:
    """Welcher Tarif für die KI-Kontingente gilt: trial, family oder pro."""
    if row.get("plan") == "pro":
        return "pro"
    if _admin_family(row.get("family_id") or row.get("id")):  # MAILCUT BUSINESS: Betreiber-Firma = Pro
        return "pro"''')

# 2) Familien eines Admins sind immer aktiv
rep('''    active = bool(paid) or trial_end > n
''', '''    active = bool(paid) or trial_end > n
    if not active and ADMIN_EMAILS:  # MAILCUT BUSINESS: Familie des Betreibers bleibt immer aktiv
        with closing(db()) as c:
            mails = {r["email"].lower() for r in c.execute("SELECT email FROM users WHERE family_id=?", (u["family_id"],))}
        if mails & ADMIN_EMAILS:
            active, paid = True, True
''')

# 3) Postfach: Ordner, Suche, Nachladen, gelesen, Anhänge
rep('''@app.get("/api/mail/inbox")
def mail_inbox(n: int = 30, u: dict = Depends(current)):
    require_active(u)
    acc = _mail_account(u)
    m = _imap_open(acc["provider"], acc["email"], acc["pw"])
    try:
        typ, _ = m.select("INBOX", readonly=True)
        if typ != "OK":
            raise HTTPException(502, "mail:imap")
        typ, data = m.uid("search", None, "ALL")
        uids = (data[0] or b"").split() if typ == "OK" and data else []
        uids = uids[-max(1, min(int(n), 50)):]''', '''def _mail_select(m, acc: dict, folder: str, readonly: bool = True) -> str:
    """Öffnet INBOX oder den Ordner "Gesendet" (folder="sent")."""
    name = "INBOX"
    if folder == "sent":
        name = acc.get("sent_folder") or _imap_sent_folder(m)
        if not name:
            raise HTTPException(404, "mail:nosent")
    elif folder not in ("", "inbox"):
        raise HTTPException(400, "mail:input")
    typ, _ = m.select(_imap_quote(name) if name != "INBOX" else name, readonly=readonly)
    if typ != "OK":
        raise HTTPException(502, "mail:imap")
    return name


def _imap_search_crit(q: str):
    q = re.sub(r'["\\\\\\r\\n]+', " ", q).strip()[:80]
    if not q:
        return None, ["ALL"]
    try:
        q.encode("ascii")
        return None, ["OR", "OR", "FROM", f'"{q}"', "SUBJECT", f'"{q}"', "TO", f'"{q}"']
    except UnicodeEncodeError:
        return "UTF-8", []


@app.get("/api/mail/inbox")
def mail_inbox(n: int = 30, folder: str = "inbox", q: str = "", before: int = 0, u: dict = Depends(current)):
    require_active(u)
    acc = _mail_account(u)
    m = _imap_open(acc["provider"], acc["email"], acc["pw"])
    try:
        _mail_select(m, acc, folder)
        cs, crit = _imap_search_crit(q)
        typ, data = "NO", None
        if not cs:
            try:
                typ, data = m.uid("search", None, *crit)
            except imaplib.IMAP4.error:
                typ, data = "NO", None
        if typ == "OK":
            uids = (data[0] or b"").split() if data else []
        else:  # Umlaute/Türkisch oder Server ohne Suche: Kopfzeilen der letzten 400 E-Mails durchsuchen
            typ, data = m.uid("search", None, "ALL")
            alluids = ((data[0] or b"").split() if typ == "OK" and data else [])[-400:]
            needle = q.strip().casefold()
            uids = []
            if alluids and needle:
                typ, data = m.uid("fetch", b",".join(alluids).decode(), "(UID BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT)])")
                for part in data or []:
                    if isinstance(part, tuple):
                        mu = re.search(rb"UID (\\d+)", part[0])
                        hm = _email.message_from_bytes(part[1] or b"", policy=_epolicy.compat32)
                        hay = " ".join(_hdr(hm.get(h)) for h in ("From", "To", "Subject")).casefold()
                        if mu and needle in hay:
                            uids.append(mu.group(1))
                uids.sort(key=int)
        if before > 0:
            uids = [x for x in uids if int(x) < before]
        total = len(uids)
        uids = uids[-max(1, min(int(n), 50)):]''')

rep('''        items.sort(key=lambda x: int(x["uid"]), reverse=True)
        with closing(db()) as c, c:
            c.execute("UPDATE mail_accounts SET last_ok=? WHERE user_id=?", (iso(now()), u["id"]))
        return {"items": items, "email": acc["email"]}''', '''        items.sort(key=lambda x: int(x["uid"]), reverse=True)
        with closing(db()) as c, c:
            c.execute("UPDATE mail_accounts SET last_ok=? WHERE user_id=?", (iso(now()), u["id"]))
        return {"items": items, "email": acc["email"], "more": total > len(items), "folder": folder}''')

rep('''                    items.append({"uid": mu.group(1), "from": name or a, "fromEmail": a, "subject": _hdr(msg.get("Subject"))[:300],''',
    '''                    tn, ta = _eutils.parseaddr(_hdr(msg.get("To")))
                    items.append({"uid": mu.group(1), "from": name or a, "fromEmail": a, "toName": tn or ta, "subject": _hdr(msg.get("Subject"))[:300],''')
rep('''BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE)]''', '''BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE)]''')

rep('''@app.get("/api/mail/msg/{uid}")
def mail_message(uid: str, u: dict = Depends(current)):
    require_active(u)
    if not uid.isdigit():
        raise HTTPException(400, "mail:input")
    acc = _mail_account(u)
    m = _imap_open(acc["provider"], acc["email"], acc["pw"])
    try:
        typ, _ = m.select("INBOX", readonly=True)
        if typ != "OK":
            raise HTTPException(502, "mail:imap")''', '''@app.get("/api/mail/msg/{uid}")
def mail_message(uid: str, folder: str = "inbox", u: dict = Depends(current)):
    require_active(u)
    if not uid.isdigit():
        raise HTTPException(400, "mail:input")
    acc = _mail_account(u)
    m = _imap_open(acc["provider"], acc["email"], acc["pw"])
    try:
        _mail_select(m, acc, folder)''')

rep('''        atts = [] if big else [(p.get_filename() or "Anhang")[:120] for p in msg.iter_attachments()][:20]''',
    '''        atts = [] if big else [(p.get_filename() or "Anhang")[:120] for p in msg.iter_attachments()][:20]
        cc = _hdr(msg.get("Cc"))[:500]''')
rep('''            "attachments": atts,
        }''', '''            "attachments": atts, "cc": cc,
        }''')

rep('''@app.post("/api/mail/send")''', '''@app.post("/api/mail/seen/{uid}")
def mail_seen(uid: str, u: dict = Depends(current)):
    """Markiert eine E-Mail im Posteingang als gelesen (Mailcut Business)."""
    require_active(u)
    if not uid.isdigit():
        raise HTTPException(400, "mail:input")
    acc = _mail_account(u)
    m = _imap_open(acc["provider"], acc["email"], acc["pw"])
    try:
        _mail_select(m, acc, "inbox", readonly=False)
        m.uid("store", uid, "+FLAGS", "(\\\\Seen)")
    except imaplib.IMAP4.error:
        pass
    finally:
        _imap_close(m)
    return {"ok": True}


@app.get("/api/mail/att/{uid}/{idx}")
def mail_attachment(uid: str, idx: int, folder: str = "inbox", u: dict = Depends(current)):
    require_active(u)
    if not uid.isdigit() or not 0 <= idx < 20:
        raise HTTPException(400, "mail:input")
    acc = _mail_account(u)
    m = _imap_open(acc["provider"], acc["email"], acc["pw"])
    try:
        _mail_select(m, acc, folder)
        typ, data = m.uid("fetch", uid, "(BODY.PEEK[])")
        raw = next((p[1] for p in (data or []) if isinstance(p, tuple)), None)
    finally:
        _imap_close(m)
    if raw is None:
        raise HTTPException(404, "mail:gone")
    msg = _email.message_from_bytes(raw, policy=_epolicy.default)
    parts = list(msg.iter_attachments())[:20]
    if idx >= len(parts):
        raise HTTPException(404, "mail:gone")
    part = parts[idx]
    payload = part.get_payload(decode=True) or b""
    fname = re.sub(r'[\\\\/\\r\\n"]+', "_", part.get_filename() or "Anhang")[:120]
    ctype = part.get_content_type() or "application/octet-stream"
    if ctype not in ("application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp", "text/plain"):
        ctype = "application/octet-stream"
    from urllib.parse import quote as _q
    return Response(payload, media_type=ctype, headers={
        "Content-Disposition": f"inline; filename*=UTF-8''{_q(fname)}",
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox"})


@app.post("/api/mail/send")''')

# 4) Oberfläche /business
rep('''@app.get("/manifest.webmanifest")''', '''# MAILCUT BUSINESS: E-Mail-Oberfläche (eigene Web-App zum Installieren)
@app.get("/business", response_class=HTMLResponse)
def business():
    return FileResponse(STATIC / "business-app.html", headers={"Cache-Control": "no-cache"})


@app.get("/business/mail", response_class=HTMLResponse)
def business_mail():
    return FileResponse(STATIC / "business.html", headers={"Cache-Control": "no-cache"})


@app.get("/business/Mailcut-Scanner.cmd")
def business_scanner_helper():
    return FileResponse(STATIC / "Mailcut-Scanner.cmd", media_type="application/octet-stream", filename="Mailcut-Scanner.cmd",
                        headers={"Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"})


@app.get("/business/")
def business_slash():
    return RedirectResponse("/business", status_code=302)


@app.get("/business.webmanifest")
def business_manifest():
    return FileResponse(STATIC / "business.webmanifest", media_type="application/manifest+json", headers={"Cache-Control": "no-cache"})


@app.get("/business-sw.js")
def business_sw():
    return FileResponse(STATIC / "business-sw.js", media_type="text/javascript", headers={"Cache-Control": "no-cache"})


@app.get("/biz-{name}.{ext}")
def business_icon(name: str, ext: str):
    f = f"biz-{name}.{ext}"
    if f not in ("biz-icon.svg", "biz-icon-192.png", "biz-icon-512.png", "biz-apple-touch-icon.png"):
        raise HTTPException(404)
    return FileResponse(STATIC / f, media_type="image/svg+xml" if ext == "svg" else "image/png",
                        headers={"Cache-Control": "public, max-age=86400"})


@app.get("/manifest.webmanifest")''')

p.write_text(s)
print("ok")
