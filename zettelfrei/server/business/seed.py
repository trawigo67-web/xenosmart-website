import imaplib, time
from email.message import EmailMessage
from email.utils import formatdate, make_msgid
m = imaplib.IMAP4("127.0.0.1", 1143); m.login("baba@example.test","testpass")
print(m.list())
def add(frm, subj, body, folder="INBOX", att=None):
    e=EmailMessage(); e["From"]=frm; e["To"]="Ali Özkan <baba@example.test>"; e["Subject"]=subj; e["Date"]=formatdate(localtime=True); e["Message-ID"]=make_msgid(domain="example.test")
    e.set_content(body)
    if att: e.add_attachment(b"%PDF-1.4 test", maintype="application", subtype="pdf", filename=att)
    m.append(folder, None, imaplib.Time2Internaldate(time.time()), e.as_bytes())
add("Stadtwerke Köln <service@stadtwerke.example>", "Ihre Jahresabrechnung Strom 2026", "Sehr geehrter Herr Özkan,\n\nanbei erhalten Sie Ihre Jahresabrechnung. Der Nachzahlungsbetrag von 184,30 EUR ist bis zum 20.12.2026 fällig.\n\nMit freundlichen Grüßen\nIhre Stadtwerke", att="Abrechnung_2026.pdf")
add("Mehmet Yıldız <mehmet@example.test>", "Pazartesi toplantı", "Selam Ali abi,\n\npazartesi saat 10'da dükkanda buluşalım mı? Yeni malzemeleri konuşuruz.\n\nMehmet")
add("Sparkasse Sicherheit <security@sparkasse-verify.example>", "Dringend: Konto gesperrt", "Ihr Konto wurde gesperrt. Klicken Sie sofort hier: http://sparkasse-verify.example/login und geben Sie Ihre PIN ein.")
add("Müller GmbH <info@mueller.example>", "Angebot Lieferung", "Guten Tag Herr Özkan,\n\nkönnen Sie uns bis Freitag ein Angebot für 20 Kartons senden?\n\nViele Grüße\nAnna Müller")
try: m.create("Sent")
except Exception as e: print(e)
print(m.list())
