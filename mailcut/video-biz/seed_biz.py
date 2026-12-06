"""Demo-Firma „Aydın Market“ für das Mailcut-Business-Video (alle Namen erfunden)."""
import httpx, json, datetime, secrets, imaplib, time
from email.message import EmailMessage
from email.utils import formatdate, make_msgid

base = "http://127.0.0.1:8090"
c = httpx.Client(base_url=base)
r = c.post("/api/register", json={"email": "murat@example.test", "password": "demo-passwort-1", "name": "Murat", "familyName": "Aydın Market"})
if r.status_code >= 300: r = c.post("/api/login", json={"email": "murat@example.test", "password": "demo-passwort-1"})
print(r.status_code, r.text[:200])
today = datetime.date.today()
d = lambda n: (today + datetime.timedelta(days=n)).isoformat()
mem = c.get("/api/col/members").json()["docs"]
me = mem[0]["id"]
c.put(f"/api/doc/members/{me}", json={**mem[0]["data"], "role": "adult", "color": "#0b1f4d"})
for i, (n, role, col) in enumerate([("Ayşe", "mitarbeiter", "#b45309"), ("Steuerbüro Becker", "berater", "#147a4a")]):
    c.put("/api/doc/members/m%s" % secrets.token_hex(4), json={"name": n, "role": role, "color": col, "order": i + 1})
c.put("/api/doc/settings/main", json={"familyName": "Aydın Market"})
now = datetime.datetime.utcnow().isoformat() + "Z"
NOV = "2026-11-"
L = [
 dict(title="Stromrechnung Ladenlokal", sender="Stadtwerke Musterstadt", category="rechnung", letterDate=NOV + "05", amount=368.90, status="erledigt", priority="mittel",
      bereich="firma", belegart="eingangsrechnung", rechnungsnr="SW-55102", netto=310.00, ustSatz="19", ust=58.90, buchKat="energie", paidAt=NOV + "12",
      summary="Strom für November.", summaryTr="Kasım ayı elektrik."),
 dict(title="Mobilfunk und Internet", sender="TeleNet Business", category="rechnung", letterDate=NOV + "03", amount=59.00, status="erledigt", priority="niedrig",
      bereich="firma", belegart="eingangsrechnung", rechnungsnr="TN-77-1103", netto=49.58, ustSatz="19", ust=9.42, buchKat="telefon", paidAt=NOV + "10",
      summary="Telefon und Internet für den Laden.", summaryTr="Dükkânın telefon ve interneti."),
 dict(title="Betriebshaftpflicht Jahresbeitrag", sender="Rhein Versicherung AG", category="versicherung", letterDate=NOV + "21", dueDate=d(14), dueKind="zahlung",
      amount=412.00, status="in_arbeit", priority="mittel", bereich="firma", belegart="eingangsrechnung", rechnungsnr="RV-2027-114", netto=412.00, ustSatz="0", ust=0,
      buchKat="versicherung", summary="Jahresbeitrag für die Betriebshaftpflicht.", summaryTr="İşletme sorumluluk sigortası yıllık primi."),
 dict(title="Rechnung Catering Hochzeit", sender="Aydın Market (an Restaurant Anadolu)", category="rechnung", letterDate=NOV + "24", amount=1011.50, status="warten",
      priority="mittel", bereich="firma", belegart="ausgangsrechnung", rechnungsnr="AM-2026-041", netto=850.00, ustSatz="19", ust=161.50, buchKat="einnahme",
      summary="Unsere Rechnung an Restaurant Anadolu für das Catering.", summaryTr="Restaurant Anadolu'ya catering faturamız."),
 dict(title="Mahnung offene Rechnung", sender="Yıldız Großhandel GmbH", category="mahnung", letterDate=NOV + "26", dueDate=d(-2), dueKind="zahlung", amount=236.81,
      status="neu", priority="hoch", bereich="firma", belegart="mahnung", rechnungsnr="YG-4471",
      summary="Erste Mahnung: 236,81 € sind noch offen.", summaryTr="Birinci ihtar: 236,81 € hâlâ ödenmemiş."),
 dict(title="Umsatzsteuer-Vorauszahlung", sender="Finanzamt Musterstadt", category="behoerde", letterDate=NOV + "28", dueDate=d(9), dueKind="zahlung", amount=1180.00,
      status="neu", priority="hoch", bereich="firma", belegart="bescheid", buchKat="steuern",
      summary="Das Finanzamt setzt die Umsatzsteuer-Vorauszahlung fest.", summaryTr="Vergi dairesi KDV ön ödemesini belirliyor."),
 dict(title="Kassenbon Büromaterial", sender="Baumarkt Nord", category="rechnung", letterDate=NOV + "14", amount=40.00, status="erledigt", priority="niedrig",
      bereich="firma", belegart="quittung", netto=33.61, ustSatz="19", ust=6.39, buchKat="buero", paidAt=NOV + "14", summary="Kassenbon.", summaryTr="Fiş."),
 dict(title="Rechnung Kühltheke", sender="Kältetechnik West", category="rechnung", letterDate="2017-03-10", amount=2380.00, status="erledigt", priority="niedrig",
      bereich="firma", belegart="eingangsrechnung", rechnungsnr="KW-1703", netto=2000.00, ustSatz="19", ust=380.00, buchKat="reparatur", summary="Alte Rechnung.", summaryTr="Eski fatura."),
 dict(title="Kita-Beitrag Dezember", sender="Stadt Musterstadt – Jugendamt", category="behoerde", letterDate=NOV + "20", dueDate=d(4), dueKind="zahlung", amount=164.00,
      status="neu", priority="mittel", bereich="privat", summary="Kita-Beitrag für Dezember.", summaryTr="Aralık ayı kreş ücreti."),
 dict(title="Kfz-Steuer Bescheid", sender="Hauptzollamt Musterstadt", category="behoerde", letterDate=NOV + "11", amount=212.00, status="erledigt", priority="niedrig",
      bereich="privat", summary="Kfz-Steuer für den privaten Wagen.", summaryTr="Özel araba için motorlu taşıt vergisi."),
]
for x in L:
    b = dict(receivedAt=x.get("letterDate"), recipientId="", assigneeId=me, dueSource="", dueCertainty="hoch" if x.get("dueDate") else "", dueRule="",
             dueConfirmed=bool(x.get("dueDate")), senderEmail="", tpl="", purpose="", reference="", keep="", tasks=[], ocrText="", pages=[], reply=None,
             followUp="", createdAt=now, updatedAt=now, createdBy=me, log=[], iban="", dueDate="", dueKind="antwort")
    b.update(x)
    r = c.put("/api/doc/letters/l%s" % secrets.token_hex(5), json=b)
    if r.status_code >= 300: print(r.status_code, r.text)
c.post("/api/mail/connect", json={"email": "murat@example.test", "password": "testpass"})
json.dump({"cookies": dict(c.cookies), "me": me}, open("/home/claude/vid/session.json", "w"))

m = imaplib.IMAP4("127.0.0.1", 1143); m.login("murat@example.test", "testpass")
def add(frm, subj, body, ago_h):
    e = EmailMessage(); e["From"] = frm; e["To"] = "Aydın Market <murat@example.test>"; e["Subject"] = subj
    e["Date"] = formatdate(time.time() - ago_h * 3600, localtime=True); e["Message-ID"] = make_msgid(domain="example.test"); e.set_content(body)
    m.append("INBOX", None, imaplib.Time2Internaldate(time.time() - ago_h * 3600), e.as_bytes())
add("Steuerbüro Becker <kanzlei@steuerbuero-becker.example>", "Unterlagen November", "Guten Tag Herr Aydın,\n\nbitte senden Sie uns bis zum 10. Dezember die Belege für November, damit wir die Umsatzsteuer-Voranmeldung abgeben können.\n\nMit freundlichen Grüßen\nKanzlei Becker", 30)
add("Ihre Bank Kundenservice <sicherheit@ihre-bank-pruefung.example>", "Dringend: Ihr Geschäftskonto wird gesperrt", "Sehr geehrter Kunde,\n\nIhr Konto wird in 24 Stunden gesperrt. Bestätigen Sie sofort Ihre Daten unter http://ihre-bank-pruefung.example/login und geben Sie Ihre PIN und TAN ein.", 20)
add("Restaurant Anadolu <info@restaurant-anadolu.example>", "Anfrage Catering Silvester", "Hallo Herr Aydın,\n\nkönnen Sie uns für Silvester ein Angebot für Catering für 80 Personen machen? Wir bräuchten das Angebot bis Freitag.\n\nViele Grüße\nSelin Kaya", 6)
add("Yıldız Toptan <siparis@yildiz-toptan.example>", "Yeni fiyat listesi", "Merhaba Murat Bey,\n\nAralık ayı için yeni fiyat listemizi ekte bulabilirsiniz. Siparişlerinizi perşembeye kadar verirseniz cuma teslim ediyoruz.\n\nSaygılarımızla\nYıldız Toptan", 3)
print("seeded")
