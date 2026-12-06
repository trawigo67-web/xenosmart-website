# Mailcut Business – Werbevideo (TR/DE, 16:9)

Stand 06.12.2026. Fertige Videos: TR 4:01 (Stimme Doga), DE 4:11 (Stimme Michael Kurzweil), ElevenLabs eleven_v4.
Bei Timur auf dem PC: Desktop → 04 YouTube und Videos → Mailcut Videos → Business.

Ablauf:
1. Lokaler Mailcut-Server (Arbeitskopie von zettelfrei-server.tar.gz) mit `MAIL_TEST=1 AI_PROVIDER=mock`, Test-IMAP (pymap) und SMTP.
2. `run_cap.sh tr|de`: frische Demo-Firma „Aydın Market“ (`seed_biz.py`, alle Namen erfunden), Bildschirme mit WebKit als iPhone (`cap_biz.py`, KI-Antworten im Test fest vorgegeben).
3. Ton: `audio/el/<name>_a|b.mp3` (ElevenLabs, Texte aus `scripts_biz.py`), zusammengesetzt + loudnorm −16 LUFS → `audio/biz_<lang>.mp3`.
4. `whisper_align.py biz_tr|biz_de`: Wortzeiten (faster-whisper small) → Absatz- und Untertitelzeiten.
5. `render_biz.py biz_tr|biz_de` (Szenen aus `cfg_biz.py`, gezeichnet in `stage_biz.html`; unveränderte Bilder werden nicht neu aufgenommen → ca. 3 Min. je Video).
`tts_piper.py` nur für Probe-Ton (Piper Thorsten DE ist CC0; die türkische dfki-Stimme ist nicht-kommerziell → nicht für Veröffentlichung).
