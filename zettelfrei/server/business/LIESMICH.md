# Mailcut Business

- **https://mailcut.app/business** → die ganze Mailcut-App als Business-Fassung für Läden, Handwerker, kleine Firmen
  (gebaut mit `patch_biz_app.py` + `biz_module.js` aus der Live-`index.html`; Datei `business-app.html`)
- **https://mailcut.app/business/mail** → E-Mail-Postfach mit KI (Datei `business.html`, Quelle `business.src.html`)
Beide als eine App installierbar (Manifest `business.webmanifest`, Symbol `biz-icon.svg`).

## Business-App (zusätzlich zu allem aus Mailcut)
- Bereich Firma / Privat je Brief (KI schlägt vor), Filter in „Briefe“
- Belegdaten: Belegart, Rechnungs-Nr., Netto, USt-Satz, USt, Kategorie, Leistungsdatum, USt-IdNr., Bezahlt am (KI liest sie aus)
- „Büro & Steuerberater“: Monat wählen, Ausgaben/Vorsteuer, Einnahmen/USt, offene Rechnungen, ZIP-Paket (CSV + alle Fotos/PDFs), nur CSV
- Aufbewahrungsfristen (8 J. Buchungsbelege, 6 J. Geschäftsbriefe, 10 J. Bescheide als Empfehlung; Ende des Kalenderjahres)
- Rollen Mitarbeiter / Steuerberater: sehen nur Firmenpost (Ansichtsfilter in der App, keine Server-Sperre)
- Firma statt Familie, eigene Startseite und Anmeldeseite (DE/TR/EN), Betreiber-Firma (ADMIN_EMAILS) = Pro-Kontingent, immer aktiv

## E-Mail-Oberfläche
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
2. `python3 build_biz.py app/static/business.html` und `python3 patch_biz_app.py app/static/index.html app/static/business-app.html`
3. Symbole: `biz-icon.svg` → PNG 192/512/180 (cairosvg, ohne runde Ecken)
4. Paket packen, `bash ../mark-deploy.sh "Text"`, committen, pushen → Auto-Update

## Lokal testen
`pymap --port 1143 --no-tls dict --demo-user baba@example.test --demo-password testpass`, `python3 smtpd.py`, `python3 seed.py`,
Server mit `MAIL_TEST=1 AI_PROVIDER=mock SECURE_COOKIE=0`, dann `ui_test.py` / `ui_connect.py` (Playwright).
