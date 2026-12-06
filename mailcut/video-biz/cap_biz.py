"""Nimmt die Bildschirme von Mailcut Business auf (WebKit, iPhone 390x844 @3x) nach shots/<lang>/<name>.jpg"""
import json, sys, os, datetime
from playwright.sync_api import sync_playwright
base = "http://127.0.0.1:8090"; lang = sys.argv[1]; out = f"/home/claude/vid/shots/{lang}"; os.makedirs(out, exist_ok=True)
ses = json.load(open("/home/claude/vid/session.json"))
UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
today = datetime.date.today()
LETTER = {"betreff": "Rechnung Wareneinkauf Lebensmittel", "absender": "Großmarkt Rhein GmbH", "kategorie": "rechnung", "briefdatum": "2026-11-18", "empfaenger": "Murat",
  "zusammenfassung": "Rechnung vom Großmarkt Rhein für Lebensmittel (Reis, Öl, Käse, Tomatenmark, Bulgur). Zu zahlen sind 1.326,80 € innerhalb von 14 Tagen.",
  "zusammenfassungTr": "Großmarkt Rhein'dan gıda alım faturası (pirinç, yağ, peynir, salça, bulgur). 14 gün içinde 1.326,80 € ödenecek.",
  "aufgaben": ["1.326,80 € überweisen"], "frist": {"datum": (today + datetime.timedelta(days=14)).isoformat(), "art": "zahlung", "textstelle": "Zahlbar innerhalb von 14 Tagen ohne Abzug.", "sicherheit": "hoch", "regel": None},
  "betrag": 1326.80, "iban": "DE12500105170648489890", "verwendungszweck": "GR-2026-08812", "aktenzeichen": "40221", "dringlichkeit": "mittel", "istWerbung": False,
  "bereich": "firma", "belegart": "eingangsrechnung", "rechnungsnr": "GR-2026-08812", "netto": 1240.00, "ustSatz": 7, "ust": 86.80, "brutto": 1326.80,
  "ustId": "DE298765432", "buchKat": "wareneinkauf", "leistungsdatum": "2026-11-17", "volltext": "…"}
EX = {
 "tr": {
  "Becker": {"kurz": "Mali müşavirin Kasım ayı belgelerini 10 Aralık'a kadar istiyor. KDV beyannamesini (Umsatzsteuer-Voranmeldung) vermesi için gerekli.", "wichtig": "hoch",
             "tun": ["Kasım belgelerini gönder", "Mailcut'ta Büro → Mali müşavir paketi"], "frist": "10.12.2026", "betrag": "", "warnung": "",
             "vorschlaege": ["Paketi bugün gönderiyorum", "Yarın gönderirim", "Bir sorum var"]},
  "Bank": {"kurz": "Bir banka gibi görünen biri hesabının kapatılacağını söylüyor ve bir linkte PIN ve TAN'ını istiyor.", "wichtig": "hoch", "tun": ["Linke tıklama", "Hiçbir şifre girme", "Emin değilsen bankanı telefonla ara"],
             "frist": "", "betrag": "", "warnung": "Bu büyük ihtimalle dolandırıcılık (phishing). Gerçek bir banka asla e-postayla PIN veya TAN istemez.", "vorschlaege": []},
  "Anadolu": {"kurz": "Restaurant Anadolu yılbaşı için 80 kişilik catering teklifi istiyor. Teklif cumaya kadar lazım.", "wichtig": "hoch", "tun": ["Fiyatı hesapla", "Cumaya kadar teklif gönder"],
             "frist": "Cuma", "betrag": "", "warnung": "", "vorschlaege": ["Teklif gönderiyorum", "Kişi başı fiyat sor", "Maalesef doluyuz"]},
  "Yıldız": {"kurz": "Yıldız Toptan aralık ayının yeni fiyat listesini gönderdi. Perşembeye kadar sipariş verirsen cuma teslim.", "wichtig": "mittel", "tun": ["Perşembeye kadar sipariş ver"],
             "frist": "Perşembe", "betrag": "", "warnung": "", "vorschlaege": ["Sipariş veriyorum", "Teşekkürler"]}},
 "de": {
  "Becker": {"kurz": "Ihr Steuerberater braucht die Belege für November bis zum 10. Dezember – für die Umsatzsteuer-Voranmeldung.", "wichtig": "hoch",
             "tun": ["November-Belege schicken", "In Mailcut: Büro → Paket für Steuerberater"], "frist": "10.12.2026", "betrag": "", "warnung": "",
             "vorschlaege": ["Paket kommt heute", "Ich schicke es morgen", "Ich habe eine Frage"]},
  "Bank": {"kurz": "Jemand, der wie eine Bank aussieht, droht mit Kontosperrung und will PIN und TAN über einen Link.", "wichtig": "hoch", "tun": ["Nicht auf den Link tippen", "Keine Daten eingeben", "Im Zweifel die Bank anrufen"],
             "frist": "", "betrag": "", "warnung": "Sehr wahrscheinlich Betrug (Phishing). Eine echte Bank fragt nie per E-Mail nach PIN oder TAN.", "vorschlaege": []},
  "Anadolu": {"kurz": "Restaurant Anadolu möchte ein Angebot für Silvester-Catering für 80 Personen – bis Freitag.", "wichtig": "hoch", "tun": ["Preis kalkulieren", "Angebot bis Freitag schicken"],
             "frist": "Freitag", "betrag": "", "warnung": "", "vorschlaege": ["Angebot kommt", "Preis pro Person nachfragen", "Leider ausgebucht"]},
  "Yıldız": {"kurz": "Yıldız Toptan schickt die neue Preisliste für Dezember. Bestellung bis Donnerstag = Lieferung Freitag.", "wichtig": "mittel", "tun": ["Bis Donnerstag bestellen"],
             "frist": "Donnerstag", "betrag": "", "warnung": "", "vorschlaege": ["Ich bestelle", "Danke"]}}}
SAY = {"tr": "selin hanım merhaba 80 kişi olur kişi başı 28 euro içecekler hariç menüyü cumartesi gönderirim teşekkürler",
       "de": "Hallo Frau Kaya 80 Personen geht klar 28 Euro pro Person ohne Getränke Menü schicke ich am Samstag danke"}
REPLY = {"betreff": "Re: Anfrage Catering Silvester",
  "text": "Sehr geehrte Frau Kaya,\n\nvielen Dank für Ihre Anfrage. Gerne übernehmen wir das Catering für Silvester für 80 Personen.\n\nDer Preis beträgt 28 € pro Person, ohne Getränke. Den genauen Menüvorschlag sende ich Ihnen am Samstag zu.\n\nMit freundlichen Grüßen\nMurat Aydın\nAydın Market",
  "rueck": {"tr": "Selin Hanım'a teşekkür ediyorsun. 80 kişilik yılbaşı catering'ini üstleniyorsun. Fiyat kişi başı 28 €, içecekler hariç. Menüyü cumartesi gönderiyorsun.",
            "de": "Sie bedanken sich, sagen das Catering für 80 Personen zu, 28 € pro Person ohne Getränke, Menü folgt am Samstag."}, "fehlt": []}

def route_ai(route):
    p = json.loads(route.request.post_data or "{}").get("prompt", "")
    if "MCB:explain" in p:
        von = next((ln for ln in p.split("\n") if ln.startswith("Von:")), "")
        key = next((k for k in ("Becker", "Bank", "Anadolu", "Yıldız") if k in von), "Anadolu"); body = EX[lang][key]
    elif "MCB:write" in p:
        body = {**REPLY, "rueck": REPLY["rueck"][lang]}
    else:
        body = LETTER
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"text": json.dumps(body), "usage": {"scans": {"used": 4, "limit": 300}, "helps": {"used": 9, "limit": 600}, "biz": {"used": 12, "limit": 2000}, "resets": "2027-01-01"}}))

def S(pg, n, wait=500): pg.wait_for_timeout(wait); pg.screenshot(path=f"{out}/{n}.jpg", type="jpeg", quality=92)
def into(pg, sel, block="start"):
    pg.evaluate("([s,b])=>{const e=document.querySelector(s); if(e) e.scrollIntoView({block:b});}", [sel, block])

with sync_playwright() as p:
    b = p.webkit.launch()
    def ctx(auth):
        c = b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=UA, locale={"tr": "tr-TR", "de": "de-DE"}[lang])
        if auth: c.add_cookies([{"name": k, "value": v, "url": base} for k, v in ses["cookies"].items()])
        c.add_init_script("try{localStorage.setItem('pw_lang','%s');localStorage.setItem('mcb_lang','%s')}catch(e){}" % (lang, lang))
        return c
    c = ctx(False); pg = c.new_page(); pg.goto(base + "/business?lang=" + lang); pg.wait_for_selector("#zfAuth"); S(pg, "welcome", 900); c.close()
    c = ctx(True); pg = c.new_page(); pg.route("**/api/ai", route_ai)
    pg.goto(base + "/business#start"); pg.wait_for_selector(".statusc"); S(pg, "start", 1200)
    pg.evaluate("go('briefe')"); S(pg, "briefe")
    pg.locator("[data-bzf=firma]").tap(); S(pg, "briefe_firma")
    pg.locator("[data-bzf=privat]").tap(); S(pg, "briefe_privat")
    pg.locator("[data-bzf='']").tap()
    pg.evaluate("go('fristen')"); S(pg, "fristen")
    pg.evaluate("go('neu')"); S(pg, "neu")
    pg.locator("#fileIn").set_input_files("/home/claude/vid/rechnung.jpg"); pg.wait_for_selector(".thumb img"); S(pg, "foto", 900)
    pg.locator('[data-act="analyze"]').tap(); pg.wait_for_selector("#review"); S(pg, "pruefen", 900)
    into(pg, ".bz-seg", "center"); S(pg, "pruefen2")
    into(pg, '[data-f="ust"]', "center"); S(pg, "pruefen3")
    pg.locator('[data-act="saveDraft"]').tap(); pg.wait_for_selector(".sheet .panel"); pg.wait_for_timeout(2600); S(pg, "brief")
    pg.locator('[data-accgo="pay"]').tap(); pg.wait_for_timeout(900); S(pg, "zahlen")
    pg.locator('[data-acc="pay"] summary').tap(); pg.wait_for_timeout(300)
    try:
        pg.evaluate("()=>{const d=[...document.querySelectorAll('.sheet details')].find(x=>x.querySelector('.bz-seg')); if(d){d.open=true; d.querySelector('summary') && d.dispatchEvent(new Event('toggle'));}}")
        pg.wait_for_timeout(400); into(pg, ".sheet .bz-seg", "start"); S(pg, "brief_beleg")
    except Exception as e: print("beleg", e)
    pg.evaluate("S.openId=null; render && render()"); pg.goto(base + "/business#buero"); pg.wait_for_timeout(1500)
    pg.evaluate("go('buero')"); pg.wait_for_timeout(600)
    pg.select_option("#bzMonth", "2026-11"); S(pg, "buero", 700)
    into(pg, ".bz-tbl", "start"); S(pg, "buero2")
    pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Aufbewahr|Saklama/.test(x.textContent)); if(d){d.open=true;}}")
    pg.wait_for_timeout(300)
    pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Aufbewahr|Saklama/.test(x.textContent)); if(d) d.scrollIntoView({block:'start'});}"); S(pg, "buero3")
    pg.evaluate("go('familie')"); S(pg, "firma")
    pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Team|Ekip/.test(x.querySelector('summary')?.textContent||'')); if(d){d.open=true; d.scrollIntoView({block:'start'});}}")
    S(pg, "firma_team")
    # E-Mail
    pg.goto(base + "/business/mail?lang=" + lang); pg.wait_for_selector(".mi"); S(pg, "m_inbox", 900)
    for key, name in (("Becker", "m_becker"), ("Bank", "m_phish"), ("Anadolu", "m_anadolu")):
        pg.goto(base + "/business/mail?lang=" + lang); pg.wait_for_selector(".mi"); pg.locator(".mi", has_text={"Becker": "Becker", "Bank": "Bank", "Anadolu": "Anadolu"}[key]).first.tap()
        pg.wait_for_selector(".expl .k"); S(pg, name, 700)
    pg.locator(".chip").first.tap(); pg.wait_for_selector("#w_say"); pg.fill("#w_say", SAY[lang]); pg.locator("[data-act=tone][data-v=formell]").tap(); S(pg, "m_write")
    pg.locator("[data-act=make]").tap(); pg.wait_for_selector("#w_body"); S(pg, "m_draft", 700)
    into(pg, ".body", "center"); S(pg, "m_draft2")
    pg.locator("[data-act=send]").tap(); pg.wait_for_selector("[data-act=dosend]"); S(pg, "m_confirm")
    pg.locator("[data-act=dosend]").tap(); pg.wait_for_timeout(1500); S(pg, "m_sent")
    b.close()
print("ok", lang, sorted(os.listdir(out)))
