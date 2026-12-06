import re, subprocess
from scripts_biz import N
OFF = 0.5; TAIL = 2.0

def weight(txt):
    w = 0
    for ch in txt:
        if ch.isalnum(): w += 1
        elif ch in '.?!': w += 7
        elif ch in ',:;–': w += 3.5
    return w

def cuts(k):
    f = f'audio/{k}.mp3'
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
    r = subprocess.run(['ffmpeg', '-i', f, '-af', 'silencedetect=noise=-32dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    sil = list(zip(st, en))
    lead = sil[0][1] if sil and sil[0][0] < 0.05 else 0
    tail = sil[-1][0] if sil and sil[-1][1] > dur - 0.05 else dur
    paras = N[k].split('\n\n'); ws = [weight(p) for p in paras]; tot = sum(ws); acc = 0; out = [0]
    for p, w in zip(paras[:-1], ws[:-1]):
        acc += w; est = lead + (tail - lead) * acc / tot
        cand = [(s, e) for s, e in sil if abs((s + e) / 2 - est) < 2.5 and s > 0.2]
        if cand:
            s, e = max(cand, key=lambda x: (x[1] - x[0]) - 0.2 * abs((x[0] + x[1]) / 2 - est))
            out.append(round((s + e) / 2, 2))
        else: out.append(round(est, 2))
    out.append(round(dur, 2)); return out

def sil_of(f, d=0.12):
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
    r = subprocess.run(['ffmpeg', '-i', f, '-af', f'silencedetect=noise=-32dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return dur, list(zip(st, en))

def cuts_parts(k, nA=11, gap=0.9):
    """Absatzgrenzen je Teil (a/b) an der längsten Pause nahe der Schätzung; Teil b beginnt nach a + gap."""
    paras = N[k].split('\n\n'); out = [0]; off = 0; report = []
    for part, ps in (('a', paras[:nA]), ('b', paras[nA:])):
        dur, sil = sil_of(f'audio/el/{k}_{part}.mp3')
        lead = sil[0][1] if sil and sil[0][0] < 0.05 else 0
        tail = sil[-1][0] if sil and sil[-1][1] > dur - 0.05 else dur
        ws = [weight(p) for p in ps]; tot = sum(ws); acc = 0; last = lead
        for w in ws[:-1]:
            acc += w; est = lead + (tail - lead) * acc / tot
            cand = [(s, e) for s, e in sil if abs((s + e) / 2 - est) < 5 and s > last + 1.0 and e < tail]
            if cand:
                s_, e_ = max(cand, key=lambda x: (x[1] - x[0]) - 0.04 * abs((x[0] + x[1]) / 2 - est))
                c = (s_ + e_) / 2; report.append(round(e_ - s_, 2))
            else: c = est; report.append(None)
            out.append(round(off + c, 2)); last = c
        if part == 'a': out.append(round(dur + gap / 2, 2)); off = dur + gap
        else: out.append(round(off + dur, 2))
    return out, report

def cuts_final(k):
    """Absatzgrenzen: Whisper-Wortzeiten (audio/<k>.starts.json), an die nächste Pause gerückt; Lücken aus cuts_parts."""
    import json, os
    alt = cuts_parts(k)[0]
    dur, sil = sil_of(f'audio/{k}.mp3', 0.08)
    w = json.load(open(f'audio/{k}.starts.json')) if os.path.exists(f'audio/{k}.starts.json') else [None] * (len(alt) - 1)
    out = []
    for i, x in enumerate(w):
        if x is None: x = alt[i]
        if i:
            near = [(a + b) / 2 for a, b in sil if abs((a + b) / 2 - x) < 0.6]
            if near: x = min(near, key=lambda c: abs(c - x))
        out.append(round(x, 2))
    out[0] = 0; out.append(round(dur, 2))
    assert all(b > a for a, b in zip(out, out[1:])), out
    return out

_W = {}
def _norm(w):
    import unicodedata
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', w.lower().replace('ı', 'i')).encode('ascii', 'ignore').decode())
def _word_start(k, text, a, b):
    import json, os
    if k not in _W: _W[k] = json.load(open(f'audio/{k}.words.json')) if os.path.exists(f'audio/{k}.words.json') else []
    ws = [w for w in _W[k] if a - 0.3 <= w[1] <= b + 0.3]
    first = [_norm(x) for x in text.replace('Mailcut', 'Meylkat' if k.endswith('tr') else 'Mailcut').split()[:3] if _norm(x)]
    best = None
    for i in range(len(ws)):
        sc = sum(1 for j, f in enumerate(first) if i + j < len(ws) and (ws[i + j][0] == f or ws[i + j][0][:4] == f[:4]))
        if sc >= min(2, len(first)) and (best is None or sc > best[0]): best = (sc, ws[i][1])
    return best[1] if best else None

def caps(k, T):
    out = []
    for i, p in enumerate(N[k].split('\n\n')):
        p = p.replace('Meylkat', 'Mailcut')
        parts = re.split(r'(?<=[.?!])\s+', p) if len(p) > 80 else [p]
        q = []
        for x in parts:
            if len(x) > 92:
                cs = [m.end() for m in re.finditer(r'(, | – |: |; )', x)]
                if cs:
                    c = min(cs, key=lambda i: abs(i - len(x) / 2)); q += [x[:c].rstrip(' –;').rstrip(), x[c:]]; continue
            q.append(x)
        m = []
        for s in q:
            if m and (len(s) < 22 or len(m[-1]) < 22) and len(m[-1]) + len(s) < 85: m[-1] += ' ' + s
            else: m.append(s)
        ws = [weight(s) for s in m]; tot = sum(ws); a = T[i]; span = T[i + 1] - T[i]
        est = []; acc = a
        for w in ws: acc += span * w / tot; est.append(acc)
        bounds = [a]
        for j, s in enumerate(m[1:], 1):
            b = est[j - 1]; wt = _word_start(k, s, T[i] - OFF, T[i + 1] - OFF)
            if wt is not None and bounds[-1] + 0.6 < wt + OFF < T[i + 1] - 0.4: b = wt + OFF - 0.08
            bounds.append(b)
        bounds.append(T[i + 1])
        for j, s in enumerate(m):
            out.append({'t0': round(bounds[j], 2), 't1': round(bounds[j + 1], 2), 'text': s})
    return out

S = {
 'tr': dict(
  p_h='Dükkân, atölye, küçük firma?', p_s='Faturalar, vergi dairesi, ihtarlar, sigortalar …', stamp='SON TARİH!',
  g_s='Mailcut’ın bütün gücü – ticarethaneler için',
  tiles=[('📷', 'Fotoğrafla, KI okusun'), ('🏢', 'Firma ve özel ayrı'), ('💶', 'Net, KDV, brüt otomatik'), ('⏰', 'Hiçbir süre kaçmaz'),
         ('📦', 'Mali müşavir paketi'), ('🗄️', 'Saklama süreleri'), ('👥', 'Ekip ve roller'), ('✉️', 'Akıllı e-posta kutusu')],
  k_start='Ana sayfa', h_start='Ne acil? Tek bakışta.', b_start=['Süresi geçen en üstte, kırmızı', 'Sıradaki işler', 'Her mektupta etiket: Firma / Özel'],
  c_over=('Süresi geçti', '1 mektup'), c_tag=('Etiket', 'Firma · Özel'),
  k_cap='Yeni fatura', h_cap='Fotoğrafını çek', b_cap=['Tek dokunuşla kamera', 'Birden fazla sayfa', 'PDF de olur'],
  k_ai='Yapay zekâ', h_ai='Fatura kendiliğinden okunur', b_ai=['Gönderen, tutar, son tarih', 'Belge türü ve fatura no', 'Net · KDV oranı · KDV', 'Muhasebe kategorisi'],
  c_nr=('Fatura no', 'GR-2026-08812'), c_net=('Net', '1.240,00 €'), c_vat=('KDV %7', '86,80 €'), c_kat=('Kategori', 'Mal alımı'),
  k_area='Firma / Özel', h_area='Dükkân ve ev postası ayrı', b_area=['Tek dokunuş', 'KI kendisi önerir', 'Asla karışmaz'],
  k_brief='Mektup', h_brief='Açık ve net', b_brief=['Ne zamana kadar', 'Ne kadar', 'Ne yapmalı – Türkçe', 'Sesli okuma'],
  c_due=('Son tarih', '14 gün sonra'), c_amt=('Tutar', '1.326,80 €'),
  k_pay='Ödeme', h_pay='QR kodla öde', b_pay=['Banka uygulamasıyla tara', 'IBAN, tutar, açıklama hazır', 'Yazmak yok, hata yok'],
  k_list='Mektuplar', h_list='Hepsi düzenli', b_list=['Hepsi', 'Sadece firma', 'Sadece özel'],
  k_fr='Süreler', h_fr='Hiçbir süre kaçmaz', b_fr=['Süresi geçenler', 'Bu hafta', 'Sonraki 30 gün'],
  k_bu='Büro', h_bu='Büro ve mali müşavir', b_bu=['Ay seç', 'Giderler + indirilecek KDV', 'Gelirler + hesaplanan KDV', 'Ödenmemiş faturalar'],
  c_in=('Giderler net', '2.045,19 €'), c_vst=('İndirilecek KDV', '161,51 €'), c_out=('Gelirler net', '850,00 €'), c_ust=('Hesaplanan KDV', '161,50 €'),
  k_zip='Ay sonu', h_zip='Tek düğme: mali müşavir paketi', b_zip=['Excel tablosu', 'Bütün fatura fotoğrafları', 'E-postayla gönder – bitti'],
  k_ret='Saklama', h_ret='Ne kadar saklamalı?', b_ret=['Faturalar: 8 yıl', 'İş yazışmaları: 6 yıl', 'Yıl sonundan itibaren', 'Süresi dolanlar ayrıca'],
  c_r1=('Faturalar', '8 yıl'), c_r2=('İş yazışmaları', '6 yıl'),
  k_team='Ekip', h_team='Ekip ve mali müşavir', b_team=['Davet koduyla ekle', 'Çalışan: sadece firma postası', 'Mali müşavir: sadece firma postası', 'Özel posta sizde kalır'],
  c_t1=('Ayşe', 'Çalışan'), c_t2=('Steuerbüro Becker', 'Mali müşavir'),
  k_mail='E-posta', h_mail='Kendi e-posta kutunuz', b_mail=['Gmail, GMX, Web.de …', 'Gelen ve gönderilenler', 'Arama'],
  h_mx='Her e-posta açıklanır', b_mx=['Kendi dilinizde', 'Kim, ne istiyor, ne zamana kadar', 'Ne yapmalı'],
  h_ph='Sizi korur', b_ph=['Sahte e-postaya kırmızı uyarı', 'Linke tıklamayın', 'Şifre girmeyin'], c_ph=('Uyarı', 'Dolandırıcılık!'),
  h_say='Konuşun, Mailcut yazsın', b_say=['Türkçe konuşun ya da yazın', 'Üslup: resmî, kısa, samimi'],
  h_dr='Düzgün Almanca e-posta', b_dr=['Hatasız ve kibar', 'Altında Türkçesi', 'Eksik varsa uyarır'],
  h_send='Kontrol sizde', b_send=['Kendiliğinden hiçbir şey gitmez', '„Evet, gönder“ deyince gider'],
  h_lang='Türkçe · Almanca · İngilizce', s_lang='Telefonda uygulama gibi, bilgisayarda tarayıcıda',
  chipsL=[('Sunucu', 'Almanya 🇩🇪'), ('Cihaz', 'iPhone · Android · PC')],
  tag='İş postası kontrol altında', trial='30 gün ücretsiz',
  zipName='Mailcut-Aydin_Market-2026-11.zip', ftab='Tablo', fphoto='Fotoğraf',
  cols=['Tarih', 'Gönderen', 'Net', 'KDV', 'Brüt']),
 'de': dict(
  p_h='Laden, Werkstatt, kleine Firma?', p_s='Rechnungen, Finanzamt, Mahnungen, Versicherungen …', stamp='FRIST!',
  g_s='Die ganze Kraft von Mailcut – für Betriebe',
  tiles=[('📷', 'Fotografieren, KI liest'), ('🏢', 'Firma und privat getrennt'), ('💶', 'Netto, USt, Brutto automatisch'), ('⏰', 'Keine Frist verpassen'),
         ('📦', 'Paket für den Steuerberater'), ('🗄️', 'Aufbewahrungsfristen'), ('👥', 'Team und Rollen'), ('✉️', 'Kluges E-Mail-Postfach')],
  k_start='Start', h_start='Was ist dringend? Auf einen Blick.', b_start=['Überfälliges ganz oben, in Rot', 'Was als Nächstes dran ist', 'Jeder Brief mit Etikett: Firma / Privat'],
  c_over=('Überfällig', '1 Brief'), c_tag=('Etikett', 'Firma · Privat'),
  k_cap='Neue Rechnung', h_cap='Einfach fotografieren', b_cap=['Ein Tipp öffnet die Kamera', 'Mehrere Seiten', 'Auch PDF'],
  k_ai='KI', h_ai='Die Rechnung liest sich selbst', b_ai=['Absender, Betrag, Frist', 'Belegart und Rechnungsnummer', 'Netto · USt-Satz · USt', 'Buchungskategorie'],
  c_nr=('Rechnungs-Nr.', 'GR-2026-08812'), c_net=('Netto', '1.240,00 €'), c_vat=('USt 7 %', '86,80 €'), c_kat=('Kategorie', 'Wareneinkauf'),
  k_area='Firma / Privat', h_area='Laden und Zuhause getrennt', b_area=['Ein Tipp', 'Die KI schlägt es vor', 'Nichts mischt sich'],
  k_brief='Brief', h_brief='Klar und deutlich', b_brief=['Bis wann', 'Wie viel', 'Was zu tun ist – in Ihrer Sprache', 'Vorlesen'],
  c_due=('Frist', 'In 14 Tagen'), c_amt=('Betrag', '1.326,80 €'),
  k_pay='Bezahlen', h_pay='Bezahlen per QR-Code', b_pay=['Mit der Banking-App scannen', 'IBAN, Betrag, Zweck fertig', 'Kein Abtippen'],
  k_list='Briefe', h_list='Alles geordnet', b_list=['Alle', 'Nur Firma', 'Nur privat'],
  k_fr='Fristen', h_fr='Keine Frist verpassen', b_fr=['Überfällig', 'Diese Woche', 'Die nächsten 30 Tage'],
  k_bu='Büro', h_bu='Büro & Steuerberater', b_bu=['Monat wählen', 'Ausgaben + Vorsteuer', 'Einnahmen + Umsatzsteuer', 'Offene Rechnungen'],
  c_in=('Ausgaben netto', '2.045,19 €'), c_vst=('Vorsteuer', '161,51 €'), c_out=('Einnahmen netto', '850,00 €'), c_ust=('Umsatzsteuer', '161,50 €'),
  k_zip='Monatsende', h_zip='Ein Knopf: Paket für den Steuerberater', b_zip=['Excel-Tabelle', 'Alle Belegfotos', 'Per E-Mail – fertig'],
  k_ret='Aufbewahrung', h_ret='Wie lange aufbewahren?', b_ret=['Rechnungen: 8 Jahre', 'Geschäftsbriefe: 6 Jahre', 'Ab Ende des Jahres', 'Abgelaufenes extra'],
  c_r1=('Rechnungen', '8 Jahre'), c_r2=('Geschäftsbriefe', '6 Jahre'),
  k_team='Team', h_team='Team und Steuerberater', b_team=['Mit Einladungscode', 'Mitarbeiter: nur Firmenpost', 'Steuerberater: nur Firmenpost', 'Private Post bleibt bei Ihnen'],
  c_t1=('Ayşe', 'Mitarbeiter'), c_t2=('Steuerbüro Becker', 'Steuerberater'),
  k_mail='E-Mail', h_mail='Ihr eigenes Postfach', b_mail=['Gmail, GMX, Web.de …', 'Posteingang und Gesendet', 'Suche'],
  h_mx='Jede E-Mail erklärt', b_mx=['In Ihrer Sprache', 'Wer, was, bis wann', 'Was zu tun ist'],
  h_ph='Mailcut schützt Sie', b_ph=['Rote Warnung bei Betrug', 'Nicht auf den Link tippen', 'Keine Daten eingeben'], c_ph=('Warnung', 'Betrug!'),
  h_say='Sprechen – Mailcut schreibt', b_say=['Sprechen oder tippen', 'Ton: förmlich, kurz, freundlich'],
  h_dr='Saubere E-Mail', b_dr=['Fehlerfrei und höflich', 'Darunter in Ihrer Sprache', 'Hinweis, wenn etwas fehlt'],
  h_send='Sie haben die Kontrolle', b_send=['Nichts geht von allein raus', 'Erst „Ja, senden“'],
  h_lang='Deutsch · Türkçe · English', s_lang='Auf dem Handy wie eine App, am PC im Browser',
  chipsL=[('Server', 'Deutschland 🇩🇪'), ('Geräte', 'iPhone · Android · PC')],
  tag='Geschäftspost im Griff', trial='30 Tage kostenlos',
  zipName='Mailcut-Aydin_Market-2026-11.zip', ftab='Tabelle', fphoto='Foto',
  cols=['Datum', 'Absender', 'Netto', 'USt', 'Brutto'])}

ROWS = [('03.11.', 'TeleNet Business', '49,58', '9,42', '59,00'), ('05.11.', 'Stadtwerke Musterstadt', '310,00', '58,90', '368,90'),
        ('14.11.', 'Baumarkt Nord', '33,61', '6,39', '40,00'), ('18.11.', 'Großmarkt Rhein GmbH', '1.240,00', '86,80', '1.326,80'),
        ('21.11.', 'Rhein Versicherung AG', '412,00', '0,00', '412,00'), ('24.11.', 'Restaurant Anadolu', '850,00', '161,50', '1.011,50')]
FILES = ['2026-11-03_TeleNet_Business_1.jpg', '2026-11-05_Stadtwerke_Musterstadt_1.jpg', '2026-11-14_Baumarkt_Nord_1.jpg',
         '2026-11-18_Grossmarkt_Rhein_GmbH_1.jpg', '2026-11-21_Rhein_Versicherung_AG_1.jpg', '2026-11-24_Aydin_Market_1.pdf']

def build(name):
    kind, lang = name.split('_'); s = S[lang]; c = cuts_final(name)
    T = [0] + [round(x + OFF, 2) for x in c[1:]]
    n = lambda i: T[i]
    ph = lambda i, kick, h, bul, screens, taps=(), chips=(): dict(t0=n(i), kind='phone', kick=kick, h=h, bullets=bul, screens=list(screens), taps=list(taps), chips=list(chips))
    ch = lambda at, side, y, lv, cls='': dict(at=round(at, 2), side=side, y=y, label=lv[0], value=lv[1], cls=cls)
    sc = [
      dict(t0=0, kind='papers', bg='dark', h=s['p_h'], s=s['p_s'], stamp=s['stamp'], stampAt=round(n(0) + (n(1) - n(0)) * .7, 2)),
      dict(t0=n(1), kind='grid', bg='dark', s=s['g_s'], tiles=s['tiles'], gap=round(max(.35, min(.7, (n(2) - n(1) - 2.2) / 8)), 2)),
      ph(2, s['k_start'], s['h_start'], s['b_start'], [dict(src='start')], chips=[ch(n(2) + 2.0, 'l', 165, s['c_over'], 'red'), ch(n(2) + 4.0, 'l', 345, s['c_tag'])]),
      ph(3, s['k_cap'], s['h_cap'], s['b_cap'], [dict(src='start'), dict(src='neu', at=n(3) + 1.3), dict(src='foto', at=n(3) + 3.2)], [dict(at=n(3) + 1.0, x=195, y=290), dict(at=n(3) + 2.9, x=195, y=312)]),
      ph(4, s['k_ai'], s['h_ai'], s['b_ai'], [dict(src='foto'), dict(src='pruefen', at=n(4) + 1.3), dict(src='pruefen3', at=n(4) + 5.0)], [dict(at=n(4) + 1.0, x=195, y=405)],
         [ch(n(4) + 6.0, 'l', 130, s['c_nr']), ch(n(4) + 7.0, 'l', 300, s['c_net'], 'warn'), ch(n(4) + 8.0, 'l', 470, s['c_vat'], 'warn'), ch(n(4) + 9.0, 'l', 640, s['c_kat'])]),
      ph(5, s['k_area'], s['h_area'], s['b_area'], [dict(src='pruefen2')], [dict(at=n(5) + 1.5, x=121, y=453), dict(at=n(5) + 3.5, x=121, y=453)]),
      ph(6, s['k_brief'], s['h_brief'], s['b_brief'], [dict(src='brief')], chips=[ch(n(6) + 1.6, 'l', 190, s['c_due'], 'warn'), ch(n(6) + 2.6, 'l', 360, s['c_amt'])]),
      ph(7, s['k_pay'], s['h_pay'], s['b_pay'], [dict(src='brief'), dict(src='zahlen', at=n(7) + 1.2)]),
      ph(8, s['k_list'], s['h_list'], s['b_list'], [dict(src='briefe'), dict(src='briefe_firma', at=n(8) + 2.2), dict(src='briefe_privat', at=n(8) + 4.4)], [dict(at=n(8) + 1.9, x=146, y=292), dict(at=n(8) + 4.1, x=248, y=292)]),
      ph(9, s['k_fr'], s['h_fr'], s['b_fr'], [dict(src='fristen')]),
      ph(10, s['k_bu'], s['h_bu'], s['b_bu'], [dict(src='buero')], chips=[ch(n(10) + 3.0, 'l', 290, s['c_in']), ch(n(10) + 4.0, 'l', 440, s['c_vst']), ch(n(10) + 5.0, 'r', 290, s['c_out']), ch(n(10) + 6.0, 'r', 440, s['c_ust'])]),
      dict(t0=n(11), kind='zip', kick=s['k_zip'], h=s['h_zip'], bullets=s['b_zip'], screens=[dict(src='buero')], taps=[dict(at=n(11) + 1.0, x=195, y=550)],
           zipAt=round(n(11) + 1.7, 2), zipName=s['zipName'], files=[('📊', s['zipName'].replace('.zip', '.csv'), s['ftab'])] + [('🖼️', f, s['fphoto'] if f.endswith('jpg') else 'PDF') for f in FILES[:3]] + [('…', '+ 3', '')],
           tblAt=round(n(11) + 4.5, 2), cols=s['cols'], rows=[list(r) for r in ROWS]),
      ph(12, s['k_ret'], s['h_ret'], s['b_ret'], [dict(src='buero3')], chips=[ch(n(12) + 3.5, 'l', 160, s['c_r1'], 'warn'), ch(n(12) + 4.6, 'l', 330, s['c_r2'])]),
      ph(13, s['k_team'], s['h_team'], s['b_team'], [dict(src='firma'), dict(src='firma_team', at=n(13) + 2.4)], chips=[ch(n(13) + 4.0, 'r', 300, s['c_t1']), ch(n(13) + 5.2, 'r', 600, s['c_t2'], 'warn')]),
      ph(14, s['k_mail'], s['h_mail'], s['b_mail'], [dict(src='m_inbox')]),
      ph(15, s['k_mail'], s['h_mx'], s['b_mx'], [dict(src='m_inbox'), dict(src='m_becker', at=n(15) + 1.1)], [dict(at=n(15) + 0.8, x=150, y=494)]),
      ph(16, s['k_mail'], s['h_ph'], s['b_ph'], [dict(src='m_phish')], chips=[ch(n(16) + 1.2, 'l', 340, s['c_ph'], 'red')]),
      ph(17, s['k_mail'], s['h_say'], s['b_say'], [dict(src='m_anadolu'), dict(src='m_write', at=n(17) + 1.6)], [dict(at=n(17) + 3.4, x=330, y=340), dict(at=n(17) + 5.6, x=152, y=757)]),
      ph(18, s['k_mail'], s['h_dr'], s['b_dr'], [dict(src='m_draft'), dict(src='m_draft2', at=n(18) + 3.2)]),
      ph(19, s['k_mail'], s['h_send'], s['b_send'], [dict(src='m_draft2'), dict(src='m_confirm', at=n(19) + 1.1), dict(src='m_sent', at=n(19) + 3.1)], [dict(at=n(19) + 0.8, x=195, y=604), dict(at=n(19) + 2.8, x=195, y=715)]),
      dict(t0=n(20), kind='langs', h=s['h_lang'], s=s['s_lang'], names=['Türkçe', 'Deutsch', 'English'] if lang == 'tr' else ['Deutsch', 'Türkçe', 'English'],
           shots=[['start', 'tr' if lang == 'de' else 'de'], ['m_inbox', lang], ['welcome', lang]], chipsL=s['chipsL'], langs=[lang, lang, lang]),
      dict(t0=n(21), kind='logo', bg='dark', tag=s['tag'], url='mailcut.app/business', trial=s['trial'])]
    W, H = 1920, 1080
    return dict(name=name, fmt='h', W=W, H=H, lang=lang, scenes=sc, caps=caps(name, T), total=round(T[-1] + TAIL, 2), src='', off=OFF)

if __name__ == '__main__':
    import sys
    c = build(sys.argv[1]); print(c['total'], [x['t0'] for x in c['scenes']], len(c['caps']))
