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
  if(ds.bzact==="zip"||ds.bzact==="csv"){ bzExport(ds.bzact); return; }
});
document.addEventListener("change", ev=>{ if(ev.target&&ev.target.id==="bzMonth"){ S.bz={month:ev.target.value}; render(); } });

/* Texte: Firma statt Familie + neue Business-Texte (DE/TR/EN) */
(function(){
  if(!window.MCB) return;
  const X={
  de:{tagline:"Geschäftspost im Griff", famOf:"{name}", family:"Firma", members:"Team", familyName:"Firmenname", loading:"Lade Firmen-Post …",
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
  tr:{tagline:"İş postası kontrol altında", famOf:"{name}", family:"Firma", members:"Ekip", familyName:"Firma adı", loading:"Firma postası yükleniyor …",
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
  en:{tagline:"Business mail under control", famOf:"{name}", family:"Company", members:"Team", familyName:"Company name", loading:"Loading company mail …",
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

/* ---------- Scanner: am PC über den Mailcut Scanner-Helfer (http://localhost:47321), am Handy Kamera/Scan-App ---------- */
const BZ_SCAN = "http://localhost:47321";
async function bzScanFetch(path, opt = {}, ms = 4000){
  const c = new AbortController(); const tm = setTimeout(()=>c.abort(), ms);
  try{ return await fetch(BZ_SCAN + path, {method: opt.method || "GET", body: opt.body, headers: Object.assign({"X-Mailcut": "1"}, opt.body ? {"Content-Type": "application/json"} : {}), signal: c.signal, cache: "no-store"}); }
  finally{ clearTimeout(tm); }
}
function bzScanBtn(small){ return `<button class="btn ${small ? "" : "big"}" type="button" data-bzact="scan"><span aria-hidden="true" style="font-size:1.25em">🖨️</span><span>${esc(t("bzScan"))}</span></button>`; }
function bzScanOpen(){
  let o = {}; try{ o = JSON.parse(localStorage.getItem("mcb_scanopts") || "{}"); }catch(e){}
  S.bzs = {phase: COARSE ? "phone" : "check", opts: Object.assign({source: "flatbed", color: "color", dpi: 200}, o), files: [], err: ""};
  bzScanRender(); if(!COARSE) bzScanCheck();
}
function bzScanClose(){ S.bzs = null; const l = document.getElementById("bzLayer"); if(l) l.remove(); }
async function bzScanCheck(){
  if(!S.bzs) return; S.bzs.phase = "check"; S.bzs.err = ""; bzScanRender();
  try{
    const r = await bzScanFetch("/status"); if(!r.ok) throw new Error("status");
    const j = await r.json(); if(!S.bzs) return;
    S.bzs.st = j; S.bzs.phase = "ready";
    if(!(j.scanners || []).some(x=>x.id === S.bzs.opts.id)) S.bzs.opts.id = (j.scanners[0] || {}).id || "";
    bzScanRender(); bzScanFolder();
  }catch(e){ if(S.bzs){ S.bzs.phase = "none"; bzScanRender(); } }
}
async function bzScanFolder(path){
  try{
    const r = await bzScanFetch("/folder", path ? {method: "POST", body: JSON.stringify({path})} : {});
    const j = await r.json(); if(!S.bzs) return;
    if(!r.ok){ S.bzs.err = t("bzScanNoFolder"); bzScanRender(); return; }
    S.bzs.files = j.files || []; S.bzs.folder = j.folder; S.bzs.editFolder = false; bzScanRender();
  }catch(e){}
}
function bzScanErr(code){ return ({nopaper: t("bzScanErrPaper"), noscanner: t("bzScanErrNone"), busy: t("bzScanErrBusy"), offline: t("bzScanErrOffline")})[code] || t("bzScanErrGen"); }
async function bzScanGet(path){ const r = await bzScanFetch(path, {}, 60000); if(!r.ok) throw new Error("get"); return r.blob(); }
async function bzScanDo(dialog){
  const z = S.bzs; if(!z) return;
  try{ localStorage.setItem("mcb_scanopts", JSON.stringify(z.opts)); }catch(e){}
  z.phase = "scanning"; z.err = ""; bzScanRender();
  try{
    const r = await bzScanFetch("/scan", {method: "POST", body: JSON.stringify(Object.assign({}, z.opts, {dialog: !!dialog}))}, 300000);
    const j = await r.json().catch(()=>({}));
    if(!r.ok) throw new Error(j.error || "scan");
    if(!j.pages || !j.pages.length) throw new Error(dialog ? "cancel" : "scan");
    const files = [];
    for(const p of j.pages){ const b = await bzScanGet("/page?id=" + encodeURIComponent(p.id)); files.push(new File([b], p.name, {type: "image/jpeg"})); }
    bzScanClose(); await addFiles(files); toast(t("bzScanOk", {n: files.length}));
  }catch(e){
    if(!S.bzs) return;
    S.bzs.phase = "ready"; S.bzs.err = e.message === "cancel" ? "" : bzScanErr(e.name === "AbortError" ? "" : e.message); bzScanRender();
  }
}
async function bzScanImport(name){
  const z = S.bzs; if(!z) return; z.phase = "scanning"; bzScanRender();
  try{
    const b = await bzScanGet("/file?name=" + encodeURIComponent(name));
    bzScanClose(); await addFiles([new File([b], name, {type: b.type || (name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg")})]); toast(t("bzScanOk", {n: 1}));
  }catch(e){ if(S.bzs){ S.bzs.phase = "ready"; S.bzs.err = t("bzScanErrGen"); bzScanRender(); } }
}
function bzSeg2(key, opts){ const v = S.bzs.opts[key]; return `<div class="bz-seg" style="grid-template-columns:repeat(${opts.length},1fr)">${opts.map(([k, l])=>`<button type="button" data-bzopt="${key}" data-v="${k}" aria-pressed="${String(v) === String(k)}">${esc(l)}</button>`).join("")}</div>`; }
function bzScanBody(){
  const z = S.bzs;
  if(z.phase === "phone") return `<h2>${esc(t("bzScan"))}</h2><p>${esc(t("bzScanPhone"))}</p>
    <label class="btn pri big" for="camIn" data-bzact="scanclose">${I.cam}<span>${esc(t("takePhoto"))}</span></label>
    <ul class="small" style="margin:0;padding-inline-start:1.2em;display:flex;flex-direction:column;gap:6px"><li>${esc(t("bzScanIos"))}</li><li>${esc(t("bzScanAndroid"))}</li></ul>
    <label class="btn" for="fileIn" data-bzact="scanclose">${I.img}<span>${esc(t("pickFiles"))}</span></label>`;
  if(z.phase === "check") return `<h2>${esc(t("bzScan"))}</h2><div class="row"><span class="spin"></span><span>${esc(t("bzScanChecking"))}</span></div>`;
  if(z.phase === "scanning") return `<h2>${esc(t("bzScan"))}</h2><div class="row"><span class="spin"></span><b>${esc(t("bzScanBusy"))}</b></div><p class="small muted">${esc(t("bzScanBusySub"))}</p>`;
  if(z.phase === "none") return `<h2>${esc(t("bzScanSetup"))}</h2><p class="small" style="margin:0">${esc(t("bzScanWhy"))}</p>
    <ol style="margin:0;padding-inline-start:1.3em;display:flex;flex-direction:column;gap:8px"><li>${esc(t("bzScanS1"))}</li><li>${esc(t("bzScanS2"))}</li><li>${esc(t("bzScanS3"))}</li><li>${esc(t("bzScanS4"))}</li></ol>
    <a class="btn pri big" href="/business/Mailcut-Scanner.cmd" download="Mailcut-Scanner.cmd" style="text-decoration:none">${I.down}<span>${esc(t("bzScanDl"))}</span></a>
    <button class="btn" type="button" data-bzact="scancheck">${esc(t("bzScanRetry"))}</button>
    <div class="note small" style="margin:0">${esc(t("bzScanAlt"))}</div>
    <span class="small muted">${esc(t("bzScanMac"))}</span>`;
  const sc = (z.st && z.st.scanners) || [];
  const files = (z.files || []).slice(0, 8);
  return `<h2>${esc(t("bzScan"))}</h2>
    ${z.err ? `<div class="note danger" style="margin:0">${esc(z.err)}</div>` : ""}
    ${sc.length ? `<label class="f">${esc(t("bzScanDev"))}<select class="i" id="bzScanDev">${sc.map(s=>`<option value="${esc(s.id)}" ${s.id === z.opts.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
      <b class="small">${esc(t("bzScanSrc"))}</b>${bzSeg2("source", [["flatbed", t("bzScanFlat")], ["feeder", t("bzScanFeed")]])}
      <b class="small">${esc(t("bzScanColor"))}</b>${bzSeg2("color", [["color", t("bzScanCol")], ["gray", t("bzScanGray")]])}
      <b class="small">${esc(t("bzScanDpi"))}</b>${bzSeg2("dpi", [[200, "200 dpi"], [300, "300 dpi"]])}
      <button class="btn pri big" type="button" data-bzact="scando">🖨️<span>${esc(t("bzScanGo"))}</span></button>
      <button class="linkbtn" type="button" data-bzact="scandialog">${esc(t("bzScanDialog"))}</button>`
    : `<div class="note warn" style="margin:0">${esc(t("bzScanNoDev"))}</div><button class="btn" type="button" data-bzact="scancheck">${esc(t("bzScanRetry"))}</button>`}
    <div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:8px">
      <b>${esc(t("bzScanFolder"))}</b><span class="small muted" style="overflow-wrap:anywhere">📁 ${esc(z.folder || (z.st && z.st.folder) || "")} · <button class="linkbtn" type="button" data-bzact="scanfolder" style="display:inline;padding:0">${esc(t("bzScanFolderChange"))}</button></span>
      ${z.editFolder ? `<div class="row" style="flex-wrap:nowrap"><input class="i" id="bzScanPath" value="${esc(z.folder || "")}" style="flex:1"><button class="btn" type="button" data-bzact="scanfoldersave">${esc(t("save"))}</button></div>` : ""}
      ${files.length ? `<div class="bz-files">${files.map(f=>`<button class="bz-file" type="button" data-bzfile="${esc(f.name)}"><span aria-hidden="true">${f.name.toLowerCase().endsWith(".pdf") ? "📄" : "🖼️"}</span><span class="bz-fn"><b>${esc(f.name)}</b><small>${esc(de((f.time || "").slice(0, 10)))} · ${Math.max(1, Math.round((f.size || 0) / 1024))} KB</small></span></button>`).join("")}</div>` : `<span class="small muted">${esc(t("bzScanFolderEmpty"))}</span>`}
    </div>
    <span class="small muted">${esc(t("bzScanDrop"))}</span>`;
}
function bzScanRender(){
  if(!S.bzs) return;
  let l = document.getElementById("bzLayer");
  if(!l){ l = document.createElement("div"); l.id = "bzLayer"; l.className = "bz-modal"; l.setAttribute("role", "dialog"); l.setAttribute("aria-modal", "true"); document.body.appendChild(l); }
  l.innerHTML = `<div class="card stack bz-mc">${bzScanBody()}<button class="btn" type="button" data-bzact="scanclose">${esc(t("close"))}</button></div>`;
}
document.addEventListener("click", ev=>{
  if(!window.MCB) return;
  const lay = document.getElementById("bzLayer");
  if(lay && ev.target === lay){ bzScanClose(); return; }
  const b = ev.target.closest("[data-bzact^=scan],[data-bzopt],[data-bzfile]"); if(!b) return;
  const a = b.dataset.bzact;
  if(b.dataset.bzopt){ S.bzs.opts[b.dataset.bzopt] = b.dataset.bzopt === "dpi" ? +b.dataset.v : b.dataset.v; bzScanRender(); return; }
  if(b.dataset.bzfile){ bzScanImport(b.dataset.bzfile); return; }
  if(a === "scan") bzScanOpen();
  else if(a === "scanclose"){ if(b.tagName === "LABEL") setTimeout(bzScanClose, 250); else bzScanClose(); }
  else if(a === "scancheck") bzScanCheck();
  else if(a === "scando") bzScanDo(false);
  else if(a === "scandialog") bzScanDo(true);
  else if(a === "scanfolder"){ S.bzs.editFolder = !S.bzs.editFolder; bzScanRender(); }
  else if(a === "scanfoldersave"){ const v = (document.getElementById("bzScanPath") || {}).value; if(v) bzScanFolder(v.trim()); }
}, true);
document.addEventListener("change", ev=>{ if(ev.target && ev.target.id === "bzScanDev" && S.bzs){ S.bzs.opts.id = ev.target.value; } });
document.addEventListener("keydown", ev=>{ if(ev.key === "Escape" && S.bzs) bzScanClose(); });
(function(){
  if(!window.MCB) return;
  const X = {
   de:{bzScan:"Scanner", bzScanChecking:"Suche den Mailcut Scanner-Helfer auf diesem PC …", bzScanBusy:"Scanne …", bzScanBusySub:"Bitte warten, bis der Scanner fertig ist. Beim Einzug werden alle Seiten nacheinander eingezogen.",
     bzScanSetup:"Scanner am PC verbinden", bzScanWhy:"Browser dürfen nicht direkt auf einen Scanner zugreifen. Dafür gibt es den kleinen Mailcut Scanner-Helfer – einmal starten, fertig. Er läuft nur auf diesem PC und spricht nur mit Mailcut.",
     bzScanS1:"„Scanner-Helfer laden“ tippen (Windows 10/11).", bzScanS2:"Die Datei „Mailcut-Scanner.cmd“ doppelklicken. Fragt Windows nach: „Weitere Informationen“ → „Trotzdem ausführen“.",
     bzScanS3:"Das schwarze Fenster offen lassen (verkleinern geht). Auf Wunsch startet es künftig mit Windows.", bzScanS4:"Hier „Erneut prüfen“ tippen. Fragt der Browser, ob Mailcut auf Geräte im lokalen Netzwerk zugreifen darf: „Zulassen“.",
     bzScanDl:"Scanner-Helfer laden (Windows)", bzScanRetry:"Erneut prüfen",
     bzScanAlt:"Ohne Helfer geht es auch: Mit der Scanner-Software als PDF oder JPG speichern und die Datei einfach hierher ziehen – oder „Aus Galerie / PDF wählen“.",
     bzScanMac:"Mac: Vorschau → Ablage → Von Scanner importieren, dann die Datei hierher ziehen.",
     bzScanDev:"Scanner", bzScanSrc:"Papier liegt …", bzScanFlat:"auf dem Glas", bzScanFeed:"im Einzug (mehrere Seiten)", bzScanColor:"Farbe", bzScanCol:"Farbe", bzScanGray:"Graustufen", bzScanDpi:"Auflösung",
     bzScanGo:"Jetzt scannen", bzScanDialog:"Klappt nicht? Windows-Scan-Fenster öffnen", bzScanNoDev:"Der Helfer läuft, findet aber keinen Scanner. Ist er eingeschaltet und in Windows eingerichtet (Einstellungen → Bluetooth und Geräte → Drucker und Scanner)?",
     bzScanFolder:"Aus dem Scan-Ordner holen", bzScanFolderChange:"Ordner ändern", bzScanFolderEmpty:"Noch keine Scans (PDF/JPG) in diesem Ordner.", bzScanNoFolder:"Diesen Ordner gibt es nicht.",
     bzScanDrop:"Tipp: Dateien kann man auch direkt in dieses Fenster ziehen.", bzScanOk:"{n} Seite(n) übernommen",
     bzScanErrPaper:"Kein Papier im Einzug. Bitte Blätter einlegen oder „auf dem Glas“ wählen.", bzScanErrNone:"Kein Scanner gefunden. Bitte einschalten und erneut prüfen.", bzScanErrBusy:"Der Scanner ist gerade beschäftigt. Bitte kurz warten.", bzScanErrOffline:"Der Scanner ist aus oder nicht verbunden.", bzScanErrGen:"Scannen hat nicht geklappt. Bitte nochmal – oder das Windows-Scan-Fenster nehmen.",
     bzScanPhone:"Am Handy ist die Kamera Ihr Scanner: Brief flach hinlegen, Foto machen – Mailcut macht den Rest.", bzScanIos:"iPhone: In der App „Dateien“ → ⋯ → „Dokumente scannen“ – als PDF sichern und hier mit „Aus Galerie / PDF wählen“ holen.", bzScanAndroid:"Android: Google Drive → + → „Scannen“ – das PDF hier mit „Aus Galerie / PDF wählen“ holen."},
   tr:{bzScan:"Scanner", bzScanChecking:"Bu bilgisayarda Mailcut Scanner yardımcısı aranıyor …", bzScanBusy:"Taranıyor …", bzScanBusySub:"Scanner bitirene kadar lütfen bekleyin. Besleyicide tüm sayfalar sırayla çekilir.",
     bzScanSetup:"Scanner'ı bilgisayara bağla", bzScanWhy:"İnternet tarayıcıları (Chrome, Edge) scanner'a doğrudan erişemez. Bunun için küçük Mailcut Scanner yardımcısı var – bir kere başlat, bitti. Sadece bu bilgisayarda çalışır ve sadece Mailcut ile konuşur.",
     bzScanS1:"„Scanner yardımcısını indir“e dokun (Windows 10/11).", bzScanS2:"„Mailcut-Scanner.cmd“ dosyasına çift tıkla. Windows sorarsa: „Ek bilgi“ → „Yine de çalıştır“.",
     bzScanS3:"Siyah pencereyi açık bırak (küçültebilirsin). İstersen bundan sonra Windows ile otomatik başlar.", bzScanS4:"Burada „Tekrar dene“ye dokun. İnternet tarayıcısı, Mailcut'ın yerel ağdaki cihazlara erişmesine izin isterse: „İzin ver“.",
     bzScanDl:"Scanner yardımcısını indir (Windows)", bzScanRetry:"Tekrar dene",
     bzScanAlt:"Yardımcısız da olur: Scanner'ın kendi programıyla PDF veya JPG olarak kaydet ve dosyayı buraya sürükle – ya da „Galeriden / PDF seç“.",
     bzScanMac:"Mac: Önizleme → Dosya → Tarayıcıdan İçe Aktar, sonra dosyayı buraya sürükle.",
     bzScanDev:"Scanner", bzScanSrc:"Kâğıt nerede?", bzScanFlat:"camın üstünde", bzScanFeed:"besleyicide (çok sayfa)", bzScanColor:"Renk", bzScanCol:"Renkli", bzScanGray:"Gri", bzScanDpi:"Çözünürlük",
     bzScanGo:"Şimdi tara", bzScanDialog:"Olmadı mı? Windows tarama penceresini aç", bzScanNoDev:"Yardımcı çalışıyor ama scanner bulamıyor. Açık mı ve Windows'ta kurulu mu (Ayarlar → Bluetooth ve cihazlar → Yazıcılar ve tarayıcılar)?",
     bzScanFolder:"Tarama klasöründen al", bzScanFolderChange:"Klasörü değiştir", bzScanFolderEmpty:"Bu klasörde henüz tarama (PDF/JPG) yok.", bzScanNoFolder:"Bu klasör yok.",
     bzScanDrop:"İpucu: Dosyaları doğrudan bu pencereye sürükleyebilirsin.", bzScanOk:"{n} sayfa alındı",
     bzScanErrPaper:"Besleyicide kâğıt yok. Kâğıt koy ya da „camın üstünde“ seç.", bzScanErrNone:"Scanner bulunamadı. Lütfen aç ve tekrar dene.", bzScanErrBusy:"Scanner şu an meşgul. Biraz bekle.", bzScanErrOffline:"Scanner kapalı ya da bağlı değil.", bzScanErrGen:"Tarama olmadı. Tekrar dene – ya da Windows tarama penceresini kullan.",
     bzScanPhone:"Telefonda kamera senin scanner'ın: mektubu düz koy, fotoğraf çek – gerisini Mailcut yapar.", bzScanIos:"iPhone: „Dosyalar“ uygulaması → ⋯ → „Belgeleri Tara“ – PDF olarak kaydet ve burada „Galeriden / PDF seç“ ile al.", bzScanAndroid:"Android: Google Drive → + → „Tara“ – PDF'i burada „Galeriden / PDF seç“ ile al."},
   en:{bzScan:"Scanner", bzScanChecking:"Looking for the Mailcut scanner helper on this PC …", bzScanBusy:"Scanning …", bzScanBusySub:"Please wait until the scanner is done. With the feeder, all pages are pulled in one after another.",
     bzScanSetup:"Connect a scanner to this PC", bzScanWhy:"Browsers may not access a scanner directly. That's what the small Mailcut scanner helper is for – start it once, done. It runs only on this PC and talks only to Mailcut.",
     bzScanS1:"Tap “Download scanner helper” (Windows 10/11).", bzScanS2:"Double-click “Mailcut-Scanner.cmd”. If Windows asks: “More info” → “Run anyway”.",
     bzScanS3:"Leave the black window open (you can minimise it). If you like, it starts with Windows from now on.", bzScanS4:"Tap “Check again” here. If the browser asks whether Mailcut may access devices on your local network: “Allow”.",
     bzScanDl:"Download scanner helper (Windows)", bzScanRetry:"Check again",
     bzScanAlt:"Works without the helper too: save as PDF or JPG with your scanner software and drag the file here – or “Choose from gallery / PDF”.",
     bzScanMac:"Mac: Preview → File → Import from Scanner, then drag the file here.",
     bzScanDev:"Scanner", bzScanSrc:"Paper is …", bzScanFlat:"on the glass", bzScanFeed:"in the feeder (several pages)", bzScanColor:"Colour", bzScanCol:"Colour", bzScanGray:"Greyscale", bzScanDpi:"Resolution",
     bzScanGo:"Scan now", bzScanDialog:"Not working? Open the Windows scan window", bzScanNoDev:"The helper is running but finds no scanner. Is it switched on and set up in Windows (Settings → Bluetooth & devices → Printers & scanners)?",
     bzScanFolder:"Take from the scan folder", bzScanFolderChange:"Change folder", bzScanFolderEmpty:"No scans (PDF/JPG) in this folder yet.", bzScanNoFolder:"This folder does not exist.",
     bzScanDrop:"Tip: you can also drag files straight into this window.", bzScanOk:"{n} page(s) added",
     bzScanErrPaper:"No paper in the feeder. Insert sheets or choose “on the glass”.", bzScanErrNone:"No scanner found. Please switch it on and check again.", bzScanErrBusy:"The scanner is busy. Please wait a moment.", bzScanErrOffline:"The scanner is off or not connected.", bzScanErrGen:"Scanning did not work. Try again – or use the Windows scan window.",
     bzScanPhone:"On the phone, the camera is your scanner: lay the letter flat, take a photo – Mailcut does the rest.", bzScanIos:"iPhone: in the “Files” app → ⋯ → “Scan Documents” – save as PDF and pick it here with “Choose from gallery / PDF”.", bzScanAndroid:"Android: Google Drive → + → “Scan” – pick the PDF here with “Choose from gallery / PDF”."}};
  for(const k in X){ T[k] = Object.assign(T[k] || {}, X[k]); }
})();
