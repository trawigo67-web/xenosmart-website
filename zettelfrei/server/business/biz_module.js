/* ======================= Mailcut Business (nur wenn window.MCB) ======================= */
const BZ_BELEG = {
  eingangsrechnung:["Eingangsrechnung","Gelen fatura","Incoming invoice",8],
  ausgangsrechnung:["Ausgangsrechnung","Giden fatura","Outgoing invoice",8],
  gutschrift:["Gutschrift","Alacak dekontu","Credit note",8],
  quittung:["Quittung / Kassenbon","Makbuz / fiş","Receipt",8],
  kontoauszug:["Kontoauszug","Hesap dökümü","Bank statement",8],
  mahnung:["Mahnung","Ödeme ihtarı","Payment reminder",6],
  angebot:["Angebot","Teklif","Quote",6],
  auftrag:["Auftrag / Bestellung","Sipariş","Order",6],
  lieferschein:["Lieferschein","İrsaliye","Delivery note",6],
  vertrag:["Vertrag","Sözleşme","Contract",6],
  geschaeftsbrief:["Geschäftsbrief","İş yazışması","Business letter",6],
  bescheid:["Bescheid (Finanzamt / Behörde)","Resmî karar / tebligat","Official notice",10,true],
  sonstiges:["Sonstiges","Diğer","Other",6]
};
const BZ_KAT = {
  wareneinkauf:["Wareneinkauf","Mal alımı","Goods purchase"], fremdleistung:["Fremdleistungen","Dış hizmetler","Subcontracting"],
  miete:["Miete & Nebenkosten","Kira ve yan giderler","Rent"], energie:["Strom, Gas, Wasser","Elektrik, gaz, su","Utilities"],
  versicherung:["Versicherungen","Sigortalar","Insurance"], kfz:["Kfz-Kosten","Araç giderleri","Vehicle"], reise:["Reisekosten","Seyahat","Travel"],
  bewirtung:["Bewirtung","Ağırlama","Entertainment"], telefon:["Telefon & Internet","Telefon ve internet","Phone & internet"],
  buero:["Bürobedarf","Büro malzemesi","Office supplies"], werbung:["Werbung","Reklam","Advertising"], reparatur:["Reparatur & Wartung","Tamir ve bakım","Repairs"],
  personal:["Personal","Personel","Staff"], beratung:["Steuerberater & Beratung","Mali müşavir ve danışmanlık","Advisors"],
  bank:["Bank & Gebühren","Banka masrafları","Bank fees"], steuern:["Steuern & Abgaben","Vergiler ve harçlar","Taxes"],
  einnahme:["Einnahme / Umsatz","Gelir / satış","Income"], sonstiges:["Sonstiges","Diğer","Other"]
};
const BZ_INV = new Set(["eingangsrechnung","quittung","gutschrift"]);
const bzL = a => a ? (S.lang==="tr"?a[1]:S.lang==="de"?a[0]:a[2]) : "";
const bzArea = l => l && l.bereich==="firma" ? "firma" : "privat";
const bzNum = v => { if(v==null||v===""||v==="null") return ""; if(typeof v==="number") return isFinite(v)?Math.round(v*100)/100:""; const n=Number(String(v).replace(/[^\d,.-]/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".")); return isFinite(n)?Math.round(n*100)/100:""; };
const BZ_PROMPT_FIELDS = `"bereich":"firma oder privat – firma, wenn der Brief an den Betrieb geht oder geschäftlich ist (Lieferant, Kunde, Finanzamt wegen Umsatzsteuer/Gewerbe, IHK, Berufsgenossenschaft, Geschäftskonto); privat, wenn er die Person/Familie privat betrifft",
"belegart":"eine von: ${Object.keys(BZ_BELEG).join(", ")}",
"rechnungsnr":"Rechnungs- oder Belegnummer oder null",
"netto":Nettobetrag in Euro als Zahl oder null,
"ustSatz":19 oder 7 oder 0 oder null,
"ust":Umsatzsteuer-Betrag in Euro als Zahl oder null,
"brutto":Gesamtbetrag in Euro als Zahl oder null,
"ustId":"USt-IdNr. oder Steuernummer des Absenders oder null",
"buchKat":"eine von: ${Object.keys(BZ_KAT).join(", ")}",
"leistungsdatum":"YYYY-MM-DD oder null",
`;
function bzKeep(l){
  if(bzArea(l)!=="firma") return null;
  const b=BZ_BELEG[l.belegart]||BZ_BELEG.sonstiges; const d=l.letterDate||l.receivedAt||(l.createdAt||"").slice(0,10); const y=parseInt(String(d).slice(0,4),10);
  if(!y) return null; return {date:(y+b[3])+"-12-31", years:b[3], rec:!!b[4]};
}
function bzKeepText(l){ const k=bzKeep(l); return k ? t("bzKeepUntil",{d:de(k.date)})+(k.rec?" "+t("bzKeepRec"):"") : ""; }
function bzFromAI(r, cur){
  const o={};
  o.bereich = r.bereich==="privat"?"privat":r.bereich==="firma"?"firma":(cur.bereich||"firma");
  o.belegart = BZ_BELEG[r.belegart]?r.belegart:(o.bereich==="firma"?"geschaeftsbrief":"");
  o.rechnungsnr = str(r.rechnungsnr,60); o.ustId=str(r.ustId,40); o.buchKat = BZ_KAT[r.buchKat]?r.buchKat:"";
  o.netto=bzNum(r.netto); o.ust=bzNum(r.ust); const br=bzNum(r.brutto);
  o.ustSatz = [19,7,0].includes(Number(r.ustSatz)) && r.ustSatz!==null && r.ustSatz!=="" ? String(Number(r.ustSatz)) : "";
  if(br!=="" && (cur.amount===""||cur.amount==null)) o.amount=br;
  const gross = o.amount!==undefined?o.amount:cur.amount;
  if(o.netto!=="" && o.ust==="" && gross!=="" && gross!=null) o.ust=Math.round((gross-o.netto)*100)/100;
  if(o.netto==="" && o.ust!=="" && gross!=="" && gross!=null) o.netto=Math.round((gross-o.ust)*100)/100;
  o.leistungsdatum = isDate(r.leistungsdatum);
  if(o.bereich==="firma"){ const k=bzKeep({...cur,...o}); if(k) o.keep=t("bzKeepUntil",{d:de(k.date)})+" (§ 147 AO)"; }
  return o;
}
function bzBody(x){ return {bereich:x.bereich||"privat", belegart:x.belegart||"", rechnungsnr:x.rechnungsnr||"", netto:bzNum(x.netto), ustSatz:x.ustSatz||"", ust:bzNum(x.ust), ustId:x.ustId||"", buchKat:x.buchKat||"", leistungsdatum:x.leistungsdatum||"", paidAt:x.paidAt||""}; }
function bzSeg(cur){ return `<div class="bz-seg" role="group" aria-label="${esc(t("bzArea"))}"><button type="button" data-bz="firma" aria-pressed="${cur==="firma"}">🏢 ${esc(t("bzFirma"))}</button><button type="button" data-bz="privat" aria-pressed="${cur!=="firma"}">🏠 ${esc(t("bzPrivat"))}</button></div>`; }
function bzFields(x, p){
  const belege=[["","—"],...Object.keys(BZ_BELEG).map(k=>[k,bzL(BZ_BELEG[k])])], kats=[["","—"],...Object.keys(BZ_KAT).map(k=>[k,bzL(BZ_KAT[k])])];
  const num='step="0.01" inputmode="decimal"';
  return `<div class="grid g2 rsp">${sel(p+"belegart",belege,x.belegart,t("bzBeleg"))}${inp(p+"rechnungsnr",x.rechnungsnr,t("bzNr"),"text",'autocapitalize="characters" autocorrect="off"')}</div>
    <div class="grid g2 rsp">${inp(p+"netto",x.netto,t("bzNet")+" (€)","number",num)}${sel(p+"ustSatz",[["","—"],["19","19 %"],["7","7 %"],["0","0 %"]],x.ustSatz,t("bzVatRate"))}</div>
    <div class="grid g2 rsp">${inp(p+"ust",x.ust,t("bzVat")+" (€)","number",num)}${sel(p+"buchKat",kats,x.buchKat,t("bzKat"))}</div>
    <div class="grid g2 rsp">${inp(p+"leistungsdatum",x.leistungsdatum,t("bzPerf"),"date")}${inp(p+"ustId",x.ustId,t("bzUstId"),"text",'autocapitalize="characters" autocorrect="off"')}</div>`;
}
function bzReview(x){
  const f=x.bereich==="firma";
  return `<div class="card stack" style="border:2px solid #0b1f4d;box-shadow:none"><b>${esc(t("bzArea"))}</b>${bzSeg(x.bereich)}
    ${f?bzFields(x,"")+`<span class="small muted">${esc(t("bzGrossHint"))}</span>`:""}</div>`;
}
function bzSheet(l){
  const f=bzArea(l)==="firma", k=bzKeepText(l);
  return `<div class="stack" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><b>${esc(t("bzArea"))}</b>${bzSeg(bzArea(l))}
    ${f?bzFields(l,"d:")+inp("d:paidAt",l.paidAt,t("bzPaid"),"date")+(k?`<span class="small muted">🗄️ ${esc(k)}</span>`:""):""}</div>`;
}
function bzTag(l){ return `<span class="bz-tag ${bzArea(l)}">${esc(t(bzArea(l)==="firma"?"bzFirma":"bzPrivat"))}</span>`; }
function bzChips(){ const v=S.filter.bz||""; return `<div class="chips" role="group" aria-label="${esc(t("bzArea"))}">${[["",t("all")],["firma","🏢 "+t("bzFirma")],["privat","🏠 "+t("bzPrivat")]].map(([k,lab])=>`<button class="chip" type="button" data-bzf="${k}" aria-pressed="${v===k}">${esc(lab)}</button>`).join("")}</div>`; }

/* Mitarbeiter und Steuerberater sehen nur Firmenpost */
(function(){ let _L=S.letters||[]; try{ Object.defineProperty(S,"letters",{configurable:true,enumerable:true,
  get(){ if(!window.MCB) return _L; const m=S.members&&S.members.find(x=>x.id===S.me); return (m&&(m.role==="mitarbeiter"||m.role==="berater"))?_L.filter(l=>bzArea(l)==="firma"):_L; },
  set(v){ _L=v; } }); }catch(e){} })();

function bzMonthList(){ const out=[]; const d=new Date(); for(let i=0;i<18;i++){ const x=new Date(d.getFullYear(), d.getMonth()-i, 1); out.push(x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")); } return out; }
function bzMonthName(m){ const [y,mo]=m.split("-").map(Number); return new Date(y,mo-1,1).toLocaleDateString({de:"de-DE",tr:"tr-TR"}[S.lang]||"en-GB",{month:"long",year:"numeric"}); }
function bzDate(l){ return l.letterDate||l.receivedAt||(l.createdAt||"").slice(0,10); }
function bzMonthLetters(m){ return S.letters.filter(l=>bzArea(l)==="firma" && (m==="all"||bzDate(l).startsWith(m))).sort((a,b)=>bzDate(a).localeCompare(bzDate(b))); }
function bzSum(list, kinds, key){ return Math.round(list.filter(l=>kinds.has(l.belegart)).reduce((s,l)=>s+(Number(l[key])||0),0)*100)/100; }
function viewBuero(){
  if(!S.bz) S.bz={month:bzMonthList()[1]};
  const m=S.bz.month, list=bzMonthLetters(m);
  const outK=new Set(["ausgangsrechnung"]);
  const inNet=bzSum(list,BZ_INV,"netto"), inVat=bzSum(list,BZ_INV,"ust"), outNet=bzSum(list,outK,"netto"), outVat=bzSum(list,outK,"ust");
  const openInv=S.letters.filter(l=>bzArea(l)==="firma" && OPEN.has(l.status) && l.amount!=="" && l.amount!=null && (l.belegart==="eingangsrechnung"||l.belegart==="mahnung"));
  const openSum=Math.round(openInv.reduce((s,l)=>s+(Number(l.amount)||0),0)*100)/100;
  const missing=list.filter(l=>(BZ_INV.has(l.belegart)||outK.has(l.belegart)) && (l.netto===""||l.netto==null||l.ust===""||l.ust==null)).length;
  const today=todayStr();
  const ret=S.letters.map(l=>({l,k:bzKeep(l)})).filter(x=>x.k);
  const free=ret.filter(x=>x.k.date<today), soon=ret.filter(x=>x.k.date>=today).sort((a,b)=>a.k.date.localeCompare(b.k.date)).slice(0,5);
  const rows=list.map(l=>`<tr><td>${esc(de(bzDate(l)))}</td><td><button class="linkbtn" type="button" data-open="${esc(l.id)}" style="background:none;border:0;padding:0;color:inherit;text-align:start;font:inherit;text-decoration:underline">${esc(l.sender||l.title||"—")}</button><div class="small muted">${esc(bzL(BZ_BELEG[l.belegart])||"")}${l.rechnungsnr?" · "+esc(l.rechnungsnr):""}</div></td><td class="n">${esc(euro(l.amount))}</td></tr>`).join("");
  return `<h1>${esc(t("bzOffice"))}</h1>
  <section class="card stack">
    <label class="f">${esc(t("bzMonth"))}<select class="i" id="bzMonth">${bzMonthList().map(x=>`<option value="${x}" ${x===m?"selected":""}>${esc(bzMonthName(x))}</option>`).join("")}<option value="all" ${m==="all"?"selected":""}>${esc(t("all"))}</option></select></label>
    <div class="bz-kpi">
      <div><span class="small muted">${esc(t("bzCount"))}</span><b>${list.length}</b></div>
      <div><span class="small muted">${esc(t("bzOpen"))}</span><b>${esc(euro(openSum)||"0,00 €")}</b><span class="small muted">${openInv.length}</span></div>
      <div><span class="small muted">${esc(t("bzIn"))}</span><b>${esc(euro(inNet)||"0,00 €")}</b><span class="small muted">${esc(t("bzVorst"))}: ${esc(euro(inVat)||"0,00 €")}</span></div>
      <div><span class="small muted">${esc(t("bzOut"))}</span><b>${esc(euro(outNet)||"0,00 €")}</b><span class="small muted">${esc(t("bzUst"))}: ${esc(euro(outVat)||"0,00 €")}</span></div>
    </div>
    ${missing?`<div class="note warn small">${esc(t("bzMissing",{n:missing}))}</div>`:""}
    <button class="btn pri big" type="button" data-bzact="zip" ${list.length?"":"disabled"}>${I.down}<span>${esc(t("bzZip"))}</span></button>
    <span class="small muted">${esc(t("bzZipSub"))}</span>
    <button class="btn" type="button" data-bzact="csv" ${list.length?"":"disabled"}>${I.down}<span>${esc(t("bzCsv"))}</span></button>
    <div id="bzProg" class="small muted"></div>
  </section>
  <section class="card stack"><h2>${esc(t("bzCount"))} · ${esc(m==="all"?t("all"):bzMonthName(m))}</h2>
    ${list.length?`<table class="bz-tbl"><tbody>${rows}</tbody></table>`:`<p class="muted">${esc(t("bzNone"))}</p>`}
  </section>
  ${acc("bz:ret",t("bzRet"),`<p class="small" style="margin:0">${esc(t("bzRetInfo"))}</p>
    ${free.length?`<b>${esc(t("bzRetFree"))}</b><div class="list">${free.map(x=>letterRow(x.l)).join("")}</div>`:`<p class="muted small">${esc(t("bzRetNone"))}</p>`}
    ${soon.length?`<table class="bz-tbl"><tbody>${soon.map(x=>`<tr><td>${esc(x.l.sender||x.l.title||"")}</td><td class="n">${esc(de(x.k.date))}</td></tr>`).join("")}</tbody></table>`:""}`)}
  ${acc("bz:team",t("bzRoles"),`<p class="small" style="margin:0">${esc(t("bzRolesInfo"))}</p><button class="btn" type="button" data-go="familie">${I.people}<span>${esc(t("members"))}</span></button>`)}
  <p class="small muted">${esc(t("bzDisclaimer"))}</p>`;
}
VIEWS.buero = viewBuero;

/* ---------- Export: CSV + ZIP (ohne Bibliothek, ZIP „stored“) ---------- */
function bzCsv(list){
  const n=v=>v===""||v==null||isNaN(v)?"":Number(v).toFixed(2).replace(".",",");
  const cols=[["Belegdatum",l=>de(bzDate(l))],["Leistungsdatum",l=>de(l.leistungsdatum)],["Belegart",l=>BZ_BELEG[l.belegart]?BZ_BELEG[l.belegart][0]:""],["Rechnungsnummer",l=>l.rechnungsnr],["Absender",l=>l.sender],["USt-IdNr./Steuernr.",l=>l.ustId],["Kategorie",l=>BZ_KAT[l.buchKat]?BZ_KAT[l.buchKat][0]:""],["Netto",l=>n(l.netto)],["USt-Satz",l=>l.ustSatz?l.ustSatz+" %":""],["USt",l=>n(l.ust)],["Brutto",l=>n(l.amount)],["Bezahlt am",l=>de(l.paidAt)],["Status",l=>(T.de["st_"+l.status]||l.status)],["Betreff",l=>l.title],["Aktenzeichen/Kundennr.",l=>l.reference],["IBAN",l=>l.iban],["Dateien",l=>(l._files||[]).join(", ")]];
  const cell=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  return "﻿"+cols.map(c=>cell(c[0])).join(";")+"\r\n"+list.map(l=>cols.map(c=>cell(c[1](l))).join(";")).join("\r\n")+"\r\n";
}
const BZ_CRC=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
function bzCrc(u){ let c=0xFFFFFFFF; for(let i=0;i<u.length;i++) c=BZ_CRC[(c^u[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function bzZip(files){
  const enc=new TextEncoder(), parts=[], central=[]; let off=0;
  const now=new Date(), dt=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))&0xFFFF, dd=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xFFFF;
  for(const f of files){
    const name=enc.encode(f.name), data=f.data, crc=bzCrc(data);
    const h=new DataView(new ArrayBuffer(30)); h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,0,true); h.setUint16(10,dt,true); h.setUint16(12,dd,true); h.setUint32(14,crc,true); h.setUint32(18,data.length,true); h.setUint32(22,data.length,true); h.setUint16(26,name.length,true); h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer), name, data);
    const c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(10,0,true); c.setUint16(12,dt,true); c.setUint16(14,dd,true); c.setUint32(16,crc,true); c.setUint32(20,data.length,true); c.setUint32(24,data.length,true); c.setUint16(28,name.length,true); c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer), name); off+=30+name.length+data.length;
  }
  const csize=central.reduce((s,p)=>s+p.length,0);
  const e=new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,csize,true); e.setUint32(16,off,true);
  return new Blob([...parts,...central,new Uint8Array(e.buffer)],{type:"application/zip"});
}
function bzSafe(s){ return String(s||"").normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/ß/g,"ss").replace(/ı/g,"i").replace(/[^A-Za-z0-9._-]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"Beleg"; }
function bzDownload(blob, name){
  try{ const u=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),60000); }
  catch(e){ toast(t("bzFail")); }
}
async function bzExport(kind){
  const m=S.bz?S.bz.month:"all", list=bzMonthLetters(m).map(l=>({...l}));
  const base="Mailcut-"+bzSafe(S.settings.familyName||"Firma")+"-"+(m==="all"?"alle":m);
  const prog=$("#bzProg");
  if(kind==="csv"){ bzDownload(new Blob([bzCsv(list)],{type:"text/csv;charset=utf-8"}), base+".csv"); return; }
  const files=[]; let done=0, total=list.reduce((s,l)=>s+(l.pages||[]).length,0);
  for(const l of list){
    l._files=[];
    for(let i=0;i<(l.pages||[]).length;i++){
      const p=l.pages[i];
      if(prog) prog.textContent=t("bzBuilding",{n:++done,m:total});
      try{
        const r=await fetch("/_blob/"+encodeURIComponent(p.id),{credentials:"same-origin"}); if(!r.ok) continue;
        const ct=r.headers.get("content-type")||""; const ext=p.type==="pdf"||ct.includes("pdf")?"pdf":ct.includes("png")?"png":ct.includes("webp")?"webp":"jpg";
        const nm="Belege/"+bzDate(l)+"_"+bzSafe(l.sender)+(l.rechnungsnr?"_"+bzSafe(l.rechnungsnr):"")+"_"+(i+1)+"."+ext;
        files.push({name:nm, data:new Uint8Array(await r.arrayBuffer())}); l._files.push(nm.slice(7));
      }catch(e){}
    }
  }
  files.unshift({name:base+".csv", data:new TextEncoder().encode(bzCsv(list))});
  if(prog) prog.textContent=t("bzDone");
  bzDownload(bzZip(files), base+".zip");
}

document.addEventListener("click", ev=>{
  const b=ev.target.closest("[data-bz],[data-bzf],[data-bzact]"); if(!b||!window.MCB) return;
  const ds=b.dataset;
  if(ds.bz){ if(S.openId){ patchLetter(S.openId,{bereich:ds.bz}, t("bzArea")+": "+t(ds.bz==="firma"?"bzFirma":"bzPrivat")); } else if(S.draft){ S.draft.data.bereich=ds.bz; render(); } return; }
  if(ds.bzf!=null){ S.filter.bz=ds.bzf; render(); return; }
  if(ds.bzact){ bzExport(ds.bzact); return; }
});
document.addEventListener("change", ev=>{ if(ev.target&&ev.target.id==="bzMonth"){ S.bz={month:ev.target.value}; render(); } });

/* Texte: Firma statt Familie + neue Business-Texte (DE/TR/EN) */
(function(){
  if(!window.MCB) return;
  const X={
  de:{tagline:"Geschäftspost im Griff", family:"Firma", members:"Team", familyName:"Firmenname", loading:"Lade Firmen-Post …",
    privacy:"Alle Briefe bleiben im geschützten Bereich eurer Firma. Nur eingeladene Personen sehen sie.",
    setupText:"Leg zuerst dein Team an (dich, Mitarbeiter, Steuerberater). Danach fotografierst du den ersten Brief.",
    budgetPrivacy:"Nur Inhaber sehen das Budget.", adult:"Inhaber / Chef", child:"Familie (privat)",
    bzOffice:"Büro & Steuerberater", bzMail:"E-Mails", bzArea:"Bereich", bzFirma:"Firma", bzPrivat:"Privat",
    bzBeleg:"Belegart", bzNr:"Rechnungs-Nr.", bzNet:"Netto", bzVatRate:"USt-Satz", bzVat:"USt-Betrag", bzKat:"Buchungs-Kategorie",
    bzUstId:"USt-IdNr. / Steuernr. (Absender)", bzPerf:"Leistungsdatum", bzPaid:"Bezahlt am", bzGrossHint:"Der Gesamtbetrag (brutto) steht oben bei „Betrag“.",
    bzKeepUntil:"Aufbewahren bis {d}", bzKeepRec:"(Empfehlung)", bzMonth:"Monat", bzCount:"Belege", bzIn:"Ausgaben netto", bzVorst:"Vorsteuer",
    bzOut:"Einnahmen netto", bzUst:"Umsatzsteuer", bzOpen:"Offene Rechnungen", bzZip:"Paket für Steuerberater (ZIP)",
    bzZipSub:"Eine Datei mit Tabelle (Excel) und allen Fotos/PDFs des Monats – einfach per E-Mail an den Steuerberater schicken.",
    bzCsv:"Nur Tabelle (CSV für Excel)", bzMissing:"{n} Rechnung(en) ohne Netto oder USt – bitte im Brief prüfen.", bzNone:"Keine Firmen-Belege in diesem Monat.",
    bzRet:"Aufbewahrungsfristen", bzRetInfo:"Rechnungen und andere Buchungsbelege: 8 Jahre. Geschäftsbriefe, Angebote, Verträge: 6 Jahre. Bücher und Jahresabschlüsse: 10 Jahre. Die Frist beginnt am Ende des Kalenderjahres (§ 147 AO, § 257 HGB). Im Zweifel den Steuerberater fragen.",
    bzRetFree:"Frist abgelaufen – Papier darf weg:", bzRetNone:"Noch bei keinem Brief abgelaufen.", bzRoles:"Team & Steuerberater",
    bzRolesInfo:"Lade Mitarbeiter und deinen Steuerberater mit dem Einladungscode ein (Firma → Konto). Gib ihnen die Rolle „Mitarbeiter“ oder „Steuerberater“: Sie sehen dann nur Firmenpost, keine private Post.",
    bzRoleStaff:"Mitarbeiter", bzRoleAdvisor:"Steuerberater", bzDisclaimer:"Mailcut hilft beim Sortieren und Vorbereiten – es ersetzt keine Buchhaltung und keine Steuerberatung.",
    bzBuilding:"Paket wird gebaut … {n}/{m}", bzDone:"Fertig – Datei wird gespeichert.", bzFail:"Download nicht möglich."},
  tr:{tagline:"İş postası kontrol altında", family:"Firma", members:"Ekip", familyName:"Firma adı", loading:"Firma postası yükleniyor …",
    privacy:"Tüm mektuplar firmanızın korumalı alanında kalır. Sadece davet edilenler görür.",
    setupText:"Önce ekibini ekle (sen, çalışanlar, mali müşavir). Sonra ilk mektubu fotoğrafla.",
    budgetPrivacy:"Bütçeyi sadece firma sahipleri görür.", adult:"Firma sahibi / patron", child:"Aile (özel)",
    bzOffice:"Büro ve mali müşavir", bzMail:"E-postalar", bzArea:"Alan", bzFirma:"Firma", bzPrivat:"Özel",
    bzBeleg:"Belge türü", bzNr:"Fatura no", bzNet:"Net", bzVatRate:"KDV oranı", bzVat:"KDV tutarı", bzKat:"Muhasebe kategorisi",
    bzUstId:"Gönderenin vergi no. (USt-IdNr.)", bzPerf:"Hizmet tarihi", bzPaid:"Ödeme tarihi", bzGrossHint:"Toplam tutar (brüt) yukarıda „Tutar“ alanında.",
    bzKeepUntil:"{d} tarihine kadar sakla", bzKeepRec:"(tavsiye)", bzMonth:"Ay", bzCount:"Belgeler", bzIn:"Giderler (net)", bzVorst:"İndirilecek KDV (Vorsteuer)",
    bzOut:"Gelirler (net)", bzUst:"Hesaplanan KDV (Umsatzsteuer)", bzOpen:"Ödenmemiş faturalar", bzZip:"Mali müşavir paketi (ZIP)",
    bzZipSub:"Tablo (Excel) ve ayın tüm fotoğraf/PDF'leri tek dosyada – mali müşavire e-postayla gönder.",
    bzCsv:"Sadece tablo (Excel için CSV)", bzMissing:"{n} faturada net veya KDV eksik – lütfen mektupta kontrol et.", bzNone:"Bu ay firma belgesi yok.",
    bzRet:"Saklama süreleri", bzRetInfo:"Faturalar ve muhasebe belgeleri: 8 yıl. İş yazışmaları, teklifler, sözleşmeler: 6 yıl. Defterler ve bilançolar: 10 yıl. Süre takvim yılının sonunda başlar (§ 147 AO, § 257 HGB). Emin değilsen mali müşavirine sor.",
    bzRetFree:"Süresi doldu – kâğıdı atabilirsin:", bzRetNone:"Henüz süresi dolan mektup yok.", bzRoles:"Ekip ve mali müşavir",
    bzRolesInfo:"Çalışanlarını ve mali müşavirini davet koduyla ekle (Firma → Hesap). Rollerini „Çalışan“ veya „Mali müşavir“ yap: o zaman sadece firma postasını görürler, özel postayı göremezler.",
    bzRoleStaff:"Çalışan", bzRoleAdvisor:"Mali müşavir", bzDisclaimer:"Mailcut düzenlemeye ve hazırlamaya yardım eder – muhasebe ve mali müşavirlik yerine geçmez.",
    bzBuilding:"Paket hazırlanıyor … {n}/{m}", bzDone:"Hazır – dosya kaydediliyor.", bzFail:"İndirme mümkün değil."},
  en:{tagline:"Business mail under control", family:"Company", members:"Team", familyName:"Company name", loading:"Loading company mail …",
    privacy:"All letters stay in your company's protected area. Only invited people see them.",
    setupText:"First add your team (you, staff, tax advisor). Then photograph the first letter.",
    budgetPrivacy:"Only owners see the budget.", adult:"Owner / boss", child:"Family (private)",
    bzOffice:"Office & tax advisor", bzMail:"Emails", bzArea:"Area", bzFirma:"Business", bzPrivat:"Private",
    bzBeleg:"Document type", bzNr:"Invoice no.", bzNet:"Net", bzVatRate:"VAT rate", bzVat:"VAT amount", bzKat:"Bookkeeping category",
    bzUstId:"Sender VAT ID / tax no.", bzPerf:"Service date", bzPaid:"Paid on", bzGrossHint:"The total (gross) is in “Amount” above.",
    bzKeepUntil:"Keep until {d}", bzKeepRec:"(recommendation)", bzMonth:"Month", bzCount:"Documents", bzIn:"Expenses (net)", bzVorst:"Input VAT",
    bzOut:"Income (net)", bzUst:"Output VAT", bzOpen:"Unpaid invoices", bzZip:"Package for tax advisor (ZIP)",
    bzZipSub:"One file with the table (Excel) and all photos/PDFs of the month – just email it to your tax advisor.",
    bzCsv:"Table only (CSV for Excel)", bzMissing:"{n} invoice(s) without net or VAT – please check the letter.", bzNone:"No business documents this month.",
    bzRet:"Retention periods", bzRetInfo:"Invoices and other accounting records: 8 years. Business letters, quotes, contracts: 6 years. Books and annual accounts: 10 years. The period starts at the end of the calendar year (§ 147 AO, § 257 HGB). If in doubt, ask your tax advisor.",
    bzRetFree:"Period over – paper may be discarded:", bzRetNone:"No period has ended yet.", bzRoles:"Team & tax advisor",
    bzRolesInfo:"Invite staff and your tax advisor with the invite code (Company → Account). Give them the role “Staff” or “Tax advisor”: they then see only business mail, no private mail.",
    bzRoleStaff:"Staff", bzRoleAdvisor:"Tax advisor", bzDisclaimer:"Mailcut helps you sort and prepare – it does not replace bookkeeping or tax advice.",
    bzBuilding:"Building package … {n}/{m}", bzDone:"Done – saving file.", bzFail:"Download not possible."}};
  for(const k in X){ T[k]=Object.assign(T[k]||{}, X[k]); }
})();
