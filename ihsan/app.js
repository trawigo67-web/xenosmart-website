/* Auftragsleser für Toolcar / IG-Trade24
 * Liest Auftragsbestätigungen (Foto oder PDF, auch Handschrift) mit einer KI,
 * prüft sie (zweiter Durchgang + Rechenprüfung), lässt alles von Hand korrigieren/anlegen
 * und erzeugt eine saubere Auftragsbestätigung zum Senden (PDF, WhatsApp, E-Mail).
 * Alle Daten und der KI-Schlüssel bleiben nur auf diesem Gerät (IndexedDB / localStorage). */
'use strict';

/* ---------- Sprache ---------- */
const T = {
  de: {
    archiv: 'Archiv', einstellungen: 'Einstellungen', foto: 'Foto aufnehmen', datei: 'Datei / PDF wählen', manuell: 'Manuell eingeben',
    willkommen: 'Auftragsbestätigung einlesen', zuletzt: 'Zuletzt bearbeitet', keine: 'Noch keine Aufträge gespeichert.',
    nokey: 'Für das automatische Lesen einmal unter „Einstellungen“ den KI-Schlüssel eintragen. Manuelles Eingeben geht immer.',
    suche: 'Suchen (Kunde, Nr., Artikel …)', kunde: 'Kunde', auftrag: 'Auftrag', positionen: 'Positionen', summen: 'Summen', pruefung: 'Prüfung',
    auftragsnr: 'Auftrags-Nr.', datum: 'Datum', kunde_name: 'Name', kunde_firma: 'Firma', kunde_strasse: 'Straße / Nr.', kunde_plz_ort: 'PLZ / Ort',
    kunde_tel: 'Telefon', kunde_email: 'E-Mail', liefer_adresse: 'Lieferadresse (falls abweichend)', liefertermin: 'Liefertermin', zahlungsart: 'Zahlungsart',
    anzahlung: 'Anzahlung (€)', bemerkung: 'Bemerkung', artnr: 'Art.-Nr.', bez: 'Bezeichnung', menge: 'Menge', einheit: 'Einh.', preis: 'Einzelpreis', rabatt: 'Rabatt %', gesamt: 'Gesamt',
    netto: 'Netto (€)', mwst_satz: 'MwSt-Satz %', mwst: 'MwSt (€)', brutto: 'Brutto / Gesamt (€)', preise_sind: 'Preise in den Positionen sind',
    p_brutto: 'Brutto (inkl. MwSt)', p_netto: 'Netto (zzgl. MwSt)', zeile: '+ Position', neu_lesen: 'Erneut lesen', speichern: 'Speichern',
    geprueft: 'Geprüft ✓', vorschau: 'Vorschau / PDF', zurueck: '← Zurück', loeschen: 'Löschen', orig: 'Original', kein_bild: 'Kein Bild – manuell angelegt. Foto/PDF kann trotzdem hinzugefügt werden.',
    bild_dazu: '+ Foto/PDF', legende_u: 'unsicher gelesen – bitte mit Original vergleichen', legende_f: 'Rechnung stimmt nicht',
    lesen1: 'KI liest das Dokument …', lesen2: 'Zweiter Durchgang: KI prüft jede Zahl …', pdf_seiten: 'PDF wird vorbereitet …',
    gespeichert: 'Gespeichert', fehler: 'Fehler', st_entwurf: 'Entwurf', st_geprueft: 'Geprüft', st_gesendet: 'Gesendet',
    pdf_laden: 'PDF herunterladen', teilen: 'Teilen (PDF)', whatsapp: 'WhatsApp', email: 'E-Mail', drucken: 'Drucken',
    korrekturen: 'Beim zweiten Durchgang korrigiert:', rohtext: 'Vollständige Abschrift (so wie gelesen)', unsicher_offen: 'Gelb markierte Felder noch prüfen',
    ok_alles: 'Rechnung und Pflichtfelder in Ordnung', frag_loeschen: 'Diesen Auftrag wirklich löschen?', erst_pruefen: 'Es sind noch gelbe/rote Felder offen. Trotzdem fortfahren?',
    ab: 'Auftragsbestätigung', pos: 'Pos.', zw: 'Zwischensumme', inkl: 'enthaltene MwSt', zzgl: 'zzgl. MwSt', gesamtbetrag: 'Gesamtbetrag', anz: 'Anzahlung', rest: 'Restbetrag',
    lieferung: 'Liefertermin', zahlung: 'Zahlungsart', danke: 'Vielen Dank für Ihren Auftrag!', anrede: 'Sehr geehrte Damen und Herren,\n\nanbei erhalten Sie die Bestätigung Ihres Auftrags.',
    s_ki: 'KI zum Lesen', s_anbieter: 'Anbieter', s_key: 'Schlüssel (API-Key)', s_modell: 'Modell', s_doppelt: 'Doppelt prüfen (zweiter Durchgang, sicherer, etwas langsamer)',
    s_firma: 'Firmendaten auf der Auftragsbestätigung', s_firmenname: 'Firmenname', s_inhaber: 'Inhaber', s_adresse: 'Adresse', s_tel: 'Telefon', s_mail: 'E-Mail', s_ust: 'USt-IdNr.', s_bank: 'Bankverbindung (optional)', s_fuss: 'Fußtext (optional)',
    s_test: 'Verbindung testen', s_sicher: 'Daten sichern / laden', s_export: 'Sicherung herunterladen', s_import: 'Sicherung laden',
    s_info: 'Schlüssel und Aufträge bleiben nur auf diesem Gerät. Zum Lesen werden die Bilder an den gewählten KI-Anbieter geschickt.',
    test_ok: 'Verbindung klappt ✓', mehr_bild: 'Seite hinzugefügt', geteilt: 'Als gesendet markiert'
  },
  tr: {
    archiv: 'Arşiv', einstellungen: 'Ayarlar', foto: 'Fotoğraf çek', datei: 'Dosya / PDF seç', manuell: 'Elle gir',
    willkommen: 'Auftragsbestätigung oku', zuletzt: 'Son işlemler', keine: 'Henüz kayıtlı sipariş yok.',
    nokey: 'Otomatik okuma için „Ayarlar“dan bir kere yapay zekâ anahtarını gir. Elle giriş her zaman çalışır.',
    suche: 'Ara (müşteri, no., ürün …)', kunde: 'Müşteri', auftrag: 'Sipariş', positionen: 'Kalemler', summen: 'Toplamlar', pruefung: 'Kontrol',
    auftragsnr: 'Sipariş No.', datum: 'Tarih', kunde_name: 'İsim', kunde_firma: 'Firma', kunde_strasse: 'Sokak / No.', kunde_plz_ort: 'Posta kodu / Şehir',
    kunde_tel: 'Telefon', kunde_email: 'E-posta', liefer_adresse: 'Teslimat adresi (farklıysa)', liefertermin: 'Teslim tarihi', zahlungsart: 'Ödeme şekli',
    anzahlung: 'Kapora (€)', bemerkung: 'Not', artnr: 'Ürün No.', bez: 'Açıklama', menge: 'Adet', einheit: 'Birim', preis: 'Birim fiyat', rabatt: 'İndirim %', gesamt: 'Toplam',
    netto: 'Net (€)', mwst_satz: 'KDV %', mwst: 'KDV (€)', brutto: 'Brüt / Toplam (€)', preise_sind: 'Kalem fiyatları',
    p_brutto: 'Brüt (KDV dahil)', p_netto: 'Net (KDV hariç)', zeile: '+ Kalem', neu_lesen: 'Tekrar oku', speichern: 'Kaydet',
    geprueft: 'Kontrol edildi ✓', vorschau: 'Önizleme / PDF', zurueck: '← Geri', loeschen: 'Sil', orig: 'Orijinal', kein_bild: 'Resim yok – elle girildi. Yine de foto/PDF eklenebilir.',
    bild_dazu: '+ Foto/PDF', legende_u: 'emin olunmadı – orijinalle karşılaştır', legende_f: 'hesap tutmuyor',
    lesen1: 'Yapay zekâ belgeyi okuyor …', lesen2: 'İkinci tur: her rakam kontrol ediliyor …', pdf_seiten: 'PDF hazırlanıyor …',
    gespeichert: 'Kaydedildi', fehler: 'Hata', st_entwurf: 'Taslak', st_geprueft: 'Kontrol edildi', st_gesendet: 'Gönderildi',
    pdf_laden: 'PDF indir', teilen: 'Paylaş (PDF)', whatsapp: 'WhatsApp', email: 'E-posta', drucken: 'Yazdır',
    korrekturen: 'İkinci turda düzeltildi:', rohtext: 'Tam metin (okunduğu gibi)', unsicher_offen: 'Sarı alanları kontrol et',
    ok_alles: 'Hesap ve zorunlu alanlar tamam', frag_loeschen: 'Bu sipariş gerçekten silinsin mi?', erst_pruefen: 'Hâlâ sarı/kırmızı alanlar var. Yine de devam edilsin mi?',
    ab: 'Auftragsbestätigung', pos: 'Pos.', zw: 'Zwischensumme', inkl: 'enthaltene MwSt', zzgl: 'zzgl. MwSt', gesamtbetrag: 'Gesamtbetrag', anz: 'Anzahlung', rest: 'Restbetrag',
    lieferung: 'Liefertermin', zahlung: 'Zahlungsart', danke: 'Vielen Dank für Ihren Auftrag!', anrede: 'Sehr geehrte Damen und Herren,\n\nanbei erhalten Sie die Bestätigung Ihres Auftrags.',
    s_ki: 'Okuma için yapay zekâ', s_anbieter: 'Sağlayıcı', s_key: 'Anahtar (API-Key)', s_modell: 'Model', s_doppelt: 'Çift kontrol (ikinci tur, daha güvenli, biraz yavaş)',
    s_firma: 'Belgede görünen firma bilgileri', s_firmenname: 'Firma adı', s_inhaber: 'Sahibi', s_adresse: 'Adres', s_tel: 'Telefon', s_mail: 'E-posta', s_ust: 'USt-IdNr.', s_bank: 'Banka bilgisi (isteğe bağlı)', s_fuss: 'Alt yazı (isteğe bağlı)',
    s_test: 'Bağlantıyı test et', s_sicher: 'Yedekle / geri yükle', s_export: 'Yedeği indir', s_import: 'Yedeği yükle',
    s_info: 'Anahtar ve siparişler sadece bu cihazda kalır. Okumak için resimler seçilen yapay zekâ sağlayıcısına gönderilir.',
    test_ok: 'Bağlantı çalışıyor ✓', mehr_bild: 'Sayfa eklendi', geteilt: 'Gönderildi olarak işaretlendi'
  }
};
let lang = localStorage.getItem('al_lang') || 'de';
const t = k => (T[lang] && T[lang][k]) || T.de[k] || k;
const tDoc = k => T.de[k] || k; // das Dokument selbst bleibt immer Deutsch

/* ---------- Hilfen ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function num(v) { // "1.234,56" / "1234.56" / "1 234,5 €" -> Zahl oder NaN
  if (v === null || v === undefined) return NaN;
  let s = String(v).replace(/[€\s]/g, '').replace(/EUR/i, '');
  if (!s) return NaN;
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s.replace(/[^\d.\-]/g, ''));
  return isFinite(n) ? n : NaN;
}
const fmt = n => isFinite(n) ? n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
const eur = v => { const n = num(v); return isFinite(n) ? fmt(n) + ' €' : esc(v || ''); };
const near = (a, b) => Math.abs(a - b) <= 0.02; // nur Cent-Rundung erlaubt
function toast(m, ms = 2600) { const el = $('#toast'); el.textContent = m; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, ms); }
function busy(m) { $('#busy').hidden = !m; if (m) $('#busyText').textContent = m; }

/* ---------- Speicher (IndexedDB) ---------- */
const DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('auftragsleser', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const x = db.transaction('docs', mode); const s = x.objectStore('docs'); const out = fn(s); x.oncomplete = () => res(out && out.result !== undefined ? out.result : out); x.onerror = () => rej(x.error); }); },
  all() { return this.tx('readonly', s => s.getAll()).then(a => (a || []).sort((x, y) => (y.updated || 0) - (x.updated || 0))); },
  get(id) { return this.tx('readonly', s => s.get(id)); },
  put(d) { d.updated = Date.now(); return this.tx('readwrite', s => s.put(d)); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); }
};

/* ---------- Einstellungen ---------- */
const DEF = {
  provider: 'claude', key_claude: '', key_openai: '', key_gemini: '',
  model_claude: 'claude-sonnet-5-5', model_openai: 'gpt-4.1', model_gemini: 'gemini-2.5-flash', doppelt: true,
  firma: 'IG-Trade24 GERMANY', inhaber: 'Inh. Ihsan Gercek', adresse: 'Rheinische Str. 28, 42781 Haan', tel: '+49 152 22753000',
  mail: 'info@toolcar.de', web: 'www.toolcar.de', ust: 'DE321847747', bank: '', fuss: ''
};
let S = Object.assign({}, DEF, JSON.parse(localStorage.getItem('al_settings') || '{}'));
const saveS = () => localStorage.setItem('al_settings', JSON.stringify(S));
const curKey = () => S['key_' + S.provider];

/* ---------- Datenmodell ---------- */
const HEAD = ['auftragsnr', 'datum', 'kunde_name', 'kunde_firma', 'kunde_strasse', 'kunde_plz_ort', 'kunde_tel', 'kunde_email', 'liefer_adresse', 'liefertermin', 'zahlungsart', 'anzahlung', 'bemerkung'];
const SUMS = ['netto', 'mwst_satz', 'mwst', 'brutto'];
const POSF = ['artnr', 'bez', 'menge', 'einheit', 'preis', 'rabatt', 'gesamt'];
const emptyPos = () => ({ artnr: '', bez: '', menge: '', einheit: 'Stk', preis: '', rabatt: '', gesamt: '' });
function newDoc() {
  const d = { id: uid(), created: Date.now(), status: 'entwurf', pages: [], unsicher: [], korrekturen: [], rohtext: '', preise_sind: 'brutto', positions: [emptyPos()] };
  HEAD.concat(SUMS).forEach(k => d[k] = '');
  d.mwst_satz = '19';
  d.datum = new Date().toLocaleDateString('de-DE');
  return d;
}

/* ---------- Bilder / PDF ---------- */
function readAsDataURL(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); }); }
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function shrink(src, max = 2200) {
  const img = await loadImg(src);
  const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.88);
}
async function pdfToImages(file) {
  if (!window.pdfjsLib) throw new Error('PDF-Leser nicht geladen (Internet?)');
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (let p = 1; p <= Math.min(pdf.numPages, 8); p++) {
    const page = await pdf.getPage(p);
    const vp0 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: Math.min(3, 2200 / Math.max(vp0.width, vp0.height)) });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    out.push(c.toDataURL('image/jpeg', 0.88));
  }
  return out;
}
async function filesToPages(files) {
  busy(t('pdf_seiten'));
  const pages = [];
  try {
    for (const f of files) {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) pages.push(...await pdfToImages(f));
      else pages.push(await shrink(await readAsDataURL(f)));
    }
  } finally { busy(false); }
  return pages;
}

/* ---------- KI ---------- */
const SCHEMA_TXT = `{
 "auftragsnr": "", "datum": "TT.MM.JJJJ", "kunde_name": "", "kunde_firma": "", "kunde_strasse": "", "kunde_plz_ort": "",
 "kunde_tel": "", "kunde_email": "", "liefer_adresse": "", "liefertermin": "", "zahlungsart": "", "anzahlung": "",
 "bemerkung": "",
 "positions": [ { "artnr": "", "bez": "", "menge": "", "einheit": "", "preis": "", "rabatt": "", "gesamt": "" } ],
 "preise_sind": "brutto" oder "netto",
 "netto": "", "mwst_satz": "", "mwst": "", "brutto": "",
 "unsicher": ["Feldnamen, z. B. kunde_tel oder pos.1.preis (Positionen ab 1 gezählt)"],
 "rohtext": "vollständige Abschrift aller Texte auf dem Dokument, Zeile für Zeile"
}`;
const PROMPT1 = `Du bist ein äußerst sorgfältiger Sachbearbeiter in einem deutschen Werkzeughandel (Toolcar / IG-Trade24, Haan).
Auf den Bildern ist eine Auftragsbestätigung bzw. ein Auftrag – oft handschriftlich, manchmal gedruckt, manchmal gemischt.
Aufgabe: Übertrage den Inhalt EXAKT in das JSON unten.

Regeln:
- Nichts erfinden, nichts ergänzen, nichts „verbessern“. Was nicht auf dem Dokument steht, bleibt "".
- Zahlen genau so übernehmen, wie sie geschrieben sind, im deutschen Format (1.234,50). Keine eigenen Berechnungen eintragen.
- Telefonnummern, E-Mail-Adressen, Artikelnummern, Hausnummern und Postleitzahlen Zeichen für Zeichen abschreiben.
- Handschrift: Achte auf typische Verwechslungen (1/7, 4/9, 5/6, 0/6, 3/8, u/n, rn/m, ß/B). Wenn ein Zeichen nicht sicher lesbar ist, schreibe deine beste Lesung und setze den Feldnamen in "unsicher".
- Gänzlich unleserliche Stellen: [?] schreiben und Feld in "unsicher" aufnehmen.
- Durchgestrichenes ignorieren; nachträgliche Korrekturen (überschrieben) gelten.
- "preise_sind": "brutto", wenn die Preise inkl. MwSt gemeint sind (bei Privatkunden üblich, oder „inkl. MwSt“), sonst "netto".
- Datum als TT.MM.JJJJ.
Antworte NUR mit gültigem JSON (ohne Erklärungen, ohne Markdown) genau in dieser Form:
${SCHEMA_TXT}`;
const PROMPT2 = first => `Du bist der Kontrolleur. Unten steht die erste Erfassung dieses Dokuments (JSON). Vergleiche JEDES Feld und JEDE Ziffer noch einmal mit den Bildern.
- Korrigiere Lesefehler (besonders Zahlen, Telefonnummern, Namen, Mengen, Preise).
- Ergänze vergessene Positionen oder Angaben, die wirklich auf dem Dokument stehen. Erfinde nichts.
- Behalte die Regeln: exakt abschreiben, deutsches Zahlenformat, unsichere Felder in "unsicher".
- Füge ein Feld "korrekturen" hinzu: Liste kurzer Sätze, was du geändert hast (leer, wenn nichts).
Antworte NUR mit dem vollständigen, korrigierten JSON in derselben Form (plus "korrekturen").

Erste Erfassung:
${JSON.stringify(first)}`;

function parseJSON(txt) {
  if (!txt) throw new Error('Leere Antwort der KI');
  let s = String(txt).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  return JSON.parse(s);
}
async function askAI(pages, prompt) {
  const key = curKey();
  if (!key) throw new Error(t('nokey'));
  const b64 = pages.map(p => p.split(',')[1]);
  let r, j;
  if (S.provider === 'claude') {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: S.model_claude, max_tokens: 8000, temperature: 0, messages: [{ role: 'user', content: [...b64.map(d => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } })), { type: 'text', text: prompt }] }] })
    });
    j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || r.status);
    return (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  }
  if (S.provider === 'openai') {
    r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: S.model_openai, temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, ...pages.map(u => ({ type: 'image_url', image_url: { url: u, detail: 'high' } }))] }] })
    });
    j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || r.status);
    return j.choices[0].message.content;
  }
  r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(S.model_gemini) + ':generateContent', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [...b64.map(d => ({ inline_data: { mime_type: 'image/jpeg', data: d } })), { text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } })
  });
  j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || r.status);
  return ((j.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('');
}
function applyAI(d, a) {
  HEAD.concat(SUMS).forEach(k => { if (a[k] !== undefined && a[k] !== null) d[k] = String(a[k]); });
  if (!d.mwst_satz) d.mwst_satz = '19';
  d.preise_sind = a.preise_sind === 'netto' ? 'netto' : 'brutto';
  d.positions = (Array.isArray(a.positions) && a.positions.length ? a.positions : [emptyPos()]).map(p => { const o = emptyPos(); POSF.forEach(k => o[k] = p && p[k] != null ? String(p[k]) : ''); return o; });
  d.unsicher = Array.isArray(a.unsicher) ? a.unsicher.map(String) : [];
  d.korrekturen = Array.isArray(a.korrekturen) ? a.korrekturen.map(String) : [];
  d.rohtext = a.rohtext ? String(a.rohtext) : '';
  d.status = 'entwurf';
}
async function readDoc(d) {
  busy(t('lesen1'));
  try {
    const first = parseJSON(await askAI(d.pages, PROMPT1));
    let res = first;
    if (S.doppelt) {
      busy(t('lesen2'));
      try {
        const second = parseJSON(await askAI(d.pages, PROMPT2(first)));
        // Unsicherheiten aus beiden Durchgängen zusammenführen
        second.unsicher = [...new Set([...(first.unsicher || []), ...(second.unsicher || [])])];
        res = second;
      } catch (e) { console.warn('2. Durchgang', e); }
    }
    applyAI(d, res);
    await DB.put(d);
  } finally { busy(false); }
}

/* ---------- Prüfung ---------- */
function check(d) {
  const bad = new Set(), msgs = [];
  let sum = 0, sumOk = true;
  d.positions.forEach((p, i) => {
    const m = num(p.menge), pr = num(p.preis), rb = num(p.rabatt) || 0, g = num(p.gesamt);
    if (!p.bez && !p.artnr && !p.preis && !p.gesamt) return;
    if (isFinite(g)) sum += g; else if (isFinite(m) && isFinite(pr)) sum += m * pr * (1 - rb / 100); else sumOk = false;
    if (isFinite(m) && isFinite(pr) && isFinite(g) && !near(m * pr * (1 - rb / 100), g)) {
      bad.add('pos.' + (i + 1) + '.gesamt');
      msgs.push(['bad', `${t('pos')} ${i + 1}: ${p.menge} × ${p.preis}${rb ? ' − ' + rb + ' %' : ''} = ${fmt(m * pr * (1 - rb / 100))}, ${t('gesamt')}: ${p.gesamt}`]);
    }
  });
  const net = num(d.netto), mw = num(d.mwst), br = num(d.brutto), satz = num(d.mwst_satz) || 0;
  if (sumOk && sum > 0) {
    const target = d.preise_sind === 'netto' ? net : br;
    const which = d.preise_sind === 'netto' ? 'netto' : 'brutto';
    if (isFinite(target) && !near(sum, target)) { bad.add(which); msgs.push(['bad', `Σ ${t('positionen')} = ${fmt(sum)} ≠ ${t(which)} ${d[which]}`]); }
  }
  if (isFinite(net) && isFinite(br) && satz && !near(net * (1 + satz / 100), br)) { bad.add('brutto'); msgs.push(['bad', `${t('netto')} ${d.netto} + ${satz} % = ${fmt(net * (1 + satz / 100))} ≠ ${t('brutto')} ${d.brutto}`]); }
  if (isFinite(net) && isFinite(br) && isFinite(mw) && !near(net + mw, br)) { bad.add('mwst'); msgs.push(['bad', `${t('netto')} + ${t('mwst')} = ${fmt(net + mw)} ≠ ${t('brutto')} ${d.brutto}`]); }
  if (!d.kunde_name && !d.kunde_firma) { bad.add('kunde_name'); msgs.push(['warn', `${t('kunde')}: ${t('kunde_name')} fehlt`]); }
  if (!d.positions.some(p => p.bez || p.artnr)) msgs.push(['warn', `${t('positionen')}: –`]);
  if (d.unsicher.length) msgs.push(['warn', `${t('unsicher_offen')}: ${d.unsicher.length}`]);
  if (!msgs.length) msgs.push(['ok', t('ok_alles')]);
  return { bad, msgs, sum };
}
// Summen fehlen? -> aus Positionen ausrechnen (nur leere Felder füllen)
function autoSums(d) {
  const { sum } = check(d); const satz = num(d.mwst_satz) || 0;
  if (!(sum > 0)) return;
  if (d.preise_sind === 'netto') {
    if (!d.netto) d.netto = fmt(sum);
    const n = num(d.netto);
    if (!d.mwst && isFinite(n)) d.mwst = fmt(n * satz / 100);
    if (!d.brutto && isFinite(n)) d.brutto = fmt(n * (1 + satz / 100));
  } else {
    if (!d.brutto) d.brutto = fmt(sum);
    const b = num(d.brutto);
    if (!d.netto && isFinite(b)) d.netto = fmt(b / (1 + satz / 100));
    if (!d.mwst && isFinite(b)) d.mwst = fmt(b - b / (1 + satz / 100));
  }
}

/* ---------- Ansichten ---------- */
const app = $('#app');
let cur = null; // aktuell geöffneter Auftrag
let pickTarget = 'new'; // 'new' oder 'add'

function go(view, arg) {
  if (view === 'home') return viewHome();
  if (view === 'archiv') return viewArchiv();
  if (view === 'settings') return viewSettings();
  if (view === 'edit') return viewEdit(arg);
  if (view === 'doc') return viewDoc(arg);
}
function stBadge(s) { return `<span class="badge ${esc(s)}">${esc(t('st_' + s))}</span>`; }
function itemHTML(d) {
  const title = d.kunde_name || d.kunde_firma || '—';
  const sub = [d.auftragsnr && 'Nr. ' + d.auftragsnr, d.datum, d.brutto && eur(d.brutto)].filter(Boolean).join(' · ');
  return `<div class="item" data-id="${esc(d.id)}"><div><b>${esc(title)}</b><small>${sub}</small></div>${stBadge(d.status)}</div>`;
}
async function viewHome() {
  const docs = await DB.all();
  app.innerHTML = `
    <h1>${esc(t('willkommen'))}</h1>
    ${curKey() ? '' : `<div class="hint warn">${esc(t('nokey'))}</div>`}
    <div class="big">
      <button type="button" class="main" id="bCam"><span>📷</span>${esc(t('foto'))}</button>
      <button type="button" id="bPick"><span>📄</span>${esc(t('datei'))}</button>
      <button type="button" id="bMan"><span>✍️</span>${esc(t('manuell'))}</button>
    </div>
    <div class="card"><h2>${esc(t('zuletzt'))}</h2><div class="list">${docs.slice(0, 8).map(itemHTML).join('') || `<p style="color:var(--muted)">${esc(t('keine'))}</p>`}</div></div>`;
  $('#bCam').onclick = () => { pickTarget = 'new'; $('#fileCam').click(); };
  $('#bPick').onclick = () => { pickTarget = 'new'; $('#filePick').click(); };
  $('#bMan').onclick = async () => { const d = newDoc(); await DB.put(d); go('edit', d.id); };
  bindList();
}
async function viewArchiv() {
  const docs = await DB.all();
  app.innerHTML = `<h1>${esc(t('archiv'))} (${docs.length})</h1>
    <input class="search" id="q" placeholder="${esc(t('suche'))}">
    <div class="card list" id="lst">${docs.map(itemHTML).join('') || esc(t('keine'))}</div>`;
  $('#q').oninput = e => {
    const q = e.target.value.toLowerCase();
    $('#lst').innerHTML = docs.filter(d => JSON.stringify([HEAD.map(k => d[k]), d.positions, d.brutto]).toLowerCase().includes(q)).map(itemHTML).join('');
    bindList();
  };
  bindList();
}
function bindList() { $$('.list .item').forEach(el => el.onclick = () => go('edit', el.dataset.id)); }

function inp(k, v, cls = '', type = 'text') {
  const un = cur.unsicher.includes(k) ? ' unsure' : '';
  const ph = (k.match(/^pos\.\d+\.(\w+)$/) || [])[1];
  return `<input data-k="${esc(k)}" class="${cls}${un}" type="${type}" value="${esc(v)}" autocomplete="off"${ph ? ` placeholder="${esc(t(ph))}" title="${esc(t(ph))}"` : ''}>`;
}
function field(k, full = false, area = false) {
  const un = cur.unsicher.includes(k) ? ' unsure' : '';
  const ctl = area ? `<textarea data-k="${esc(k)}" class="${un}">${esc(cur[k])}</textarea>` : inp(k, cur[k], '', k === 'kunde_email' ? 'email' : k === 'kunde_tel' ? 'tel' : 'text');
  return `<label class="f${full ? ' full' : ''}">${esc(t(k))}${ctl}</label>`;
}
function posRows() {
  return cur.positions.map((p, i) => `<tr data-i="${i}">
    <td class="n">${inp(`pos.${i + 1}.artnr`, p.artnr)}</td>
    <td>${inp(`pos.${i + 1}.bez`, p.bez)}</td>
    <td class="q">${inp(`pos.${i + 1}.menge`, p.menge)}</td>
    <td class="q">${inp(`pos.${i + 1}.einheit`, p.einheit)}</td>
    <td class="p">${inp(`pos.${i + 1}.preis`, p.preis)}</td>
    <td class="q">${inp(`pos.${i + 1}.rabatt`, p.rabatt)}</td>
    <td class="p">${inp(`pos.${i + 1}.gesamt`, p.gesamt)}</td>
    <td class="x"><span class="pn">${i + 1}</span><button type="button" class="xbtn" data-delpos="${i}" title="${esc(t('loeschen'))}">×</button></td></tr>`).join('');
}
async function viewEdit(id) {
  cur = await DB.get(id);
  if (!cur) return go('home');
  app.innerHTML = `
  <div class="row noprint" style="justify-content:space-between;margin-bottom:8px">
    <button type="button" class="btn sm" data-go="home">${esc(t('zurueck'))}</button>
    <div class="row">${stBadge(cur.status)}<button type="button" class="btn sm del" id="bDel">${esc(t('loeschen'))}</button></div>
  </div>
  <div class="ed">
    <section class="card src">
      <div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">${esc(t('orig'))}</h2>
        <div class="row"><button type="button" class="btn sm" id="bAdd">${esc(t('bild_dazu'))}</button>
        ${cur.pages.length ? `<button type="button" class="btn sm dark" id="bRe">${esc(t('neu_lesen'))}</button>` : ''}</div></div>
      <div class="pages">${cur.pages.length ? cur.pages.map((p, i) => `<img src="${p}" data-z="${i}" alt="Seite ${i + 1}">`).join('') : `<div class="empty">${esc(t('kein_bild'))}</div>`}</div>
    </section>
    <section>
      <div class="legend"><span><i style="background:var(--warnbg);border:1px solid #e2bd2a"></i>${esc(t('legende_u'))}</span><span><i style="background:var(--badbg);border:1px solid var(--bad)"></i>${esc(t('legende_f'))}</span></div>
      <div class="card"><h2>${esc(t('pruefung'))}</h2><ul class="checks" id="checks"></ul>
        ${cur.korrekturen.length ? `<div class="korr"><b>${esc(t('korrekturen'))}</b> ${cur.korrekturen.map(esc).join(' · ')}</div>` : ''}</div>
      <div class="card"><h2>${esc(t('auftrag'))}</h2><div class="grid">
        ${field('auftragsnr')}${field('datum')}${field('liefertermin')}${field('zahlungsart')}</div></div>
      <div class="card"><h2>${esc(t('kunde'))}</h2><div class="grid">
        ${field('kunde_name')}${field('kunde_firma')}${field('kunde_strasse')}${field('kunde_plz_ort')}${field('kunde_tel')}${field('kunde_email')}
        ${field('liefer_adresse', true, true)}</div></div>
      <div class="card"><h2>${esc(t('positionen'))}</h2>
        <div class="pos-wrap"><table class="pos"><thead><tr><th>${esc(t('artnr'))}</th><th>${esc(t('bez'))}</th><th>${esc(t('menge'))}</th><th>${esc(t('einheit'))}</th><th>${esc(t('preis'))}</th><th>${esc(t('rabatt'))}</th><th>${esc(t('gesamt'))}</th><th></th></tr></thead>
        <tbody id="posBody">${posRows()}</tbody></table></div>
        <button type="button" class="btn sm" id="bPos" style="margin-top:8px">${esc(t('zeile'))}</button></div>
      <div class="card"><h2>${esc(t('summen'))}</h2><div class="grid">
        <label class="f full">${esc(t('preise_sind'))}<select data-k="preise_sind"><option value="brutto"${cur.preise_sind === 'brutto' ? ' selected' : ''}>${esc(t('p_brutto'))}</option><option value="netto"${cur.preise_sind === 'netto' ? ' selected' : ''}>${esc(t('p_netto'))}</option></select></label>
        ${field('netto')}${field('mwst_satz')}${field('mwst')}${field('brutto')}${field('anzahlung')}
        ${field('bemerkung', true, true)}</div></div>
      ${cur.rohtext ? `<div class="card"><details><summary>${esc(t('rohtext'))}</summary><div class="raw">${esc(cur.rohtext)}</div></details></div>` : ''}
      <div class="actions">
        <button type="button" class="btn" id="bSave">${esc(t('speichern'))}</button>
        <button type="button" class="btn ok" id="bOk">${esc(t('geprueft'))}</button>
        <button type="button" class="btn pri" id="bDoc">${esc(t('vorschau'))}</button>
      </div>
    </section>
  </div>`;
  renderChecks();
  // Eingaben
  app.oninput = onInput;
  app.onchange = onInput;
  $$('.src img').forEach(img => img.onclick = () => { const z = $('#zoom'); $('img', z).src = img.src; z.hidden = false; z.scrollTop = 0; });
  $('#bAdd').onclick = () => { pickTarget = 'add'; $('#filePick').click(); };
  if ($('#bRe')) $('#bRe').onclick = async () => { try { await readDoc(cur); go('edit', cur.id); } catch (e) { alert(t('fehler') + ': ' + e.message); } };
  $('#bPos').onclick = () => { cur.positions.push(emptyPos()); $('#posBody').innerHTML = posRows(); renderChecks(); };
  $('#posBody').onclick = e => { const b = e.target.closest('[data-delpos]'); if (!b) return; cur.positions.splice(+b.dataset.delpos, 1); if (!cur.positions.length) cur.positions.push(emptyPos()); cur.unsicher = cur.unsicher.filter(k => !k.startsWith('pos.')); $('#posBody').innerHTML = posRows(); renderChecks(); };
  $('#bSave').onclick = async () => { await DB.put(cur); toast(t('gespeichert')); };
  $('#bOk').onclick = async () => { const c = check(cur); if ((c.bad.size || cur.unsicher.length) && !confirm(t('erst_pruefen'))) return; cur.unsicher = []; cur.status = 'geprueft'; await DB.put(cur); go('edit', cur.id); toast(t('gespeichert')); };
  $('#bDoc').onclick = async () => { autoSums(cur); await DB.put(cur); go('doc', cur.id); };
  $('#bDel').onclick = async () => { if (!confirm(t('frag_loeschen'))) return; await DB.del(cur.id); go('home'); };
}
function onInput(e) {
  const el = e.target; const k = el.dataset && el.dataset.k; if (!k || !cur) return;
  const m = k.match(/^pos\.(\d+)\.(\w+)$/);
  if (m) cur.positions[+m[1] - 1][m[2]] = el.value; else cur[k] = el.value;
  if (cur.unsicher.includes(k)) { cur.unsicher = cur.unsicher.filter(x => x !== k); el.classList.remove('unsure'); }
  if (cur.status === 'geprueft' || cur.status === 'gesendet') cur.status = 'entwurf';
  clearTimeout(onInput.t); onInput.t = setTimeout(() => DB.put(cur), 800);
  renderChecks();
}
function renderChecks() {
  const c = check(cur);
  const box = $('#checks'); if (!box) return;
  box.innerHTML = c.msgs.map(([cl, m]) => `<li class="${cl}">${esc(m)}</li>`).join('');
  $$('[data-k]', app).forEach(el => el.classList.toggle('wrong', c.bad.has(el.dataset.k)));
}

/* ---------- Dokument ---------- */
function docHTML(d) {
  const satz = num(d.mwst_satz) || 0;
  const rows = d.positions.filter(p => p.bez || p.artnr || p.gesamt || p.preis).map((p, i) => {
    let g = num(p.gesamt); if (!isFinite(g)) { const m = num(p.menge), pr = num(p.preis); if (isFinite(m) && isFinite(pr)) g = m * pr * (1 - (num(p.rabatt) || 0) / 100); }
    return `<tr><td>${i + 1}</td><td>${esc(p.artnr)}</td><td>${esc(p.bez)}</td><td class="r">${esc(p.menge)} ${esc(p.einheit)}</td><td class="r">${eur(p.preis)}</td><td class="r">${p.rabatt ? esc(p.rabatt) + ' %' : ''}</td><td class="r">${isFinite(g) ? fmt(g) + ' €' : ''}</td></tr>`;
  }).join('');
  const net = num(d.netto), br = num(d.brutto), mw = num(d.mwst), anz = num(d.anzahlung);
  let sums = '';
  if (isFinite(net)) sums += `<tr><td>${tDoc('zw')} (netto)</td><td class="r">${fmt(net)} €</td></tr>`;
  if (isFinite(mw)) sums += `<tr><td>${d.preise_sind === 'brutto' && !isFinite(net) ? tDoc('inkl') : 'MwSt'} ${satz ? satz + ' %' : ''}</td><td class="r">${fmt(mw)} €</td></tr>`;
  if (isFinite(br)) sums += `<tr class="tot"><td>${tDoc('gesamtbetrag')}</td><td class="r">${fmt(br)} €</td></tr>`;
  if (isFinite(anz) && anz > 0) { sums += `<tr><td>${tDoc('anz')}</td><td class="r">− ${fmt(anz)} €</td></tr>`; if (isFinite(br)) sums += `<tr class="tot"><td>${tDoc('rest')}</td><td class="r">${fmt(br - anz)} €</td></tr>`; }
  const addr = [d.kunde_firma, d.kunde_name, d.kunde_strasse, d.kunde_plz_ort].filter(Boolean).map(esc).join('<br>');
  const meta = [['Auftrags-Nr.', d.auftragsnr], ['Datum', d.datum], [tDoc('lieferung'), d.liefertermin], [tDoc('zahlung'), d.zahlungsart], ['Telefon', d.kunde_tel], ['E-Mail', d.kunde_email]].filter(x => x[1]);
  return `<div class="paper" id="paper">
    <div class="ph"><div><div class="fn">${esc(S.firma)}</div><div>${esc(S.inhaber)}</div></div>
      <div class="fa">${esc(S.adresse)}<br>Tel. ${esc(S.tel)}<br>${esc(S.mail)}${S.web ? '<br>' + esc(S.web) : ''}</div></div>
    <div class="abs">${esc(S.firma)} · ${esc(S.adresse)}</div>
    <div class="addr">${addr}</div>
    <div class="meta"><h3>${tDoc('ab')}</h3><table>${meta.map(([a, b]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table></div>
    <p style="white-space:pre-line">${esc(tDoc('anrede'))}</p>
    <table class="it"><thead><tr><th>${tDoc('pos')}</th><th>Art.-Nr.</th><th>Bezeichnung</th><th class="r">Menge</th><th class="r">Einzelpreis</th><th class="r">Rabatt</th><th class="r">Gesamt</th></tr></thead><tbody>${rows}</tbody></table>
    <table class="sum">${sums}</table>
    ${d.preise_sind === 'brutto' ? '<p class="note" style="font-size:11px;color:#555">Alle Preise inkl. gesetzlicher MwSt.</p>' : ''}
    ${d.liefer_adresse ? `<p class="note"><b>Lieferadresse:</b><br>${esc(d.liefer_adresse).replace(/\n/g, '<br>')}</p>` : ''}
    ${d.bemerkung ? `<p class="note"><b>Bemerkung:</b><br>${esc(d.bemerkung).replace(/\n/g, '<br>')}</p>` : ''}
    <p class="note">${tDoc('danke')}</p>
    <div class="foot"><div>${esc(S.firma)} · ${esc(S.inhaber)}<br>${esc(S.adresse)}</div><div>USt-IdNr.: ${esc(S.ust)}${S.bank ? '<br>' + esc(S.bank) : ''}</div>${S.fuss ? `<div>${esc(S.fuss)}</div>` : ''}</div>
  </div>`;
}
function docText(d) {
  const L = [`${tDoc('ab')}${d.auftragsnr ? ' Nr. ' + d.auftragsnr : ''}${d.datum ? ' vom ' + d.datum : ''}`, `${S.firma} (${S.mail}, ${S.tel})`, ''];
  if (d.kunde_name || d.kunde_firma) L.push('Kunde: ' + [d.kunde_firma, d.kunde_name].filter(Boolean).join(', '));
  d.positions.filter(p => p.bez || p.artnr).forEach((p, i) => L.push(`${i + 1}. ${p.menge || ''} ${p.einheit || ''} ${p.bez || ''}${p.artnr ? ' (' + p.artnr + ')' : ''} – ${p.gesamt || p.preis || ''} €`.replace(/\s+/g, ' ')));
  L.push('');
  if (d.brutto) L.push(`${tDoc('gesamtbetrag')}: ${eur(d.brutto)}`);
  if (num(d.anzahlung) > 0) L.push(`${tDoc('anz')}: ${eur(d.anzahlung)}`);
  if (d.liefertermin) L.push(`${tDoc('lieferung')}: ${d.liefertermin}`);
  if (d.zahlungsart) L.push(`${tDoc('zahlung')}: ${d.zahlungsart}`);
  L.push('', tDoc('danke'));
  return L.join('\n');
}
async function makePDF() {
  const el = $('#paper');
  const z = el.style.zoom; el.style.zoom = '';
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#fff', windowWidth: 900 });
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, imgH = canvas.height * W / canvas.width;
  el.style.zoom = z;
  const img = canvas.toDataURL('image/jpeg', 0.92);
  let y = 0;
  pdf.addImage(img, 'JPEG', 0, 0, W, imgH);
  while (imgH - (y += H) > 1) { pdf.addPage(); pdf.addImage(img, 'JPEG', 0, -y, W, imgH); }
  const name = `Auftragsbestaetigung_${(cur.auftragsnr || cur.kunde_name || cur.id).replace(/[^\wäöüÄÖÜß-]+/g, '_')}.pdf`;
  return { blob: pdf.output('blob'), name };
}
async function markSent() { cur.status = 'gesendet'; cur.sent = Date.now(); await DB.put(cur); }
function waNumber(tel) {
  let n = String(tel || '').replace(/[^\d+]/g, '');
  if (!n) return '';
  if (n.startsWith('+')) n = n.slice(1); else if (n.startsWith('00')) n = n.slice(2); else if (n.startsWith('0')) n = '49' + n.slice(1);
  return n.length >= 9 ? n : '';
}
async function viewDoc(id) {
  cur = await DB.get(id);
  if (!cur) return go('home');
  const c = check(cur);
  app.innerHTML = `
    <div class="row noprint" style="justify-content:space-between;margin-bottom:10px">
      <button type="button" class="btn sm" id="bBack">${esc(t('zurueck'))}</button>${stBadge(cur.status)}</div>
    ${(c.bad.size || cur.unsicher.length) ? `<div class="hint warn noprint">${esc(t('unsicher_offen'))} / ${esc(t('legende_f'))}</div>` : ''}
    <div class="paper-wrap">${docHTML(cur)}</div>
    <div class="actions">
      <button type="button" class="btn pri" id="bShare">${esc(t('teilen'))}</button>
      <button type="button" class="btn wa" id="bWa">${esc(t('whatsapp'))}</button>
      <button type="button" class="btn" id="bMail">${esc(t('email'))}</button>
      <button type="button" class="btn" id="bPdf">${esc(t('pdf_laden'))}</button>
      <button type="button" class="btn" id="bPrint">${esc(t('drucken'))}</button>
    </div>`;
  const fit = () => { const p = $('#paper'); if (!p) return; p.style.zoom = ''; const w = p.parentElement.clientWidth; p.style.zoom = w < 794 ? (w / 794).toFixed(3) : ''; };
  fit(); window.onresize = fit;
  $('#bBack').onclick = () => go('edit', cur.id);
  $('#bPrint').onclick = () => window.print();
  const pdfOr = async fn => { busy(t('pdf_seiten')); try { const r = await makePDF(); busy(false); await fn(r); } catch (e) { busy(false); if (e && e.name !== 'AbortError') alert(t('fehler') + ': ' + e.message); } };
  const dl = ({ blob, name }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };
  $('#bPdf').onclick = () => pdfOr(async r => dl(r));
  $('#bShare').onclick = () => pdfOr(async r => {
    const file = new File([r.blob], r.name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: tDoc('ab'), text: docText(cur) });
      await markSent(); toast(t('geteilt'));
    } else { dl(r); }
  });
  $('#bWa').onclick = async () => {
    const n = waNumber(cur.kunde_tel);
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(docText(cur))}`, '_blank');
    await markSent(); toast(t('geteilt'));
  };
  $('#bMail').onclick = async () => {
    const subj = `${tDoc('ab')}${cur.auftragsnr ? ' Nr. ' + cur.auftragsnr : ''} – ${S.firma}`;
    location.href = `mailto:${encodeURIComponent(cur.kunde_email || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(tDoc('anrede') + '\n\n' + docText(cur) + '\n\nMit freundlichen Grüßen\n' + S.firma + '\n' + S.tel)}`;
    await markSent();
  };
}

/* ---------- Einstellungen ---------- */
function viewSettings() {
  const P = { claude: 'Claude (Anthropic)', openai: 'ChatGPT (OpenAI)', gemini: 'Gemini (Google)' };
  const sf = (k, lbl, type = 'text') => `<label class="f">${esc(lbl)}<input data-s="${k}" type="${type}" value="${esc(S[k])}" autocomplete="off"></label>`;
  app.innerHTML = `
  <h1>${esc(t('einstellungen'))}</h1>
  <div class="card"><h2>${esc(t('s_ki'))}</h2>
    <p class="hint">${esc(t('s_info'))}</p>
    <div class="grid">
      <label class="f full">${esc(t('s_anbieter'))}<select data-s="provider">${Object.entries(P).map(([k, v]) => `<option value="${k}"${S.provider === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      ${sf('key_' + S.provider, t('s_key') + ' – ' + P[S.provider], 'password')}
      ${sf('model_' + S.provider, t('s_modell'))}
      <label class="f full" style="flex-direction:row;align-items:center;gap:8px;color:var(--ink)"><input type="checkbox" data-s="doppelt" ${S.doppelt ? 'checked' : ''} style="width:auto">${esc(t('s_doppelt'))}</label>
    </div>
    <div class="row" style="margin-top:10px"><button type="button" class="btn dark" id="bTest">${esc(t('s_test'))}</button></div>
  </div>
  <div class="card"><h2>${esc(t('s_firma'))}</h2><div class="grid">
    ${sf('firma', t('s_firmenname'))}${sf('inhaber', t('s_inhaber'))}${sf('adresse', t('s_adresse'))}${sf('tel', t('s_tel'))}${sf('mail', t('s_mail'))}${sf('web', 'Web')}${sf('ust', t('s_ust'))}${sf('bank', t('s_bank'))}${sf('fuss', t('s_fuss'))}
  </div></div>
  <div class="card"><h2>${esc(t('s_sicher'))}</h2><div class="row">
    <button type="button" class="btn" id="bExp">${esc(t('s_export'))}</button>
    <button type="button" class="btn" id="bImp">${esc(t('s_import'))}</button>
    <input type="file" id="impFile" accept="application/json" hidden></div></div>`;
  app.oninput = app.onchange = e => {
    const el = e.target, k = el.dataset && el.dataset.s; if (!k) return;
    S[k] = el.type === 'checkbox' ? el.checked : el.value.trim(); saveS();
    if (k === 'provider') viewSettings();
  };
  $('#bTest').onclick = async () => {
    busy('…');
    try {
      const c = document.createElement('canvas'); c.width = 400; c.height = 120; const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 120); g.fillStyle = '#000'; g.font = '40px Arial'; g.fillText('Test 123', 20, 75);
      const out = await askAI([c.toDataURL('image/jpeg', 0.9)], 'Welcher Text steht auf dem Bild? Antworte nur als JSON {"text":"..."}');
      busy(false); const j = parseJSON(out); toast(t('test_ok') + ' – ' + (j.text || ''), 4000);
    } catch (e) { busy(false); alert(t('fehler') + ': ' + e.message); }
  };
  $('#bExp').onclick = async () => {
    const docs = await DB.all();
    const blob = new Blob([JSON.stringify({ app: 'auftragsleser', v: 1, docs }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'auftragsleser-sicherung-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
  };
  $('#bImp').onclick = () => $('#impFile').click();
  $('#impFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); for (const d of (j.docs || [])) if (d && d.id) await DB.put(d); toast(t('gespeichert') + ' (' + (j.docs || []).length + ')'); }
    catch (err) { alert(t('fehler') + ': ' + err.message); }
  };
}

/* ---------- Dateien ---------- */
async function onFiles(e) {
  const files = [...(e.target.files || [])]; e.target.value = '';
  if (!files.length) return;
  let pages;
  try { pages = await filesToPages(files); } catch (err) { alert(t('fehler') + ': ' + err.message); return; }
  if (pickTarget === 'add' && cur) {
    cur.pages.push(...pages); await DB.put(cur); toast(t('mehr_bild'));
    return go('edit', cur.id);
  }
  const d = newDoc(); d.pages = pages; d.datum = '';
  await DB.put(d);
  if (curKey()) { try { await readDoc(d); } catch (err) { alert(t('fehler') + ': ' + err.message); } }
  go('edit', d.id);
}

/* ---------- Start ---------- */
function setLang() { document.documentElement.lang = lang; $('#langBtn').textContent = lang === 'de' ? 'TR' : 'DE'; $$('[data-t]').forEach(el => el.textContent = t(el.dataset.t)); }
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { app.oninput = app.onchange = null; go(g.dataset.go); } });
$('#langBtn').onclick = () => { lang = lang === 'de' ? 'tr' : 'de'; localStorage.setItem('al_lang', lang); setLang(); app.oninput = app.onchange = null; cur ? go('edit', cur.id) : go('home'); };
$('#fileCam').onchange = onFiles; $('#filePick').onchange = onFiles;
$('#zoom').onclick = () => $('#zoom').hidden = true;
setLang();
go('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
