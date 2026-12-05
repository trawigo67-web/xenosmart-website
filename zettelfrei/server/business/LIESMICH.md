# Mailcut Business (E-Mail-Oberfläche)

Live unter **https://app.mailcut.de/business** (als App installierbar: eigenes Manifest, Symbol `biz-icon.svg`).
Gleiche Konten wie die Mailcut-Familien-App; E-Mail-Postfach per App-Passwort (IMAP/SMTP) wie bisher.

## Funktionen
- Posteingang und „Gesendet“, Suche (auch mit ü/ş/ı), ältere E-Mails nachladen, beim Öffnen als gelesen markieren
- „Erklär mir das“: KI erklärt jede E-Mail in DE/TR/EN, Wichtigkeit, Frist, Betrag, Betrugswarnung, Schnell-Antworten (automatisch, abschaltbar)
- Antworten / Allen antworten / Weiterleiten / Neue E-Mail: sprechen oder tippen (TR/DE/EN), Ton, Sprache der E-Mail;
  KI schreibt die E-Mail, zeigt Rückübersetzung und was fehlt; „Ändern lassen“; Senden nur nach „Ja, senden“
- Unterschrift, Schriftgröße (3 Stufen), Vorlesen, Anhänge öffnen, Entwürfe bleiben erhalten
- Eigenes KI-Kontingent `biz` (Haiku): Test 150, Familie 600, Pro 2000 pro Monat (Umgebungsvariablen BIZ_LIMIT_*)
- Familien eines Admins (ADMIN_EMAILS) sind immer aktiv (keine Testphasen-Sperre)

## Bauen
1. `python3 patch_main.py app/main.py` (auf die main.py vor dem 06.12.2026)
2. `python3 build_biz.py app/static/business.html`
3. Symbole: `biz-icon.svg` → PNG 192/512/180 (cairosvg, ohne runde Ecken)
4. Paket packen, `bash ../mark-deploy.sh "Text"`, committen, pushen → Auto-Update

## Lokal testen
`pymap --port 1143 --no-tls dict --demo-user baba@example.test --demo-password testpass`, `python3 smtpd.py`, `python3 seed.py`,
Server mit `MAIL_TEST=1 AI_PROVIDER=mock SECURE_COOKIE=0`, dann `ui_test.py` / `ui_connect.py` (Playwright).
