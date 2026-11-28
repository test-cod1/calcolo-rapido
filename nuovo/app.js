// Calcolo rapido — interfaccia «Piatto».
// Tutti i conti e le regole sui dati stanno in ../core/ (testati con npm test);
// qui c'è solo l'interfaccia. Le diete stanno nella stessa memoria del browser
// della versione classica (../), con lo stesso formato.

import {
  PASTI, MAX_DIETE, MAX_GIORNATE, MAX_NOTA, MAX_NOME, MAX_NOME_ALIMENTO, MAX_GRAMMI_VOCE,
  MAX_ANNULLA, MAX_BYTE_FILE, MISURE, COLORI_DIETA, FATTORI_ATTIVITA, GIORNI_PROMEMORIA_COPIA,
  ETA_ADULTA
} from "../core/costanti.js";
import {
  round1, dec, arrotonda, fmtNumero, escapeHtml as esc, formattaNome, segno, elencoNomi
} from "../core/testo.js";
import {
  misureDisponibili, grammiDaMisura, misuraDaGrammi, arrotondaQuantita, etichettaMisura,
  quantitaVoce, testoQuantitaVoce, scriviQuantitaVoce
} from "../core/misure.js";
import {
  calcolaVoce, totaliVoci, totaliDi, vociDi, pastiVuoti, ripartizioneMacro, quotePasti,
  kcalFuoriDaiMacro, avvisoCoerenza, copiaPer100, normalizzaPer100, testoAssenti, mediaGiornate
} from "../core/nutrienti.js";
import { creaCatalogo, categorieCompatibili, categorieOrfane } from "../core/catalogo.js";
import {
  creaDietaVuota, creaGiornata, creaPastiVuoti, creaRipartizioneTipica, sommaRipartizione,
  ripartizioneValida, obiettivoPasto, scostamentoPasto, nomeGiornataLibero, nomeDietaLibero,
  nomeDietaUnico, coloreDietaLibero, nomeColore, nuovoIdAlimento, recuperaAssenti, vociDelAlimento,
  archivioHaContenuto, contenutoEsportazione, nomeFileSalvataggio, valutaImportazione,
  spostaGiornata, spostaPasto, esitoSpostaPasto, creaArchivioVuoto, attivitaValida
} from "../core/archivio.js";
import { calcolaFabbisogno, notaGkg, notaPercGrassi, gPerKgSuggerito } from "../core/fabbisogno.js";
import { candidatiSostituzione, applicaSostituzione } from "../core/sostituzioni.js";
import { testoPasto, testoGiornata, testoTutteLeGiornate } from "../core/testo-esportato.js";
import * as store from "./store.js";

// ================= Aspetto =================

// Tinte dei colori della dieta (chiaro, notte). Gli id sono quelli salvati.
const TINTE = {
  verde: ["#2f8a5c", "#6bcf9f"], blu: ["#2f62b8", "#86aff0"], viola: ["#6a4fc4", "#ad97f2"],
  ambra: ["#a86a0c", "#ecbb57"], mattone: ["#b84a3c", "#f09584"], turchese: ["#12858a", "#5acfd0"],
  rosa: ["#b23f7c", "#ef93c2"], ardesia: ["#4c5668", "#a8b2c4"]
};
const CAT = {
  "Verdure, funghi": ["🥦", 110], "Frutta fresca, secca, farine, succhi": ["🍎", 8], "Carni di tutti I tipi, frattaglie": ["🍗", 18],
  "Pesci, crostacei, molluschi": ["🐟", 200], "Formaggi": ["🧀", 45], "Latte e yogurt": ["🥛", 210], "Uova": ["🥚", 38],
  "Legumi e prodotti della soia": ["🌱", 95], "Cereali, farine, pasta, crakers": ["🌾", 34], "Tuberi, patate, fecola": ["🥔", 28],
  "Oli, margarine, burro, panna": ["🫒", 70], "Insaccati e salumi": ["🥓", 355], "Dolci, ciocc, zucchero, marmellate": ["🍫", 20],
  "Brioches, merendine, biscotti": ["🍪", 30], "Bevande alcoliche, analcoliche": ["🍷", 330], "Erbe aromatiche, spezie": ["🌿", 130],
  "Miscellanea": ["🍽️", 240]
};
const ART = { "Colazione": "alla colazione", "Spuntino mattina": "allo spuntino", "Pranzo": "al pranzo", "Merenda": "alla merenda", "Cena": "alla cena", "Spuntino serale": "allo spuntino serale" };
const DESCR_ATTIVITA = {
  "Sedentario": "poco o nessun movimento", "Leggero": "1–3 allenamenti a settimana", "Moderato": "3–5 allenamenti a settimana",
  "Intenso": "6–7 allenamenti a settimana", "Molto intenso": "lavoro fisico o doppi allenamenti"
};
const ICONA = {
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/></svg>',
  del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

const $ = id => document.getElementById(id);
const numero = s => { const n = parseFloat(String(s).trim().replace(",", ".").replace("−", "-")); return Number.isFinite(n) ? n : NaN; };
const virgola = n => String(n).replace(".", ",");
const clona = o => JSON.parse(JSON.stringify(o));
const iniziali = nome => {
  const parti = String(nome).replace(/[·\-–(].*$/, "").replace(/[^A-Za-zÀ-ÿ0-9 .]/g, " ").trim().split(/[\s.]+/).filter(Boolean);
  if (!parti.length) return "?";
  return (parti.length === 1 ? parti[0].slice(0, 2) : parti[0][0] + parti[1][0]).toUpperCase();
};
const tessera = cat => { const [e, h] = CAT[cat] || ["🍴", 230]; return `<span class="tile" style="--h:${h}" aria-hidden="true">${e}</span>`; };
const nomeBreve = nome => nome.split(" (")[0];

// ================= Stato =================

let archivio = creaArchivioVuoto();
let alimentiCustom = [];
let alimentiBase = [];
let catalogo = creaCatalogo([], []);
let erroreTabella = false;
let pila = [];
let vista = "giorno";

const dieta = () => archivio.diete[archivio.dietaAttiva];
const giornata = () => dieta().giornate[dieta().attiva];
const conNomeGiornata = testo => dieta().giornate.length > 1 ? `${testo} · ${giornata().nome}` : testo;

function ricostruisci() {
  catalogo = creaCatalogo(alimentiBase, alimentiCustom);
  recuperaAssenti(archivio, catalogo);
}
function salva() { return store.salvaArchivio(archivio); }
function categoriaVoce(voce) { return catalogo.categoriaDi.get(catalogo.risolviChiave(voce.nome)) || ""; }

// ================= Annulla =================

function registra(descrizione) {
  pila.push({ giornate: clona(dieta().giornate), attiva: dieta().attiva, descrizione });
  if (pila.length > MAX_ANNULLA) pila.shift();
  aggiornaAnnulla();
}
function registraScatto(scatto, descrizione) {
  pila.push({ ...scatto, descrizione });
  if (pila.length > MAX_ANNULLA) pila.shift();
  aggiornaAnnulla();
}
// Scatto esteso: le giornate di TUTTE le diete più l'alimento corretto.
function registraArchivio(descrizione, alimentoPrima) {
  pila.push({
    giornatePerDieta: archivio.diete.map(d => ({ giornate: clona(d.giornate), attiva: d.attiva })),
    alimentoPrima: clona(alimentoPrima), descrizione
  });
  if (pila.length > MAX_ANNULLA) pila.shift();
  aggiornaAnnulla();
}
function azzeraAnnulla() { pila = []; aggiornaAnnulla(); }
function annulla() {
  const ultima = pila.pop();
  if (!ultima) return;
  if (ultima.giornatePerDieta) {
    ultima.giornatePerDieta.forEach((copia, i) => {
      const d = archivio.diete[i];
      if (!d) return;
      d.giornate = copia.giornate;
      d.attiva = Math.min(copia.attiva, d.giornate.length - 1);
    });
    const prima = ultima.alimentoPrima;
    const posto = alimentiCustom.findIndex(a => a.id === prima.id);
    if (posto >= 0) alimentiCustom[posto] = prima; else alimentiCustom.push(prima);
    store.salvaAlimenti(alimentiCustom);
    ricostruisci();
  } else {
    dieta().giornate = ultima.giornate;
    dieta().attiva = Math.min(ultima.attiva, dieta().giornate.length - 1);
  }
  salva();
  disegna();
  aggiornaAnnulla();
  toast(`Annullato: ${ultima.descrizione}`);
}
function aggiornaAnnulla() {
  const u = pila[pila.length - 1];
  const b = $("undoBtn");
  b.disabled = !u;
  const t = u ? `Annulla: ${u.descrizione} (Ctrl+Z)` : "Niente da annullare";
  b.title = t; b.setAttribute("aria-label", t);
}

// ================= Toast =================

let timerToast = 0;
function toast(messaggio, conAnnulla = false) {
  $("toastMsg").textContent = messaggio;
  $("toastAct").classList.toggle("hidden", !conAnnulla || !pila.length);
  $("toast").classList.remove("hidden");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => $("toast").classList.add("hidden"), conAnnulla ? 5000 : 2600);
}
$("toastAct").addEventListener("click", () => { $("toast").classList.add("hidden"); annulla(); });

// ================= Tema e colore =================

function applicaTema(t) {
  document.documentElement.classList.toggle("tema-notte", t === "notte");
  $("temaBtn").setAttribute("aria-pressed", String(t === "notte"));
  document.querySelector('meta[name="theme-color"]').setAttribute("content", t === "notte" ? "#111219" : "#f3f4f8");
}
$("temaBtn").addEventListener("click", () => {
  const t = document.documentElement.classList.contains("tema-notte") ? "chiaro" : "notte";
  applicaTema(t); store.salvaTema(t);
});
function applicaColore() {
  const [l, d] = TINTE[dieta().colore] || TINTE.verde;
  document.documentElement.style.setProperty("--acc-l", l);
  document.documentElement.style.setProperty("--acc-d", d);
}

// ================= Disegno =================

function anello(valore, obiettivo, lato, spessore) {
  const r = (lato - spessore) / 2, C = 2 * Math.PI * r;
  const pct = obiettivo > 0 ? Math.min(1, valore / obiettivo) : 0;
  const oltre = obiettivo > 0 && Math.round(valore) > Math.round(obiettivo);
  return `<svg viewBox="0 0 ${lato} ${lato}" aria-hidden="true"><circle cx="${lato / 2}" cy="${lato / 2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="${spessore}"/>
    <circle cx="${lato / 2}" cy="${lato / 2}" r="${r}" fill="none" stroke="${oltre ? "var(--over)" : "var(--acc)"}" stroke-width="${spessore}" stroke-linecap="round" stroke-dasharray="${C * pct} ${C}"/></svg>`;
}

function disegna() {
  applicaColore();
  disegnaIntestazione();
  disegnaGiorni();
  if (vista === "giorno") disegnaPasti();
  disegnaBilancio();
  if (vista === "settimana") disegnaSettimana();
  $("meals").classList.toggle("hidden", vista !== "giorno");
  $("week").classList.toggle("hidden", vista !== "settimana");
  aggiornaAnnulla();
}

function disegnaIntestazione() {
  const d = dieta();
  $("av").textContent = iniziali(d.nome);
  $("whoN").textContent = d.nome;
  const n = d.giornate.length;
  $("whoS").textContent = `${d.obiettivo ? `Obiettivo ${arrotonda(d.obiettivo)} kcal` : "Nessun obiettivo"} · ${n} ${n === 1 ? "giornata" : "giornate"}`;
  document.title = `${d.nome} · Calcolo rapido`;
}

function disegnaGiorni() {
  const d = dieta();
  $("days").innerHTML = d.giornate.map((g, i) => {
    const k = arrotonda(totaliDi(g.pasti).kcal);
    const aperta = vista === "giorno" && i === d.attiva;
    return `<button type="button" class="day" role="tab" draggable="true" data-day="${i}" aria-selected="${aperta}"
      title="${aperta ? `${esc(g.nome)}: tocca per rinominare, spostare o chiudere` : `Apri ${esc(g.nome)} (${k} kcal)`}">
      <span class="rg-day">${anello(k, d.obiettivo, 28, 4)}</span><span class="t">${esc(g.nome)}</span><small>${k}</small></button>`;
  }).join("") +
    `<button type="button" class="addday" id="addDay" ${d.giornate.length >= MAX_GIORNATE ? `disabled title="Massimo ${MAX_GIORNATE} giornate: chiudine una per aggiungerne un'altra"` : ""}>+ Giornata</button>` +
    `<div class="seg"><button type="button" data-vista="giorno" aria-pressed="${vista === "giorno"}">Giorno</button><button type="button" data-vista="settimana" aria-pressed="${vista === "settimana"}">Settimana</button></div>`;
  const aperta = $("days").querySelector('[aria-selected="true"]');
  if (aperta && $("days").scrollWidth > $("days").clientWidth) aperta.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function dettaglioVoce(voce, x) {
  const assenti = voce.per100.assenti || [];
  const q = (k, v) => assenti.includes(k) ? '<abbr class="nd" title="Dato non disponibile nella tabella alimenti">n.d.</abbr>' : dec(v);
  const nota = voce.nota ? `${esc(voce.nota)} · ` : "";
  const peso = voce.unita && voce.unita !== "g" ? ` · ${x.grammi} g` : "";
  return `<span class="kcm">${dec(x.kcal)} kcal · </span>${nota}P ${q("proteine", x.proteine)} · G ${q("grassi", x.grassi)} · C ${q("carboidrati", x.carboidrati)}${peso}`;
}

function testataPasto(i) {
  const d = dieta(), p = PASTI[i], voci = giornata().pasti[p], t = totaliVoci(voci);
  const sc = scostamentoPasto(d, p, t.kcal);
  const quote = quotePasti(giornata().pasti);
  const testoStato = !sc ? "" : sc.stato === "in-linea" ? "in linea" : sc.stato === "oltre" ? `${arrotonda(sc.scarto)} kcal in più` : `mancano ${arrotonda(-sc.scarto)} kcal`;
  return {
    k: `${arrotonda(t.kcal)}<small>${sc ? ` / ${arrotonda(sc.meta)}` : ""} kcal</small>`,
    quota: voci.length && totaliDi(giornata().pasti).kcal > 0 ? `${quote.get(p)}% del giorno` : "",
    stato: voci.length && sc ? `<span class="mstate ${sc.stato}" data-ms="${i}" title="${esc(sc.testo)}">${testoStato}</span>` : "",
    prog: sc ? `<div class="mprog ${sc.stato === "oltre" ? "oltre" : ""}" data-mp="${i}"><span style="width:${Math.min(100, t.kcal / sc.meta * 100)}%"></span></div>` : "",
    mac: `<span><i class="dotm" style="background:var(--p)"></i>Proteine <b>${dec(t.proteine)} g</b></span><span><i class="dotm" style="background:var(--g)"></i>Grassi <b>${dec(t.grassi)} g</b></span><span><i class="dotm" style="background:var(--c)"></i>Carboidrati <b>${dec(t.carboidrati)} g</b></span>`,
    meta: sc ? sc.meta : null
  };
}

function disegnaPasti() {
  const g = giornata();
  const rec = recenti();
  $("meals").innerHTML = PASTI.map((p, i) => {
    const voci = g.pasti[p];
    const h = testataPasto(i);
    return `<section class="meal" data-meal="${i}" aria-label="${p}">
      <div class="mhead"><h3>${p}</h3><span class="k" data-mk="${i}">${h.k}</span><span class="quota" data-mq="${i}">${h.quota}</span>
        <span class="sp"></span>${h.stato}
        <button type="button" class="ib mmenu" data-mmenu="${i}" aria-label="Azioni su ${p}" aria-haspopup="menu">${ICONA.more}</button></div>
      ${h.prog}
      ${voci.length ? `<div class="items">${voci.map((v, j) => rigaVoce(v, i, j)).join("")}</div>
        <div class="mmac" data-mm="${i}">${h.mac}</div>`
      : `<p class="empty-note">Ancora niente${h.meta ? `: per questo pasto sono previste circa ${arrotonda(h.meta)} kcal` : ""}.</p>`}
      <div class="mfoot" data-adder="${i}">
        <label class="ad-search">${ICONA.plus}<input data-q placeholder="Aggiungi ${ART[p]}…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-label="Cerca un alimento da aggiungere ${ART[p]}"></label>
        ${!voci.length && rec.length ? `<div class="recent">Usati di recente: ${rec.slice(0, 4).map((a, k) => `<button type="button" data-rec="${k}">${esc(nomeBreve(formattaNome(a)))}</button>`).join("")}</div>` : ""}
      </div>
    </section>`;
  }).join("");
  document.querySelectorAll("#meals [data-adder]").forEach(el => new Aggiunta(el, { pasto: +el.dataset.adder, recenti: rec }));
}

function rigaVoce(v, i, j) {
  const x = calcolaVoce(v.per100, v.grammi);
  const q = quantitaVoce(v);
  const mio = catalogo.daPersonalizzato(v);
  return `<div class="it" draggable="true" data-m="${i}" data-j="${j}">
    ${tessera(categoriaVoce(v))}
    <div class="nm"><b>${esc(v.nome)}${mio ? '<span class="mine">mio</span>' : ""}</b><span class="dt" data-rl>${dettaglioVoce(v, x)}</span></div>
    <div class="step"><button type="button" data-dec aria-label="Diminuisci ${esc(v.nome)}">−</button><input data-qi value="${virgola(q.valore)}" inputmode="decimal" aria-label="Quantità di ${esc(v.nome)} in ${MISURE[q.unita].molti}"><span class="u" data-u>${etichettaMisura(q.unita, q.valore)}</span><button type="button" data-inc aria-label="Aumenta ${esc(v.nome)}">+</button></div>
    <div class="kc" data-rk>${dec(x.kcal)}<small>kcal</small></div>
    <div class="acts"><button type="button" data-sub title="Sostituisci con un alimento equivalente" aria-label="Sostituisci ${esc(v.nome)}">${ICONA.swap}</button><button type="button" class="del" data-del title="Togli dalla giornata" aria-label="Togli ${esc(v.nome)} dalla giornata">${ICONA.del}</button></div>
  </div>`;
}

// Ridisegna solo i numeri mentre si corregge una quantità: il campo non deve
// perdere il fuoco.
function aggiornaNumeri(riga) {
  const m = +riga.dataset.m, j = +riga.dataset.j;
  const v = giornata().pasti[PASTI[m]][j];
  if (!v) return;
  const x = calcolaVoce(v.per100, v.grammi);
  const q = quantitaVoce(v);
  riga.querySelector("[data-rl]").innerHTML = dettaglioVoce(v, x);
  riga.querySelector("[data-rk]").innerHTML = `${dec(x.kcal)}<small>kcal</small>`;
  riga.querySelector("[data-u]").textContent = etichettaMisura(q.unita, q.valore);
  PASTI.forEach((p, i) => {
    const sez = document.querySelector(`.meal[data-meal="${i}"]`);
    if (!sez || !giornata().pasti[p].length) return;
    const h = testataPasto(i);
    sez.querySelector("[data-mk]").innerHTML = h.k;
    sez.querySelector("[data-mq]").textContent = h.quota;
    const mm = sez.querySelector("[data-mm]"); if (mm) mm.innerHTML = h.mac;
    const st = sez.querySelector("[data-ms]");
    if (st) { const t = document.createElement("div"); t.innerHTML = h.stato; st.replaceWith(t.firstElementChild); }
    const pr = sez.querySelector("[data-mp]");
    if (pr && h.prog) { const t = document.createElement("div"); t.innerHTML = h.prog; pr.replaceWith(t.firstElementChild); }
  });
  disegnaBilancio();
  disegnaGiorni();
}

function disegnaBilancio() {
  const d = dieta(), g = giornata(), t = totaliDi(g.pasti), k = arrotonda(t.kcal);
  const voci = vociDi(g.pasti);
  const macro = ripartizioneMacro(t);
  const obiettivo = d.obiettivo;
  const residuo = obiettivo > 0 ? arrotonda(obiettivo - t.kcal) : null;
  const sforato = residuo !== null && residuo < 0;

  const rigaMacro = (nome, valore, meta, colore, frase) => {
    if (!(meta > 0)) return `<div class="r"><span class="l"><i style="background:${colore}"></i>${nome}</span><span class="v">${dec(valore)} <small>g</small></span></div>`;
    const pct = Math.min(100, Math.round(valore / meta * 100));
    const f = frase(round1(meta - valore));
    return `<div class="r"><span class="l"><i style="background:${colore}"></i>${nome}</span><span class="v">${dec(valore)} <small>/ ${dec(meta)} g</small></span>
      <div class="trk"><span style="width:${pct}%;background:${colore}"></span></div><span class="h ${f.ok ? "ok" : ""}">${f.t}</span></div>`;
  };
  const nonSpiegate = catalogo.kcalNonSpiegate(voci);
  const avvisi = [];
  if (nonSpiegate.alcol.kcal >= 1) {
    avvisi.push(`<div class="tip">${ICONA.info}<span><b>${arrotonda(nonSpiegate.alcol.kcal)} kcal su ${k}</b> vengono dall'alcol (${esc(elencoNomi(nonSpiegate.alcol.nomi))}), che non è un macronutriente: le percentuali riguardano solo proteine, grassi e carboidrati.</span></div>`);
  }
  nonSpiegate.incoerenti.filter(x => x.kcal >= 1).forEach(x => {
    const spiegate = x.per100.kcal - kcalFuoriDaiMacro(x.per100);
    const correggi = x.alimento
      ? `<button type="button" class="lnk" data-correggi="${esc(x.alimento.id)}">Correggi ${esc(formattaNome(x.alimento.nome))}</button>`
      : " L'alimento non è più fra i tuoi: la voce va corretta a mano.";
    avvisi.push(`<div class="tip rosso">${ICONA.info}<span><b>${arrotonda(x.kcal)} kcal su ${k}</b> non sono spiegate dai macronutrienti di «${esc(x.nome)}»: ne dichiara ${fmtNumero(round1(x.per100.kcal))} per 100 g, i suoi macro ne spiegano ${fmtNumero(round1(spiegate))}. ${correggi}</span></div>`);
  });
  const difetto = testoAssenti(voci);
  if (difetto) avvisi.push(`<div class="tip">${ICONA.info}<span>${esc(difetto)}</span></div>`);

  const quote = quotePasti(g.pasti);
  const righePasti = PASTI.map(p => {
    const kk = totaliVoci(g.pasti[p]).kcal, meta = obiettivoPasto(d, p);
    if (!kk && !meta) return "";
    const sc = scostamentoPasto(d, p, kk);
    return `<div class="r"><span>${p} ${t.kcal > 0 ? `<small>${quote.get(p)}%</small>` : ""}</span><span>${arrotonda(kk)}${meta ? ` <small>/ ${arrotonda(meta)}</small>` : ""}</span>
      ${meta ? `<div class="tr"><span class="${sc && sc.stato === "oltre" ? "oltre" : ""}" style="width:${Math.min(100, kk / meta * 100)}%"></span></div>` : ""}</div>`;
  }).join("");
  const r = d.ripartizione;
  const notaRip = !r ? `<p class="h" style="margin:10px 0 0;font-size:13px;color:var(--muted)">Ripartizione per pasto non impostata. <button type="button" class="lnk" data-prof="ripartizione">Impostala</button></p>`
    : !ripartizioneValida(r) ? `<p style="margin:10px 0 0;font-size:13px;color:var(--over);font-weight:700">La ripartizione somma ${fmtNumero(round1(sommaRipartizione(r)))}%: deve fare 100%.</p>`
    : !(d.obiettivo > 0) ? `<p style="margin:10px 0 0;font-size:13px;color:var(--muted)">Ripartizione attiva, ma manca l'obiettivo calorico.</p>` : "";

  const pr = d.profilo;
  const giornateEDieta = archivio.diete.length > 1 || d.giornate.length > 1;
  $("sum").innerHTML = `
    <div class="card"><h4>${giornateEDieta ? esc(g.nome) : "Totale della giornata"}</h4>
      <div class="ringbox"><div class="ring">${anello(t.kcal, obiettivo, 132, 12)}<div class="c"><b>${k}</b><span>${obiettivo > 0 ? `di ${arrotonda(obiettivo)} kcal` : "kcal"}</span></div></div>
        <div class="verdict ${sforato ? "oltre" : ""}">${obiettivo > 0
          ? (sforato ? `<b>${-residuo} kcal<br>in più</b><span>oltre l'obiettivo (${arrotonda(obiettivo)})</span>` : `<b>Restano<br>${residuo} kcal</b><span>su ${arrotonda(obiettivo)}</span>`)
          : `<b>${k} kcal</b><span>Imposta un obiettivo per vedere quanto manca. <button type="button" class="lnk" data-prof="obiettivi">Obiettivi</button></span>`}</div></div>
    </div>
    <div class="card"><h4>Macronutrienti</h4><div class="mac">
      ${rigaMacro("Proteine", t.proteine, d.obiettivoProteine, "var(--p)", m => m > 0 ? { t: `mancano ${dec(m)} g` } : { t: `obiettivo raggiunto (+${dec(-m)} g)`, ok: true })}
      ${rigaMacro("Grassi", t.grassi, d.obiettivoGrassi, "var(--g)", m => m >= 0 ? { t: `restano ${dec(m)} g` } : { t: `${dec(-m)} g oltre` })}
      ${rigaMacro("Carboidrati", t.carboidrati, d.obiettivoCarboidrati, "var(--c)", m => m >= 0 ? { t: `restano ${dec(m)} g` } : { t: `${dec(-m)} g oltre` })}
    </div>
    <h4 style="margin-top:20px">Da dove vengono le calorie</h4>
    <div class="comp" role="img" aria-label="Proteine ${macro.prot}%, grassi ${macro.fat}%, carboidrati ${macro.carb}%">${t.kcal > 0
      ? `<span style="flex:${macro.prot || 0.001};background:var(--p)"></span><span style="flex:${macro.fat || 0.001};background:var(--g)"></span><span style="flex:${macro.carb || 0.001};background:var(--c)"></span>`
      : `<span style="flex:1;background:var(--soft)"></span>`}</div>
    <div class="lg"><span>Proteine <b>${macro.prot}%</b></span><span>Grassi <b>${macro.fat}%</b></span><span>Carboidrati <b>${macro.carb}%</b></span></div>
    </div>
    ${avvisi.length ? `<div class="card" style="display:grid;gap:10px">${avvisi.join("")}</div>` : ""}
    <div class="card"><h4>Pasti della giornata</h4><div class="split">${righePasti || `<span style="color:var(--muted);font-size:14px">Ancora nessun alimento.</span>`}</div>${notaRip}</div>
    <div class="card pt"><span class="av">${esc(iniziali(d.nome))}</span><span class="d">${pr.sesso && pr.eta ? `${pr.sesso === "F" ? "Donna" : "Uomo"}, ${esc(pr.eta)} anni<br>${esc(virgola(pr.peso || "—"))} kg · ${esc(pr.altezza || "—")} cm · ${esc(attivitaValida(pr.attivita).toLowerCase())}` : "Profilo da compilare"}</span><button type="button" class="btn" data-prof="obiettivi">Profilo</button></div>`;

  $("mini").innerHTML = `<span class="rg">${anello(t.kcal, obiettivo, 34, 5)}</span><span><b>${k}</b> kcal ${residuo !== null ? `<span class="${sforato ? "oltre" : ""}">· ${sforato ? `+${-residuo}` : `restano ${residuo}`}</span>` : ""}</span>
    <span class="mm"><span style="color:var(--p)">P ${arrotonda(t.proteine)}</span><span style="color:var(--g)">G ${arrotonda(t.grassi)}</span><span style="color:var(--c)">C ${arrotonda(t.carboidrati)}</span></span>`;
}

function disegnaSettimana() {
  const d = dieta();
  const carte = d.giornate.map((g, i) => {
    const t = totaliDi(g.pasti);
    const m = ripartizioneMacro(t);
    return `<button type="button" class="wd ${i === d.attiva ? "cur" : ""}" data-wday="${i}">
      <div class="hd"><span class="rg">${anello(t.kcal, d.obiettivo, 52, 6)}</span><div><h3>${esc(g.nome)}</h3><span class="k">${arrotonda(t.kcal)}${d.obiettivo ? ` / ${arrotonda(d.obiettivo)}` : ""} kcal</span></div></div>
      <div class="comp" style="height:8px">${t.kcal > 0 ? `<span style="flex:${m.prot || .001};background:var(--p)"></span><span style="flex:${m.fat || .001};background:var(--g)"></span><span style="flex:${m.carb || .001};background:var(--c)"></span>` : `<span style="flex:1;background:var(--soft)"></span>`}</div>
      <div class="ls">${PASTI.map(p => { const kk = totaliVoci(g.pasti[p]).kcal; return kk ? `<span>${p}</span><span>${arrotonda(kk)}</span>` : ""; }).join("") || "<span>Giornata vuota</span>"}</div></button>`;
  });
  const r = mediaGiornate(d.giornate);
  if (r && r.numero > 1) {
    carte.push(`<div class="wd avg"><div class="hd"><span class="rg">${anello(r.media.kcal, d.obiettivo, 52, 6)}</span><div><h3>Media</h3><span class="k">${arrotonda(r.media.kcal)} kcal su ${r.numero} giornate piene</span></div></div>
      <div class="ls"><span>Proteine</span><span>${dec(r.media.proteine)} g</span><span>Grassi</span><span>${dec(r.media.grassi)} g</span><span>Carboidrati</span><span>${dec(r.media.carboidrati)} g</span></div></div>`);
  }
  $("week").innerHTML = carte.join("");
}

function recenti() {
  const viste = new Set(), out = [];
  dieta().giornate.forEach(g => vociDi(g.pasti).slice().reverse().forEach(v => {
    const chiave = catalogo.risolviChiave(v.nome);
    if (!chiave || viste.has(chiave)) return;
    viste.add(chiave); out.push(chiave);
  }));
  return out.slice(0, 6);
}

// ================= Aggiunta di un alimento =================
// Lo stesso componente vive nel piede di ogni pasto e nella ricerca globale
// (dove si sceglie anche il pasto).

class Aggiunta {
  constructor(radice, opzioni) {
    this.radice = radice;
    this.pasto = opzioni.pasto;
    this.globale = !!opzioni.globale;
    this.recenti = opzioni.recenti || [];
    this.input = radice.querySelector("[data-q]");
    this.risultati = [];
    this.evidenziato = 0;
    this.input.addEventListener("input", () => this.cerca());
    this.input.addEventListener("keydown", e => this.tasti(e));
    this.input.addEventListener("blur", () => setTimeout(() => { if (!this.radice.contains(document.activeElement)) this.chiudiLista(); }, 150));
    radice.addEventListener("click", e => {
      const r = e.target.closest("[data-rec]");
      if (r) this.scegli(this.recenti[+r.dataset.rec]);
    });
  }
  cerca() {
    this.risultati = catalogo.cerca(this.input.value);
    this.evidenziato = 0;
    this.lista();
  }
  lista() {
    let ul = this.radice.querySelector(".list");
    const testo = this.input.value.trim();
    if (!testo) { if (ul) ul.remove(); this.input.setAttribute("aria-expanded", "false"); return; }
    if (!ul) {
      ul = document.createElement("ul");
      ul.className = "list";
      ul.setAttribute("role", "listbox");
      ul.id = `lista-${Math.random().toString(36).slice(2, 8)}`;
      this.input.setAttribute("aria-controls", ul.id);
      this.radice.querySelector(".ad-search").after(ul);
      ul.addEventListener("mousedown", e => {
        const matita = e.target.closest("[data-correggi]");
        if (matita) { e.preventDefault(); apriModuloAlimento({ id: matita.dataset.correggi }); return; }
        const crea = e.target.closest("[data-crea]");
        if (crea) { e.preventDefault(); apriModuloAlimento({ nome: this.input.value.trim(), dopo: chiave => this.scegli(chiave) }); return; }
        const li = e.target.closest("li[data-i]");
        if (li) { e.preventDefault(); this.scegli(this.risultati[+li.dataset.i]); }
      });
    }
    const righe = this.risultati.map((chiave, i) => {
      const a = catalogo.alimento(chiave);
      const nd = k => (a.per100.assenti || []).includes(k) ? "n.d." : dec(a.per100[k]);
      const matita = a.idAlimento ? `<button type="button" class="matita" data-correggi="${esc(a.idAlimento)}" title="Correggi ${esc(a.nome)}" aria-label="Correggi ${esc(a.nome)}">Correggi</button>` : "";
      return `<li role="option" id="${ul.id}-${i}" data-i="${i}" aria-selected="${i === this.evidenziato}">${tessera(a.categoria)}
        <span style="min-width:0"><b>${esc(a.nome)}${a.idAlimento ? '<span class="mine">mio</span>' : ""}${matita}</b><span class="dt">P ${nd("proteine")} · G ${nd("grassi")} · C ${nd("carboidrati")} per 100 g</span></span>
        <span class="kv">${dec(a.per100.kcal)}<small>kcal/100 g</small></span></li>`;
    });
    if (erroreTabella) righe.unshift(`<li class="none">La tabella degli alimenti non si è caricata: controlla la connessione e ricarica la pagina.</li>`);
    else if (!this.risultati.length) righe.push(`<li class="none">Alimento non trovato: prova con meno lettere, oppure crealo qui sotto.</li>`);
    righe.push(`<li class="azione" data-crea>${tessera("")}<span>Crea «${esc(testo.slice(0, MAX_NOME_ALIMENTO))}» come alimento tuo…</span></li>`);
    ul.innerHTML = righe.join("");
    this.input.setAttribute("aria-expanded", "true");
    this.input.setAttribute("aria-activedescendant", this.risultati.length ? `${ul.id}-${this.evidenziato}` : "");
  }
  chiudiLista() {
    const ul = this.radice.querySelector(".list");
    if (ul) ul.remove();
    if (this.input) this.input.setAttribute("aria-expanded", "false");
  }
  tasti(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!this.risultati.length) { this.cerca(); return; }
      const n = this.risultati.length;
      this.evidenziato = (this.evidenziato + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
      this.lista();
      const li = this.radice.querySelector(`li[data-i="${this.evidenziato}"]`);
      if (li) li.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      const scelta = this.risultati[this.evidenziato] || catalogo.risolviChiave(this.input.value);
      if (scelta) this.scegli(scelta);
      else if (this.input.value.trim()) toast("Alimento non trovato: scegline uno dall'elenco che compare mentre scrivi");
    } else if (e.key === "Escape") {
      if (this.input.value) { e.stopPropagation(); this.input.value = ""; this.chiudiLista(); }
    }
  }
  scegli(chiave) {
    const a = catalogo.alimento(chiave);
    if (!a) return;
    this.a = a;
    this.modo = "grammi";
    this.rif = null;
    const misure = misureDisponibili(a.densita, a.gCucchiaio);
    // Porzione di partenza: un cucchiaio per oli, miele e simili, un bicchiere
    // di ml per le bevande, grammi per il resto. Il numero è già selezionato:
    // scrivendo lo si sostituisce.
    if (misure.includes("cucchiaio") && a.per100.kcal >= 250) { this.unita = "cucchiaio"; this.valore = 1; }
    else if (misure.includes("ml")) { this.unita = "ml"; this.valore = 200; }
    else { this.unita = "g"; this.valore = a.categoria.startsWith("Cereali") ? 80 : 100; }
    this.passo2();
  }
  passo2() {
    const a = this.a;
    const nd = k => (a.per100.assenti || []).includes(k) ? "n.d." : dec(a.per100[k]);
    const peso = u => { const g = grammiDaMisura(1, u, a.densita, a.gCucchiaio); return g ? `1 ${MISURE[u].uno} = ${dec(g)} g` : ""; };
    const conversioni = [a.densita ? `100 ml = ${dec(grammiDaMisura(100, "ml", a.densita, a.gCucchiaio))} g` : "", peso("cucchiaio"), peso("cucchiaino"), peso("bicchiere")].filter(Boolean).join(" · ");
    this.radice.innerHTML = `<div class="ad-step">
      <div class="ad-food">${tessera(a.categoria)}<div class="nm"><b>${esc(a.nome)}${a.idAlimento ? '<span class="mine">mio</span>' : ""}</b><span class="dt">per 100 g: ${dec(a.per100.kcal)} kcal · P ${nd("proteine")} · G ${nd("grassi")} · C ${nd("carboidrati")}${conversioni ? ` — ${conversioni}` : ""}</span></div>
        ${a.idAlimento ? `<button type="button" class="lnk" data-correggi-a>Correggi</button><button type="button" class="lnk dng" data-elimina-a>Elimina</button>` : ""}
        <button type="button" class="lnk" data-cambia>Cambia</button></div>
      <div class="ad-row">
        <div class="step"><button type="button" data-sdec aria-label="Diminuisci">−</button><input data-sq inputmode="decimal" aria-label="Quantità"><span class="u" data-su></span><button type="button" data-sinc aria-label="Aumenta">+</button></div>
        <div class="seg" data-modi role="group" aria-label="Parti da"><button type="button" data-modo="grammi">Peso</button><button type="button" data-modo="kcal">Calorie</button><button type="button" data-modo="proteine">Proteine</button></div>
      </div>
      <p class="guida" data-guida></p>
      <div class="chips" data-chips></div>
      ${this.globale ? `<div><div class="etichetta">In quale pasto <kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>6</kbd></div><div class="mealpick">${PASTI.map((p, i) => `<button type="button" class="chip" data-mp="${i}" aria-pressed="${i === this.pasto}">${p}</button>`).join("")}</div></div>` : ""}
      <input class="nota" data-nota maxlength="${MAX_NOTA}" placeholder="Nota facoltativa: a crudo, al vapore…" aria-label="Nota">
      <div class="ad-end"><div class="pv" data-pv aria-live="polite"></div><button type="button" class="btn" data-annulla>Annulla</button><button type="button" class="btn pri" data-aggiungi>Aggiungi <kbd>↵</kbd></button></div>
    </div>`;
    const R = this.radice, q = R.querySelector("[data-sq]");
    this.input = null;
    R.querySelector("[data-cambia]").onclick = () => this.ricomincia(true);
    R.querySelector("[data-annulla]").onclick = () => this.ricomincia(false);
    R.querySelector("[data-aggiungi]").onclick = () => this.aggiungi();
    R.querySelector("[data-sdec]").onclick = () => this.passo(-1);
    R.querySelector("[data-sinc]").onclick = () => this.passo(1);
    const cor = R.querySelector("[data-correggi-a]");
    if (cor) cor.onclick = () => apriModuloAlimento({ id: a.idAlimento, dopo: chiave => { if (chiave) this.scegli(chiave); } });
    const eli = R.querySelector("[data-elimina-a]");
    if (eli) eli.onclick = () => eliminaAlimento(a, chiave => { if (chiave) this.scegli(chiave); else this.ricomincia(true); });
    R.querySelector("[data-modi]").onclick = e => {
      const b = e.target.closest("[data-modo]"); if (!b || b.dataset.modo === this.modo) return;
      this.modo = b.dataset.modo; this.rif = null;
      this.valore = this.modo === "kcal" ? 100 : this.modo === "proteine" ? 20 : (this.unita === "g" ? 100 : 1);
      this.campi(); q.focus(); q.select();
    };
    R.addEventListener("click", e => {
      const c = e.target.closest("[data-chip]");
      if (c) { this.valore = Number(c.dataset.chip); this.rif = null; this.campi(); q.focus(); }
      const m = e.target.closest("[data-mp]");
      if (m) { this.pasto = +m.dataset.mp; this.campi(); }
    });
    q.addEventListener("input", () => { this.valore = numero(q.value); this.anteprima(); });
    const invio = e => {
      if (e.key === "Enter") { e.preventDefault(); this.aggiungi(); }
      else if (e.key === "Escape") { e.stopPropagation(); this.ricomincia(false); }
      else if (e.target === q && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); this.passo(e.key === "ArrowUp" ? 1 : -1); }
    };
    q.addEventListener("keydown", invio);
    R.querySelector("[data-nota]").addEventListener("keydown", invio);
    this.campi();
    q.focus(); q.select();
  }
  misure() { return this.modo === "grammi" ? misureDisponibili(this.a.densita, this.a.gCucchiaio) : ["g"]; }
  campi() {
    const R = this.radice, a = this.a;
    R.querySelectorAll("[data-modo]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.modo === this.modo)));
    R.querySelectorAll("[data-mp]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.mp === this.pasto)));
    const q = R.querySelector("[data-sq]");
    q.value = Number.isFinite(this.valore) && this.valore > 0 ? virgola(this.valore) : "";
    const su = R.querySelector("[data-su]");
    const misure = misureDisponibili(a.densita, a.gCucchiaio);
    if (this.modo === "grammi" && misure.length > 1) {
      su.innerHTML = `<select data-unita aria-label="Unità di misura">${misure.map(u => `<option value="${u}" ${u === this.unita ? "selected" : ""}>${MISURE[u].molti}</option>`).join("")}</select>`;
      su.querySelector("select").onchange = e => this.cambiaUnita(e.target.value);
    } else {
      su.textContent = this.modo === "grammi" ? "g" : this.modo === "kcal" ? "kcal" : "g di proteine";
    }
    const u = this.modo === "grammi" ? this.unita : this.modo;
    const pronte = { g: [30, 50, 80, 100, 150, 200], ml: [100, 125, 200, 250], cucchiaio: [0.5, 1, 2, 3], cucchiaino: [1, 2, 3], bicchiere: [0.5, 1, 2], kcal: [50, 100, 150, 200, 300], proteine: [10, 15, 20, 30] }[u] || [];
    R.querySelector("[data-chips]").innerHTML = pronte.map(v => `<button type="button" class="chip" data-chip="${v}" aria-pressed="${v === this.valore}">${fmtNumero(v)} ${u === "kcal" ? "kcal" : u === "proteine" ? "g di proteine" : etichettaMisura(u, v)}</button>`).join("");
    R.querySelector("[data-guida]").textContent = this.modo === "grammi"
      ? "Scrivi la quantità: calcoliamo calorie e macronutrienti."
      : this.modo === "kcal" ? "Scrivi le calorie che vuoi ottenere: calcoliamo i grammi da mettere nella dieta."
        : "Scrivi i grammi di proteine da raggiungere: calcoliamo i grammi di alimento.";
    this.anteprima();
  }
  // Il numero già scritto si converte; finché nel campo resta il numero della
  // conversione, la successiva riparte dal peso di partenza.
  cambiaUnita(nuova) {
    const a = this.a;
    if (this.valore > 0) {
      const grammi = this.rif && this.rif.scritto === this.valore
        ? this.rif.grammi
        : grammiDaMisura(this.unita === "g" ? this.valore : arrotondaQuantita(this.valore), this.unita, a.densita, a.gCucchiaio);
      const convertito = grammi !== null ? misuraDaGrammi(grammi, nuova, a.densita, a.gCucchiaio) : null;
      if (convertito !== null) {
        const scritto = nuova === "g" ? round1(convertito) : arrotondaQuantita(convertito);
        this.valore = scritto;
        this.rif = { scritto, grammi };
      }
    }
    this.unita = nuova;
    this.campi();
    this.radice.querySelector("[data-sq]").focus();
  }
  passo(direzione) {
    const u = this.modo === "grammi" ? this.unita : this.modo;
    const s = u === "g" || u === "ml" ? 10 : u === "kcal" ? 25 : u === "proteine" ? 5 : 0.5;
    const base = Number.isFinite(this.valore) ? this.valore : 0;
    this.valore = Math.max(s, arrotondaQuantita(Math.round(base / s) * s + direzione * s));
    this.rif = null;
    this.campi();
  }
  calcolo() {
    const a = this.a;
    let valore = this.valore;
    if (this.modo === "grammi" && this.unita !== "g") valore = arrotondaQuantita(valore);
    if (!(valore > 0)) return null;
    let grammi;
    if (this.modo === "grammi") {
      grammi = this.unita === "g" ? valore : grammiDaMisura(valore, this.unita, a.densita, a.gCucchiaio);
      if (grammi === null) grammi = valore;
    } else {
      const per1g = (this.modo === "kcal" ? a.per100.kcal : a.per100.proteine) / 100;
      if (!(per1g > 0)) {
        const assenti = a.per100.assenti || [];
        return { errore: assenti.includes(this.modo === "kcal" ? "kcal" : "proteine")
          ? "Per questo alimento la tabella non riporta le proteine: non si può partire dalle proteine."
          : this.modo === "kcal" ? "Questo alimento non apporta calorie: non si può partire da un valore calorico."
            : "Questo alimento non contiene proteine: non si può partire dalle proteine." };
      }
      grammi = valore / per1g;
    }
    const v = calcolaVoce(a.per100, grammi);
    if (v.grammi < 1) return { errore: this.modo === "grammi" ? "Quantità troppo piccola: serve almeno 1 g." : "Quantità troppo piccola: corrisponde a meno di 1 g di alimento." };
    if (v.grammi > MAX_GRAMMI_VOCE) return { errore: this.modo === "grammi" ? `Quantità troppo grande: il massimo per una voce è ${MAX_GRAMMI_VOCE} g.` : `Quantità troppo grande: corrisponde a ${fmtNumero(v.grammi)} g di alimento, oltre il massimo di ${MAX_GRAMMI_VOCE} g.` };
    return { v, valore };
  }
  anteprima() {
    const r = this.calcolo(), R = this.radice;
    const pv = R.querySelector("[data-pv]"), bottone = R.querySelector("[data-aggiungi]");
    bottone.disabled = !r || !!r.errore;
    R.querySelectorAll("[data-chip]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.chip) === this.valore)));
    if (!r) { pv.innerHTML = `<span class="m">Scrivi una quantità</span>`; return; }
    if (r.errore) { pv.innerHTML = `<span class="err">${r.errore}</span>`; return; }
    const a = this.a, nd = (k, x) => (a.per100.assenti || []).includes(k) ? "n.d." : dec(x);
    const mostraGrammi = this.unita !== "g" || this.modo !== "grammi";
    pv.innerHTML = `<span class="big">${dec(r.v.kcal)} kcal</span>${mostraGrammi ? `<span class="m">≈ ${r.v.grammi} g</span>` : ""}
      <span class="m"><i class="dotm" style="background:var(--p)"></i>${nd("proteine", r.v.proteine)} P <i class="dotm" style="background:var(--g);margin-left:6px"></i>${nd("grassi", r.v.grassi)} G <i class="dotm" style="background:var(--c);margin-left:6px"></i>${nd("carboidrati", r.v.carboidrati)} C</span>`;
  }
  aggiungi() {
    const r = this.calcolo();
    if (!r || r.errore) return;
    const a = this.a, pasto = PASTI[this.pasto];
    const nota = this.radice.querySelector("[data-nota]").value.trim().slice(0, MAX_NOTA);
    registra(conNomeGiornata(`aggiunta di ${a.nome} a ${pasto}`));
    giornata().pasti[pasto].push({
      nome: a.nome,
      grammi: r.v.grammi,
      nota,
      per100: copiaPer100(a.per100),
      ...(a.densita ? { densita: a.densita } : {}),
      ...(a.gCucchiaio ? { gCucchiaio: a.gCucchiaio } : {}),
      ...(this.modo === "grammi" && this.unita !== "g" ? { unita: this.unita, quantita: r.valore } : {}),
      ...(a.idAlimento ? { idAlimento: a.idAlimento } : {}),
      ...(a.codice && !a.idAlimento ? { codice: a.codice } : {})
    });
    salva();
    const indice = this.pasto, globale = this.globale;
    if (globale) chiudiLayer();
    disegna();
    toast(`Aggiunto ${ART[pasto]}: ${nomeBreve(a.nome)}`, true);
    const sez = document.querySelector(`.meal[data-meal="${indice}"]`);
    if (globale) { if (sez) sez.scrollIntoView({ block: "center", behavior: "smooth" }); }
    else { const inp = document.querySelector(`[data-adder="${indice}"] [data-q]`); if (inp) inp.focus({ preventScroll: true }); }
  }
  ricomincia(cercaDiNuovo) {
    if (this.globale) { if (cercaDiNuovo) apriRicerca(this.pasto); else chiudiLayer(); return; }
    disegnaPasti();
    if (cercaDiNuovo) { const inp = document.querySelector(`[data-adder="${this.pasto}"] [data-q]`); if (inp) inp.focus(); }
  }
}

// ================= Ricerca globale =================

let ricercaAperta = null;
function pastoProbabile() {
  const g = giornata();
  const primoVuoto = PASTI.findIndex(p => !g.pasti[p].length);
  if (primoVuoto >= 0) return primoVuoto;
  return PASTI.length - 1;
}
function apriRicerca(pasto) {
  if (vista !== "giorno") { vista = "giorno"; disegna(); }
  const corpo = `<div data-spot><label class="ad-search">${ICONA.search}<input data-q placeholder="Cerca un alimento…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-label="Cerca un alimento"></label></div>
    <div class="hint"><span><kbd>↑</kbd> <kbd>↓</kbd> scegli</span><span><kbd>↵</kbd> conferma</span><span><kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>6</kbd> pasto</span><span><kbd>Esc</kbd> chiudi</span></div>`;
  const el = apriStrato(`<div class="spot" role="dialog" aria-modal="true" aria-label="Cerca e aggiungi un alimento">${corpo}</div>`);
  ricercaAperta = new Aggiunta(el.querySelector("[data-spot]"), { pasto: pasto ?? pastoProbabile(), globale: true });
  ricercaAperta.input.focus();
}
$("spotBtn").addEventListener("click", () => apriRicerca());
$("fab").addEventListener("click", () => apriRicerca());

// ================= Strati: menu e finestre =================

let fuocoPrima = null;
function apriStrato(html, opz = {}) {
  chiudiLayer(true);
  fuocoPrima = opz.fuoco || document.activeElement;
  $("layer").innerHTML = `<div class="scrim ${opz.scrimChiaro ? "chiaro" : ""}" data-chiudi></div>${html}`;
  return $("layer").lastElementChild;
}
function chiudiLayer(senzaFuoco) {
  const cEraQualcosa = $("layer").innerHTML !== "";
  $("layer").innerHTML = "";
  ricercaAperta = null;
  if (cEraQualcosa && !senzaFuoco && fuocoPrima && document.contains(fuocoPrima)) fuocoPrima.focus({ preventScroll: true });
  document.querySelectorAll('[aria-expanded="true"][aria-haspopup]').forEach(b => b.setAttribute("aria-expanded", "false"));
}
const stratoAperto = () => $("layer").innerHTML !== "";
$("layer").addEventListener("click", e => { if (e.target.closest("[data-chiudi]")) chiudiLayer(); });
// Il fuoco resta dentro la finestra aperta.
$("layer").addEventListener("keydown", e => {
  if (e.key !== "Tab") return;
  const box = $("layer").querySelector(".pn, .spot, .pop");
  if (!box) return;
  const f = [...box.querySelectorAll('button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});

function menu(ancora, html) {
  const pop = apriStrato(`<div class="pop" role="menu">${html}</div>`, { scrimChiaro: true, fuoco: ancora });
  const r = ancora.getBoundingClientRect();
  pop.style.top = `${Math.max(10, Math.min(r.bottom + 6, innerHeight - pop.offsetHeight - 10))}px`;
  pop.style.left = `${Math.max(10, Math.min(r.left, innerWidth - pop.offsetWidth - 10))}px`;
  if (ancora.hasAttribute("aria-haspopup")) ancora.setAttribute("aria-expanded", "true");
  const primo = pop.querySelector("button:not([disabled])");
  if (primo) primo.focus();
  pop.addEventListener("keydown", e => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const voci = [...pop.querySelectorAll("button:not([disabled])")];
    const i = voci.indexOf(document.activeElement);
    voci[(i + (e.key === "ArrowDown" ? 1 : -1) + voci.length) % voci.length].focus();
  });
  return pop;
}

function finestra(titolo, corpo, piede, opz = {}) {
  const el = apriStrato(`<div class="modal ${opz.larga ? "wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="titoloFinestra"><div class="pn">
    <div class="ph">${opz.prima || ""}<h3 id="titoloFinestra">${titolo}</h3><button type="button" class="ib" data-chiudi aria-label="Chiudi">${ICONA.x}</button></div>
    <div class="pb">${corpo}</div>${piede ? `<div class="pf">${piede}</div>` : ""}</div></div>`);
  const pn = el.querySelector(".pn");
  const primo = pn.querySelector(".pb input, .pb select, .pf .pri, .pb button, .pf button");
  if (primo) primo.focus();
  return pn;
}

// Conferma propria al posto di confirm(): torna una promessa.
function conferma(titolo, testo, { si = "Conferma", pericolo = false } = {}) {
  return new Promise(risolvi => {
    const pn = finestra(titolo, testo, `<button type="button" class="btn" data-no>Annulla</button><button type="button" class="btn ${pericolo ? "dng-pieno" : "pri"}" data-si>${si}</button>`);
    let fatto = false;
    const fine = v => { if (fatto) return; fatto = true; chiudiLayer(); risolvi(v); };
    pn.querySelector("[data-si]").onclick = () => fine(true);
    pn.querySelector("[data-no]").onclick = () => fine(false);
    pn.parentElement.parentElement.querySelectorAll("[data-chiudi]").forEach(x => x.addEventListener("click", () => fine(false)));
    pn.querySelector("[data-si]").focus();
    osservaChiusura(pn, () => fine(false));
  });
}
function osservaChiusura(pn, fn) {
  const os = new MutationObserver(() => { if (!document.contains(pn)) { os.disconnect(); fn(); } });
  os.observe($("layer"), { childList: true });
}

// ================= Eventi sui pasti =================

$("meals").addEventListener("click", e => {
  const mm = e.target.closest("[data-mmenu]");
  if (mm) { menuPasto(+mm.dataset.mmenu, mm); return; }
  const riga = e.target.closest(".it");
  if (!riga) return;
  const m = +riga.dataset.m, j = +riga.dataset.j, pasto = PASTI[m], voce = giornata().pasti[pasto][j];
  if (!voce) return;
  if (e.target.closest("[data-del]")) rimuoviVoce(pasto, j);
  else if (e.target.closest("[data-sub]")) apriSostituzione(pasto, j);
  else if (e.target.closest("[data-inc]") || e.target.closest("[data-dec]")) {
    const verso = e.target.closest("[data-inc]") ? 1 : -1;
    const q = quantitaVoce(voce);
    const s = q.unita === "g" || q.unita === "ml" ? 10 : MISURE[q.unita].passo;
    const nuovo = arrotondaQuantita(Math.round(q.valore / s) * s + verso * s);
    if (nuovo <= 0) { rimuoviVoce(pasto, j); return; }
    const scatto = { giornate: clona(dieta().giornate), attiva: dieta().attiva };
    if (!scriviQuantitaVoce(voce, nuovo)) { toast(`Quantità troppo grande: al massimo ${MAX_GRAMMI_VOCE} g per voce`); return; }
    registraScatto(scatto, conNomeGiornata(`peso di ${voce.nome} (${testoQuantitaDa(q)})`));
    salva();
    riga.querySelector("[data-qi]").value = virgola(quantitaVoce(voce).valore);
    aggiornaNumeri(riga);
  }
});
const testoQuantitaDa = q => `${fmtNumero(q.valore)} ${etichettaMisura(q.unita, q.valore)}`;

// Modifica in linea: in memoria a ogni tasto, salvata alla conferma.
let modificaInCorso = null;
$("meals").addEventListener("focusin", e => {
  if (!e.target.matches("[data-qi]")) return;
  const riga = e.target.closest(".it");
  const voce = giornata().pasti[PASTI[+riga.dataset.m]][+riga.dataset.j];
  modificaInCorso = { scatto: { giornate: clona(dieta().giornate), attiva: dieta().attiva }, prima: { ...voce }, testo: e.target.value };
});
$("meals").addEventListener("input", e => {
  if (!e.target.matches("[data-qi]") || !modificaInCorso) return;
  const riga = e.target.closest(".it");
  const voce = giornata().pasti[PASTI[+riga.dataset.m]][+riga.dataset.j];
  const v = numero(e.target.value);
  if (v > 0) { if (scriviQuantitaVoce(voce, v)) aggiornaNumeri(riga); }
});
$("meals").addEventListener("keydown", e => {
  if (!e.target.matches("[data-qi]")) return;
  if (e.key === "Enter") { e.preventDefault(); e.target.blur(); }
  else if (e.key === "Escape") { e.target.value = modificaInCorso ? modificaInCorso.testo : e.target.value; e.target.blur(); }
});
$("meals").addEventListener("focusout", e => {
  if (!e.target.matches("[data-qi]") || !modificaInCorso) return;
  const riga = e.target.closest(".it");
  const pasto = PASTI[+riga.dataset.m], j = +riga.dataset.j;
  const voce = giornata().pasti[pasto][j];
  const { scatto, prima, testo } = modificaInCorso;
  modificaInCorso = null;
  const scritto = e.target.value.trim();
  const ripristina = () => { Object.assign(voce, prima); if (!prima.quantita) delete voce.quantita; disegna(); };
  if (numero(scritto) === 0 && /^0+([.,]0*)?$/.test(scritto)) {
    giornata().pasti[pasto].splice(j, 1);
    registraScatto(scatto, conNomeGiornata(`rimozione di ${voce.nome} da ${pasto}`));
    salva(); disegna(); toast(`Tolto: ${nomeBreve(voce.nome)}`, true);
    return;
  }
  const v = numero(scritto);
  if (!scritto || !(v > 0)) { ripristina(); return; }
  Object.assign(voce, prima);
  if (!scriviQuantitaVoce(voce, v)) { ripristina(); toast(`Quantità troppo grande: al massimo ${MAX_GRAMMI_VOCE} g per voce`); return; }
  if (voce.grammi !== prima.grammi || voce.quantita !== prima.quantita) {
    registraScatto(scatto, conNomeGiornata(`peso di ${voce.nome} (${virgola(testo)})`));
    salva();
  }
  disegna();
});

function rimuoviVoce(pasto, j) {
  const voce = giornata().pasti[pasto][j];
  registra(conNomeGiornata(`rimozione di ${voce.nome} da ${pasto}`));
  giornata().pasti[pasto].splice(j, 1);
  salva(); disegna();
  toast(`Tolto: ${nomeBreve(voce.nome)}`, true);
}

// Trascinamento delle righe fra pasti.
let trascinoVoce = null;
$("meals").addEventListener("dragstart", e => {
  const riga = e.target.closest(".it");
  if (!riga || e.target.matches("input")) return;
  trascinoVoce = { m: +riga.dataset.m, j: +riga.dataset.j };
  riga.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", "");
});
$("meals").addEventListener("dragend", () => { trascinoVoce = null; document.querySelectorAll(".dragging, .drop").forEach(x => x.classList.remove("dragging", "drop")); });
$("meals").addEventListener("dragover", e => {
  const s = e.target.closest(".meal");
  if (!trascinoVoce || !s) return;
  e.preventDefault();
  document.querySelectorAll(".meal.drop").forEach(x => x !== s && x.classList.remove("drop"));
  s.classList.add("drop");
});
$("meals").addEventListener("drop", e => {
  const s = e.target.closest(".meal");
  if (!trascinoVoce || !s) return;
  e.preventDefault();
  const da = PASTI[trascinoVoce.m], a = PASTI[+s.dataset.meal];
  if (da === a) return;
  const voce = giornata().pasti[da][trascinoVoce.j];
  registra(conNomeGiornata(`spostamento di ${voce.nome} da ${da} a ${a}`));
  giornata().pasti[da].splice(trascinoVoce.j, 1);
  giornata().pasti[a].push(voce);
  salva(); disegna();
  toast(`Spostato ${ART[a]}: ${nomeBreve(voce.nome)}`, true);
});

function menuPasto(i, bottone) {
  const p = PASTI[i], vuoto = !giornata().pasti[p].length;
  const pop = menu(bottone, `
    <button type="button" class="mi" data-a="copia" ${vuoto ? "disabled" : ""}>Copia in un pasto o in altre giornate…</button>
    <button type="button" class="mi" data-a="sposta" ${vuoto ? "disabled" : ""}>Sposta o scambia…</button>
    <button type="button" class="mi" data-a="testo" ${vuoto ? "disabled" : ""}>Copia come testo</button>
    <hr><button type="button" class="mi dng" data-a="svuota" ${vuoto ? "disabled" : ""}>Svuota ${p.toLowerCase()}…</button>
    <button type="button" class="mi dng" data-a="svuota-g" ${pastiVuoti(giornata().pasti) ? "disabled" : ""}>Svuota tutta la giornata…</button>`);
  pop.addEventListener("click", async e => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    chiudiLayer();
    if (a === "testo") copiaTesto(testoPasto(dieta(), p, giornata().pasti), `${p} copiato negli appunti`);
    else if (a === "copia") apriCopiaPasto(p);
    else if (a === "sposta") apriSpostaPasto(p);
    else if (a === "svuota") {
      if (!await conferma(`Svuotare ${p.toLowerCase()}?`, "<p>Puoi comunque tornare indietro con «Annulla».</p>", { si: "Svuota", pericolo: true })) return;
      registra(conNomeGiornata(`svuotamento di ${p}`));
      giornata().pasti[p] = [];
      salva(); disegna(); toast(`${p} svuotato`, true);
    } else if (a === "svuota-g") {
      if (!await conferma(`Svuotare «${esc(giornata().nome)}»?`, "<p>Tutti i pasti di questa giornata. Puoi comunque tornare indietro con «Annulla».</p>", { si: "Svuota", pericolo: true })) return;
      registra(`svuotamento di ${giornata().nome}`);
      giornata().pasti = creaPastiVuoti();
      salva(); disegna(); toast("Giornata svuotata", true);
    }
  });
}

// ---------- Copia di un pasto ----------
function apriCopiaPasto(pasto) {
  const d = dieta(), voci = giornata().pasti[pasto];
  const sola = d.giornate.length < 2;
  let destinazione = sola ? PASTI.find(p => p !== pasto) : pasto;
  const spuntate = new Set(sola ? [d.attiva] : []);
  const pn = finestra(`Copia «${pasto}» (${voci.length} ${voci.length === 1 ? "alimento" : "alimenti"}, ${arrotonda(totaliVoci(voci).kcal)} kcal) in…`,
    `<p>Gli alimenti si <b>aggiungono</b> a quelli già presenti nel pasto scelto delle giornate spuntate.</p>
     <div class="fld"><label class="w">Nel pasto<select data-dest>${PASTI.map(p => `<option value="${p}" ${p === destinazione ? "selected" : ""}>${p}${p === pasto ? " (lo stesso)" : ""}</option>`).join("")}</select></label></div>
     <div class="daysel" data-elenco></div><p class="errore-campo hidden" data-err>Scegli almeno una giornata.</p>`,
    `<button type="button" class="btn" data-chiudi>Annulla</button><button type="button" class="btn pri" data-ok>Copia</button>`);
  const elenco = () => {
    pn.querySelector("[data-elenco]").innerHTML = d.giornate.map((g, i) => {
      const partenza = i === d.attiva && destinazione === pasto;
      const es = g.pasti[destinazione] || [];
      const stato = partenza ? "è il pasto di partenza" : es.length ? `${es.length} ${es.length === 1 ? "alimento" : "alimenti"} già presenti (${arrotonda(totaliVoci(es).kcal)} kcal)` : "pasto vuoto";
      return `<label class="${partenza ? "off" : ""}"><input type="checkbox" value="${i}" ${partenza ? "disabled" : spuntate.has(i) ? "checked" : ""}><span>${esc(g.nome)}${i === d.attiva ? " (questa)" : ""}</span><small>${stato}</small></label>`;
    }).join("");
  };
  elenco();
  pn.querySelector("[data-elenco]").addEventListener("change", e => { const v = +e.target.value; if (e.target.checked) spuntate.add(v); else spuntate.delete(v); });
  pn.querySelector("[data-dest]").onchange = e => { destinazione = e.target.value; elenco(); };
  pn.querySelector("[data-ok]").onclick = () => {
    const scelte = [...spuntate].filter(i => !(i === d.attiva && destinazione === pasto)).sort((a, b) => a - b);
    if (!scelte.length) { pn.querySelector("[data-err]").classList.remove("hidden"); return; }
    const copia = JSON.stringify(voci);
    const nomi = scelte.map(i => d.giornate[i].nome);
    const altroPasto = destinazione !== pasto;
    registra(`copia di ${pasto} in ${nomi.join(", ")}${altroPasto ? ` (${destinazione})` : ""}`);
    scelte.forEach(i => d.giornate[i].pasti[destinazione].push(...JSON.parse(copia)));
    chiudiLayer(); salva(); disegna();
    const n = `${nomi.length} ${nomi.length === 1 ? "giornata" : "giornate"}`;
    toast(!altroPasto ? `${pasto} copiato in ${n}` : scelte.length === 1 && scelte[0] === d.attiva ? `${pasto} copiato in ${destinazione}` : `${pasto} copiato in ${destinazione} di ${n}`, true);
  };
}

// ---------- Sposta o scambia ----------
function apriSpostaPasto(pasto) {
  const d = dieta(), voci = giornata().pasti[pasto];
  let indice = d.attiva, destinazione = PASTI.find(p => p !== pasto), sceltoAMano = false;
  const da = d.giornate.length > 1 ? `«${pasto}» di ${esc(giornata().nome)}` : `«${pasto}»`;
  const pn = finestra(`Sposta o scambia ${da} (${voci.length} ${voci.length === 1 ? "alimento" : "alimenti"}, ${arrotonda(totaliVoci(voci).kcal)} kcal) in…`,
    `<p>Gli alimenti non si reinseriscono: cambiano posto. <b>Scambia</b> fa il baratto fra le due posizioni, <b>Sposta</b> svuota quella di partenza.</p>
     <div class="fld">${d.giornate.length > 1 ? `<label>Giornata<select data-g>${d.giornate.map((g, i) => `<option value="${i}" ${i === indice ? "selected" : ""}>${esc(g.nome)}${i === d.attiva ? " (questa)" : ""}</option>`).join("")}</select></label>` : ""}
     <label class="${d.giornate.length > 1 ? "" : "w"}">Pasto<select data-p>${PASTI.map(p => `<option value="${p}">${p}</option>`).join("")}</select></label></div>
     <p data-esito style="margin-top:14px;color:var(--ink)"></p>`,
    `<button type="button" class="btn" data-chiudi>Annulla</button><button type="button" class="btn" data-modo="sposta">Sposta</button><button type="button" class="btn pri" data-modo="scambia">Scambia</button>`);
  const selP = pn.querySelector("[data-p]"), selG = pn.querySelector("[data-g]");
  const aggiorna = () => {
    selP.value = destinazione;
    const g = d.giornate[indice];
    const stessa = indice === d.attiva && destinazione === pasto;
    const dove = indice === d.attiva ? destinazione : `${destinazione} di ${g.nome}`;
    pn.querySelector("[data-esito]").textContent = esitoSpostaPasto(g, destinazione, stessa, dove, pasto);
    pn.querySelectorAll("[data-modo]").forEach(b => { b.disabled = stessa; });
  };
  if (selG) selG.onchange = () => {
    indice = +selG.value;
    const stessaGiornata = indice === d.attiva;
    if (!sceltoAMano) destinazione = stessaGiornata ? PASTI.find(p => p !== pasto) : pasto;
    else if (stessaGiornata && destinazione === pasto) destinazione = PASTI.find(p => p !== pasto);
    aggiorna();
  };
  selP.onchange = () => { destinazione = selP.value; sceltoAMano = true; aggiorna(); };
  pn.querySelectorAll("[data-modo]").forEach(b => b.onclick = () => {
    const modo = b.dataset.modo, g = d.giornate[indice];
    const dove = indice === d.attiva ? destinazione : `${destinazione} di ${g.nome}`;
    registra(conNomeGiornata(modo === "scambia" ? `scambio di ${pasto} con ${dove}` : `spostamento di ${pasto} in ${dove}`));
    if (!spostaPasto(giornata(), pasto, g, destinazione, modo)) { pila.pop(); aggiornaAnnulla(); return; }
    chiudiLayer(); salva(); disegna();
    toast(modo === "scambia" ? `${pasto} scambiato con ${dove}` : `${pasto} spostato in ${dove}`, true);
  });
  aggiorna();
}

// ---------- Sostituzioni ----------
function apriSostituzione(pasto, j) {
  const voce = giornata().pasti[pasto][j];
  const { candidati, categoria, kcal } = candidatiSostituzione(catalogo, voce);
  const sg = d => d === null ? "n.d." : segno(d);
  const corpo = candidati.length
    ? `<p>Alternative dello stesso gruppo alimentare, in porzioni scrivibili su una dieta. Le calorie sono quelle vere di quella porzione, fra parentesi lo scarto.</p>
       <div class="subs">${candidati.map((c, i) => `<button type="button" data-i="${i}">${tessera(c.categoria)}<span style="min-width:0"><b>${esc(c.nome)}</b><span class="dt">${arrotonda(c.valori.kcal)} kcal${c.dKcal ? ` (${segno(c.dKcal)})` : ""} · ${sg(c.dProt)} P · ${sg(c.dFat)} G · ${sg(c.dCarb)} C · ${esc(c.categoria)}</span></span><span class="q">${c.quantita}</span></button>`).join("")}</div>`
    : `<p>Nessuna alternativa utile${categoria ? ` fra ${categorieCompatibili(categoria).map(c => `«${esc(c)}»`).join(", ")}` : ""}: servirebbero quantità troppo grandi per pareggiare le calorie.</p>`;
  const pn = finestra(`Al posto di ${esc(voce.nome)} (${testoQuantitaVoce(voce)}, ${dec(kcal)} kcal)`, corpo, "", { larga: true });
  const elenco = pn.querySelector(".subs");
  if (elenco) elenco.addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const scelto = candidati[+b.dataset.i];
    if (!catalogo.foodMap.has(scelto.chiave)) return;
    const vecchio = voce.nome;
    registra(conNomeGiornata(`sostituzione di ${vecchio} con ${scelto.nome}`));
    const nota = applicaSostituzione(catalogo, voce, scelto);
    chiudiLayer(); salva(); disegna();
    toast(nota ? `Sostituito con ${scelto.nome}: la nota «${nota}» è stata rimossa` : `Sostituito con ${scelto.nome}`, true);
  });
}

// ================= Alimenti personalizzati =================

// opz: { id } per correggere, { nome } per crearne uno; dopo(chiave) al termine.
function apriModuloAlimento(opz) {
  const originale = opz.id ? alimentiCustom.find(a => a.id === opz.id) : null;
  if (opz.id && !originale) { toast("L'alimento non è più fra i tuoi"); return; }
  const per100 = originale ? normalizzaPer100(originale) : null;
  const valore = k => per100 ? round1(per100[k]) : "";
  const titolo = originale ? `Correggi «${esc(formattaNome(originale.nome))}»` : "Nuovo alimento";
  const pn = finestra(titolo, `
    <p>Valori per 100 g, come nella tabella. Resta salvato solo su questo dispositivo.</p>
    <div class="fld">
      <label class="w">Nome<input data-f="nome" maxlength="${MAX_NOME_ALIMENTO}" value="${esc(originale ? formattaNome(originale.nome) : (opz.nome || ""))}" placeholder="es. Pane di segale del forno"></label>
    </div>
    <div class="fld fld4" style="margin-top:14px">
      <label class="unit">Calorie<input data-f="kcal" inputmode="decimal" value="${valore("kcal")}"><em>kcal</em></label>
      <label class="unit">Proteine<input data-f="proteine" inputmode="decimal" value="${valore("proteine")}"><em>g</em></label>
      <label class="unit">Grassi<input data-f="grassi" inputmode="decimal" value="${valore("grassi")}"><em>g</em></label>
      <label class="unit">Carboidrati<input data-f="carboidrati" inputmode="decimal" value="${valore("carboidrati")}"><em>g</em></label>
    </div>
    <div class="fld" style="margin-top:14px"><label class="w">Categoria <span class="hint">facoltativa, serve alle sostituzioni</span>
      <select data-f="categoria"><option value="">Nessuna categoria</option>${catalogo.categorieTabella.map(c => `<option ${originale && originale.categoria === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label></div>
    <p class="avviso-campo hidden" data-coerenza></p>
    <p class="errore-campo hidden" data-err></p>
    <div data-conferma class="hidden"></div>`,
    `<button type="button" class="btn" data-chiudi>Annulla</button><button type="button" class="btn pri" data-salva>Salva</button>`);
  const campo = k => pn.querySelector(`[data-f="${k}"]`);
  const coerenza = () => {
    const t = avvisoCoerenza({ kcal: numero(campo("kcal").value), proteine: numero(campo("proteine").value), grassi: numero(campo("grassi").value), carboidrati: numero(campo("carboidrati").value) });
    const el = pn.querySelector("[data-coerenza]");
    el.textContent = t; el.classList.toggle("hidden", !t);
  };
  ["kcal", "proteine", "grassi", "carboidrati"].forEach(k => campo(k).addEventListener("input", coerenza));
  coerenza();
  const errore = t => { const el = pn.querySelector("[data-err]"); el.textContent = t; el.classList.remove("hidden"); };
  pn.querySelector("[data-salva]").onclick = () => {
    const nome = campo("nome").value.trim().slice(0, MAX_NOME_ALIMENTO);
    const valori = ["kcal", "proteine", "grassi", "carboidrati"].map(k => numero(campo(k).value));
    if (!nome || valori.some(v => isNaN(v) || v < 0)) { errore(originale ? "Scrivi un nome e quattro numeri non negativi." : "Servono il nome e tutti e quattro i valori (anche 0)."); return; }
    // Il nome si confronta come è scritto: un tuo alimento omonimo è una
    // correzione, non un doppione.
    const omonimo = alimentiCustom.find(a => a.nome === nome || formattaNome(a.nome) === nome);
    if (originale && omonimo && omonimo.id !== originale.id) { errore("Hai già un alimento con questo nome."); return; }
    const base = originale || omonimo || null;
    const categoria = campo("categoria").value;
    const nuovo = {
      id: base ? base.id : nuovoIdAlimento(),
      nome: base && formattaNome(base.nome) === nome ? base.nome : nome,
      ...(categoria ? { categoria } : {}),
      kcal: round1(valori[0]), proteine: round1(valori[1]), grassi: round1(valori[2]), carboidrati: round1(valori[3])
    };
    if (!base) {
      alimentiCustom.push(nuovo);
      const salvato = store.salvaAlimenti(alimentiCustom);
      ricostruisci();
      chiudiLayer();
      toast(salvato ? "Alimento salvato su questo dispositivo" : "Alimento aggiunto, ma il browser non l'ha salvato: andrà perso alla ricarica");
      if (opz.dopo) opz.dopo(nuovo.nome); else disegna();
      return;
    }
    avviaCorrezione(pn, base, nuovo, opz.dopo);
  };
}

function avviaCorrezione(pn, originale, nuovo, dopo) {
  const usi = vociDelAlimento(archivio, originale, catalogo);
  const concludi = propaga => {
    scriviAlimento(originale, nuovo, usi, propaga);
    chiudiLayer();
    disegna();
    toast(!usi.length ? "Alimento aggiornato" : propaga
      ? `Aggiornato, con ${usi.length} ${usi.length === 1 ? "voce" : "voci"} nelle diete`
      : "Aggiornato solo l'alimento: le voci già inserite restano com'erano", usi.length > 0);
    if (dopo) dopo(nuovo.nome);
  };
  if (!usi.length) { concludi(false); return; }
  const per100Nuovo = normalizzaPer100(nuovo);
  const rinominato = formattaNome(originale.nome) !== formattaNome(nuovo.nome);
  const perGiornata = new Map();
  usi.forEach(u => {
    if (!perGiornata.has(u.giornata)) perGiornata.set(u.giornata, { dieta: u.dieta, voci: [] });
    perGiornata.get(u.giornata).voci.push(u.voce);
  });
  const righe = [...perGiornata.entries()].map(([g, dati]) => {
    const prima = totaliDi(g.pasti);
    const sc = dati.voci.reduce((s, voce) => {
      const n = calcolaVoce(per100Nuovo, voce.grammi), v = calcolaVoce(voce.per100, voce.grammi);
      return { kcal: s.kcal + n.kcal - v.kcal, proteine: s.proteine + n.proteine - v.proteine, grassi: s.grassi + n.grassi - v.grassi, carboidrati: s.carboidrati + n.carboidrati - v.carboidrati };
    }, { kcal: 0, proteine: 0, grassi: 0, carboidrati: 0 });
    const macro = [["proteine", "P"], ["grassi", "G"], ["carboidrati", "C"]].filter(([k]) => round1(sc[k]) !== 0).map(([k, s]) => `${segno(round1(sc[k]))} ${s}`).join(" · ");
    const inKcal = Math.round(sc.kcal) === 0 ? `${arrotonda(prima.kcal)} kcal invariate` : `${arrotonda(prima.kcal)} → ${arrotonda(prima.kcal + sc.kcal)} kcal`;
    return `<div><span>${esc(dati.dieta.nome)} · ${esc(g.nome)}</span><b>${macro ? `${inKcal} · ${macro}` : inKcal}</b></div>`;
  }).join("");
  pn.querySelector(".pb").innerHTML = `<p>${esc(formattaNome(originale.nome))} è già in ${usi.length} ${usi.length === 1 ? "voce" : "voci"}.${rinominato ? ` Aggiornandole prenderebbero anche il nome nuovo, «${esc(formattaNome(nuovo.nome))}».` : ""} Ecco come cambierebbero le giornate che le contengono:</p><div class="righe-modifica">${righe}</div>`;
  pn.querySelector(".pf").innerHTML = `<button type="button" class="btn" data-chiudi>Annulla</button><button type="button" class="btn" data-solo>Solo l'alimento</button><button type="button" class="btn pri" data-tutto>Aggiorna anche le voci</button>`;
  pn.querySelector("[data-solo]").onclick = () => concludi(false);
  pn.querySelector("[data-tutto]").onclick = () => concludi(true);
  pn.querySelector("[data-tutto]").focus();
}

function scriviAlimento(originale, nuovo, usi, propaga) {
  registraArchivio(`modifica di ${formattaNome(originale.nome)}`, originale);
  if (propaga) {
    const per100 = normalizzaPer100(nuovo), nome = formattaNome(nuovo.nome);
    usi.forEach(({ voce }) => { voce.nome = nome; voce.per100 = copiaPer100(per100); voce.idAlimento = nuovo.id; delete voce.codice; });
  }
  alimentiCustom = alimentiCustom.filter(a => a.id !== originale.id);
  alimentiCustom.push(nuovo);
  store.salvaAlimenti(alimentiCustom);
  ricostruisci();
  salva();
}

async function eliminaAlimento(a, dopo) {
  if (!await conferma(`Eliminare «${esc(a.nome)}»?`, "<p>È un alimento personalizzato. Le voci già inserite nelle giornate restano invariate.</p>", { si: "Elimina", pericolo: true })) return;
  alimentiCustom = alimentiCustom.filter(x => x.nome !== a.chiave);
  store.salvaAlimenti(alimentiCustom);
  ricostruisci();
  disegna();
  if (catalogo.foodMap.has(a.chiave)) { toast("Eliminato: tornano i valori dell'alimento di base"); if (dopo) dopo(a.chiave); }
  else { toast("Alimento eliminato"); if (dopo) dopo(null); }
}

// ================= Diete e giornate =================

function apriDieta(indice, messaggio) {
  archivio.dietaAttiva = indice;
  azzeraAnnulla();
  vista = "giorno";
  salva(); disegna();
  if (messaggio) toast(messaggio);
}

$("whoBtn").addEventListener("click", e => {
  const d = dieta();
  const piene = archivio.diete.length >= MAX_DIETE;
  const pop = menu(e.currentTarget, `<div class="lab">Diete (${archivio.diete.length} di ${MAX_DIETE})</div>
    ${archivio.diete.map((x, i) => `<button type="button" class="mi ${i === archivio.dietaAttiva ? "cur" : ""}" data-d="${i}"><span class="av" style="background:${(TINTE[x.colore] || TINTE.verde)[0]};color:#fff">${esc(iniziali(x.nome))}</span><span>${esc(x.nome)}</span><small>${x.obiettivo ? `${arrotonda(x.obiettivo)} kcal` : ""}</small></button>`).join("")}
    <button type="button" class="mi" data-a="nuova" ${piene ? `disabled title="Massimo ${MAX_DIETE} diete: eliminane una per aggiungerne un'altra"` : ""}>${ICONA.plus.replace("<svg", '<svg width="18" height="18"')} Nuova dieta</button>
    <hr><div class="lab">Colore di «${esc(d.nome)}»: ${esc(nomeColore(d.colore).toLowerCase())}</div>
    <div class="sws" role="group" aria-label="Colore della dieta">${COLORI_DIETA.map(c => `<button type="button" class="sw" data-c="${c.id}" title="${c.nome}" aria-label="${c.nome}" aria-pressed="${c.id === d.colore}" style="background:${TINTE[c.id][0]}"></button>`).join("")}</div>
    <button type="button" class="mi" data-a="rinomina">Rinomina…</button>
    <button type="button" class="mi dng" data-a="elimina" ${archivio.diete.length <= 1 ? "disabled title=\"È l'unica dieta\"" : ""}>Elimina dieta…</button>`);
  pop.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-d]");
    if (b) { chiudiLayer(); if (+b.dataset.d !== archivio.dietaAttiva) apriDieta(+b.dataset.d, `Dieta aperta: ${archivio.diete[+b.dataset.d].nome}`); return; }
    const c = ev.target.closest("[data-c]");
    if (c) { d.colore = c.dataset.c; salva(); disegna(); pop.querySelectorAll(".sw").forEach(s => s.setAttribute("aria-pressed", String(s === c))); return; }
    const a = ev.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    if (a === "nuova") {
      chiudiLayer();
      const nome = nomeDietaLibero(archivio);
      archivio.diete.push(creaDietaVuota(nome, coloreDietaLibero(archivio)));
      apriDieta(archivio.diete.length - 1, `${nome}: pronta`);
    } else if (a === "rinomina") {
      const pn = finestra("Rinomina la dieta", `<div class="fld"><label class="w">Nome<input data-rinomina maxlength="${MAX_NOME}" value="${esc(d.nome)}"></label></div><p style="margin-top:12px">Meglio un codice o le iniziali che nome e cognome per esteso: sono dati di salute.</p>`,
        `<button type="button" class="btn" data-chiudi>Annulla</button><button type="button" class="btn pri" data-ok>Salva</button>`);
      const inp = pn.querySelector("[data-rinomina]");
      const ok = () => { const n = inp.value.trim(); if (n) { d.nome = nomeDietaUnico(archivio, n, archivio.dietaAttiva); salva(); } chiudiLayer(); disegna(); };
      pn.querySelector("[data-ok]").onclick = ok;
      inp.addEventListener("keydown", k => { if (k.key === "Enter") ok(); });
      inp.select();
    } else if (a === "elimina") {
      const vuota = d.giornate.every(g => pastiVuoti(g.pasti));
      if (!await conferma(`Eliminare la dieta «${esc(d.nome)}»?`, vuota ? "<p>La dieta è vuota.</p>" : "<p>Contiene degli alimenti e l'operazione <b>non si può annullare</b>.</p>", { si: "Elimina la dieta", pericolo: true })) return;
      const i = archivio.dietaAttiva;
      archivio.diete.splice(i, 1);
      apriDieta(Math.min(i, archivio.diete.length - 1), `Dieta eliminata: ${d.nome}`);
    }
  });
});

function nuovaGiornata() {
  const d = dieta();
  if (d.giornate.length >= MAX_GIORNATE) return;
  const nome = nomeGiornataLibero(d);
  registra(`creazione di ${nome}`);
  d.giornate.push(creaGiornata(nome));
  d.attiva = d.giornate.length - 1;
  vista = "giorno";
  salva(); disegna();
  toast(`${nome}: pronta`, true);
}

function muoviGiornata(da, a) {
  const d = dieta();
  if (a < 0 || a >= d.giornate.length) return;
  const nome = d.giornate[da].nome;
  const scatto = { giornate: clona(d.giornate), attiva: d.attiva };
  if (!spostaGiornata(d, da, a)) return;
  registraScatto(scatto, `spostamento di ${nome}`);
  salva(); disegna();
  const b = $("days").querySelector(`[data-day="${a}"]`);
  if (b) b.focus();
}

$("days").addEventListener("click", async e => {
  const v = e.target.closest("[data-vista]");
  if (v) { vista = v.dataset.vista; disegna(); return; }
  if (e.target.closest("#addDay")) { nuovaGiornata(); return; }
  const b = e.target.closest("[data-day]");
  if (!b || ignoraClicGiorno) return;
  const i = +b.dataset.day, d = dieta();
  if (i !== d.attiva || vista !== "giorno") { d.attiva = i; vista = "giorno"; salva(); disegna(); return; }
  const n = d.giornate.length;
  const pop = menu(b, `<button type="button" class="mi" data-a="rinomina">Rinomina…</button>
    <button type="button" class="mi" data-a="sx" ${i === 0 ? "disabled" : ""}>Sposta a sinistra <small>Ctrl+Maiusc+←</small></button>
    <button type="button" class="mi" data-a="dx" ${i === n - 1 ? "disabled" : ""}>Sposta a destra <small>Ctrl+Maiusc+→</small></button>
    <hr><button type="button" class="mi dng" data-a="chiudi" ${n <= 1 ? "disabled" : ""}>Chiudi la giornata…</button>`);
  pop.addEventListener("click", async ev => {
    const a = ev.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    if (a === "sx" || a === "dx") { chiudiLayer(); muoviGiornata(i, a === "sx" ? i - 1 : i + 1); return; }
    if (a === "rinomina") {
      const g = d.giornate[i];
      const pn = finestra("Rinomina la giornata", `<div class="fld"><label class="w">Nome<input data-rinomina maxlength="${MAX_NOME}" value="${esc(g.nome)}"></label></div>`,
        `<button type="button" class="btn" data-chiudi>Annulla</button><button type="button" class="btn pri" data-ok>Salva</button>`);
      const inp = pn.querySelector("[data-rinomina]");
      const ok = () => {
        const nuovo = inp.value.trim().slice(0, MAX_NOME);
        if (nuovo && nuovo !== g.nome) { registra(`rinomina di ${g.nome}`); g.nome = nuovo; salva(); }
        chiudiLayer(); disegna();
      };
      pn.querySelector("[data-ok]").onclick = ok;
      inp.addEventListener("keydown", k => { if (k.key === "Enter") ok(); });
      inp.select();
      return;
    }
    if (a === "chiudi") {
      chiudiLayer();
      const g = d.giornate[i];
      if (!pastiVuoti(g.pasti) && !await conferma(`Chiudere «${esc(g.nome)}»?`, "<p>Contiene degli alimenti. Puoi comunque tornare indietro con «Annulla».</p>", { si: "Chiudi la giornata", pericolo: true })) return;
      registra(`chiusura di ${g.nome}`);
      d.giornate.splice(i, 1);
      if (d.attiva > i || d.attiva >= d.giornate.length) d.attiva = Math.max(0, d.attiva - 1);
      salva(); disegna();
      toast(`${g.nome} chiusa`, true);
    }
  });
});
$("days").addEventListener("keydown", e => {
  const b = e.target.closest("[data-day]");
  if (!b || !(e.ctrlKey || e.metaKey) || !e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
  e.preventDefault();
  const i = +b.dataset.day;
  muoviGiornata(i, e.key === "ArrowLeft" ? i - 1 : i + 1);
});
// Trascinamento delle giornate (mouse; su touch si usa il menu della giornata).
let trascinoGiorno = null, ignoraClicGiorno = false;
$("days").addEventListener("dragstart", e => {
  const b = e.target.closest("[data-day]");
  if (!b) return;
  trascinoGiorno = +b.dataset.day;
  b.classList.add("trascinata");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", "");
});
$("days").addEventListener("dragover", e => {
  const b = e.target.closest("[data-day]");
  if (trascinoGiorno === null || !b) return;
  e.preventDefault();
  document.querySelectorAll(".day.sopra").forEach(x => x !== b && x.classList.remove("sopra"));
  b.classList.add("sopra");
});
$("days").addEventListener("drop", e => {
  const b = e.target.closest("[data-day]");
  if (trascinoGiorno === null || !b) return;
  e.preventDefault();
  const da = trascinoGiorno; trascinoGiorno = null;
  ignoraClicGiorno = true; setTimeout(() => { ignoraClicGiorno = false; }, 50);
  muoviGiornata(da, +b.dataset.day);
});
$("days").addEventListener("dragend", () => { trascinoGiorno = null; document.querySelectorAll(".day.trascinata, .day.sopra").forEach(x => x.classList.remove("trascinata", "sopra")); });

$("week").addEventListener("click", e => {
  const b = e.target.closest("[data-wday]");
  if (b) { dieta().attiva = +b.dataset.wday; vista = "giorno"; salva(); disegna(); }
});
$("undoBtn").addEventListener("click", annulla);

// ================= Profilo, obiettivi, dati =================

function apriProfilo(scheda = "obiettivi") {
  const d = dieta();
  const schede = [["obiettivi", "Obiettivi"], ["fabbisogno", "Calcola il fabbisogno"], ["ripartizione", "Calorie per pasto"], ["dati", "Dati e copie"]];
  const el = apriStrato(`<div class="modal wide" role="dialog" aria-modal="true" aria-labelledby="titoloProfilo"><div class="pn">
    <div class="ph"><span class="av">${esc(iniziali(d.nome))}</span><h3 id="titoloProfilo">${esc(d.nome)}</h3><button type="button" class="ib" data-chiudi aria-label="Chiudi">${ICONA.x}</button></div>
    <div class="prof"><nav role="tablist" aria-label="Sezioni">${schede.map(([k, n]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === scheda}">${n}</button>`).join("")}</nav><div class="body" id="corpoProfilo" role="tabpanel"></div></div></div></div>`);
  el.querySelector(".prof nav").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b) schedaProfilo(b.dataset.t); });
  schedaProfilo(scheda);
}

function schedaProfilo(scheda) {
  document.querySelectorAll(".prof nav [data-t]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.t === scheda)));
  const d = dieta(), B = $("corpoProfilo");
  if (!B) return;
  if (scheda === "obiettivi") {
    const val = v => v > 0 ? virgola(v) : "";
    B.innerHTML = `<h5>Obiettivi della giornata</h5><p>Tutti facoltativi. Valgono per tutte le giornate di questa dieta.</p>
      <div class="fld"><label class="w unit">Calorie<input data-o="obiettivo" data-tetto="10000" inputmode="numeric" value="${val(d.obiettivo)}" placeholder="es. 1800"><em>kcal</em></label>
      <label class="unit">Proteine<input data-o="obiettivoProteine" data-tetto="2000" inputmode="decimal" value="${val(d.obiettivoProteine)}" placeholder="es. 95"><em>g</em></label>
      <label class="unit">Grassi<input data-o="obiettivoGrassi" data-tetto="2000" inputmode="decimal" value="${val(d.obiettivoGrassi)}" placeholder="es. 60"><em>g</em></label>
      <label class="unit">Carboidrati<input data-o="obiettivoCarboidrati" data-tetto="2000" inputmode="decimal" value="${val(d.obiettivoCarboidrati)}" placeholder="es. 200"><em>g</em></label></div>
      <div style="margin-top:18px"><button type="button" class="btn pri" data-vai="fabbisogno">Calcolali dal profilo</button></div>`;
    B.querySelectorAll("[data-o]").forEach(inp => inp.addEventListener("input", () => {
      const v = numero(inp.value);
      d[inp.dataset.o] = v > 0 ? Math.min(v, +inp.dataset.tetto) : null;
      salva(); disegna();
    }));
  } else if (scheda === "fabbisogno") {
    const p = d.profilo;
    B.innerHTML = `<h5>Calcola il fabbisogno</h5><p>Formula di Mifflin-St Jeor, valida per gli adulti. Il risultato si aggiorna mentre scrivi.</p>
      <div class="fld">
        <div class="w lbl">Sesso<span class="seg" role="group" aria-label="Sesso"><button type="button" data-s="F" aria-pressed="${p.sesso === "F"}">Donna</button><button type="button" data-s="M" aria-pressed="${p.sesso === "M"}">Uomo</button></span></div>
        <label class="unit">Età<input data-p="eta" inputmode="numeric" value="${esc(p.eta)}"><em>anni</em></label>
        <label class="unit">Peso<input data-p="peso" inputmode="decimal" value="${esc(virgola(p.peso))}"><em>kg</em></label>
        <label class="unit">Altezza<input data-p="altezza" inputmode="numeric" value="${esc(p.altezza)}"><em>cm</em></label>
        <label class="unit">Correzione<input data-p="correzione" inputmode="text" value="${esc(p.correzione)}" placeholder="es. -500"><em>kcal</em><span class="hint">Negativa per dimagrire</span></label>
        <div class="w lbl">Attività fisica<div class="acts5" role="group" aria-label="Attività fisica">${Object.keys(FATTORI_ATTIVITA).map(k => `<button type="button" data-a="${k}" aria-pressed="${k === attivitaValida(p.attivita)}"><b>${k}</b><span>${DESCR_ATTIVITA[k]}</span></button>`).join("")}</div></div>
        <label class="unit">Proteine<input data-p="gPerKg" inputmode="decimal" value="${esc(virgola(p.gPerKg))}" placeholder="${virgola(gPerKgSuggerito(p.attivita))}"><em>g/kg</em><span class="hint" data-nota-gkg></span></label>
        <label class="unit">Grassi<input data-p="percGrassi" inputmode="numeric" value="${esc(p.percGrassi)}" placeholder="27"><em>%</em><span class="hint" data-nota-grassi></span></label>
      </div><div data-esito></div>`;
    const aggiorna = () => {
      B.querySelector("[data-nota-gkg]").textContent = notaGkg(p);
      B.querySelector("[data-nota-grassi]").textContent = notaPercGrassi(p);
      B.querySelector('[data-p="gPerKg"]').placeholder = virgola(gPerKgSuggerito(p.attivita));
      esitoFabbisogno(B.querySelector("[data-esito]"));
    };
    // Si salva quello che è stato scritto, con il punto: lo rilegge anche la
    // versione classica.
    B.querySelectorAll("[data-p]").forEach(inp => inp.addEventListener("input", () => {
      p[inp.dataset.p] = inp.value.trim().slice(0, 12).replace(",", ".").replace("−", "-");
      salva(); aggiorna();
    }));
    B.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", () => {
      p.sesso = b.dataset.s; B.querySelectorAll("[data-s]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); salva(); aggiorna();
    }));
    B.querySelectorAll(".acts5 [data-a]").forEach(b => b.addEventListener("click", () => {
      p.attivita = b.dataset.a; B.querySelectorAll(".acts5 [data-a]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); salva(); aggiorna();
    }));
    aggiorna();
  } else if (scheda === "ripartizione") {
    const r = d.ripartizione;
    B.innerHTML = `<h5>Calorie per pasto</h5>
      <p>${r ? "Quanta parte delle calorie del giorno va a ogni pasto. Ogni pasto mostra se è in linea (entro il 15%)." : "<b>Non in uso.</b> Scrivi un valore o scegli «Valori tipici» per attivarla."}</p>
      <div class="rip">${PASTI.map(p => `<span style="font-weight:700">${p}</span><span class="pc"><input data-rp="${p}" inputmode="numeric" value="${r ? fmtNumero(r[p]) : ""}" placeholder="${creaRipartizioneTipica()[p]}" aria-label="${p}, percentuale delle calorie"><em>%</em></span><span class="kk" data-rk="${p}"></span>`).join("")}</div>
      <div class="sumok" data-somma></div>
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><button type="button" class="btn" data-tipica>Valori tipici</button><button type="button" class="btn" data-spegni ${r ? "" : "disabled"}>Non usarla</button></div>`;
    const aggiorna = () => {
      const rr = d.ripartizione;
      PASTI.forEach(p => {
        const meta = rr ? obiettivoPasto(d, p) : null;
        B.querySelector(`[data-rk="${p}"]`).textContent = meta ? `${arrotonda(meta)} kcal` : "—";
      });
      const el = B.querySelector("[data-somma]");
      if (!rr) { el.textContent = "Non impostata"; el.style.color = "var(--muted)"; return; }
      const s = sommaRipartizione(rr);
      el.textContent = ripartizioneValida(rr) ? `Somma: 100% ✓${d.obiettivo > 0 ? "" : " · manca l'obiettivo calorico"}` : `Somma: ${fmtNumero(round1(s))}% — deve fare 100%, correggi prima di fidarti degli obiettivi per pasto.`;
      el.style.color = ripartizioneValida(rr) ? "var(--good)" : "var(--over)";
    };
    B.querySelector(".rip").addEventListener("input", e => {
      const inp = e.target.closest("[data-rp]"); if (!inp) return;
      if (!d.ripartizione) d.ripartizione = creaRipartizioneTipica();
      const v = numero(inp.value);
      d.ripartizione[inp.dataset.rp] = v >= 0 && v <= 100 ? v : 0;
      B.querySelector("[data-spegni]").disabled = false;
      salva(); aggiorna(); disegna();
    });
    B.querySelector("[data-tipica]").onclick = () => { d.ripartizione = creaRipartizioneTipica(); salva(); schedaProfilo("ripartizione"); disegna(); toast("Ripartizione riportata ai valori tipici"); };
    B.querySelector("[data-spegni]").onclick = () => { d.ripartizione = null; salva(); schedaProfilo("ripartizione"); disegna(); toast("Ripartizione non in uso"); };
    aggiorna();
  } else {
    const copia = testoUltimaCopia();
    B.innerHTML = `<h5>Dati e copie di sicurezza</h5>
      <p>Le diete stanno solo in questo browser: una pulizia dei dati di navigazione, un browser reinstallato o la navigazione privata le cancellano. Il file è la tua unica copia di sicurezza: contiene le diete, i profili e gli alimenti che hai creato.</p>
      ${copia.testo ? `<div class="tip ${copia.inRitardo ? "rosso" : ""}">${ICONA.info}<span><b>${esc(copia.testo)}</b>${copia.inRitardo ? " Conviene farne una adesso." : ""}</span></div>` : ""}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button type="button" class="btn pri" data-esporta>Salva una copia su file</button><button type="button" class="btn" data-importa>Carica da file…</button>${installabile() ? `<button type="button" class="btn" data-installa>Installa come app</button>` : ""}</div>
      <p style="font-size:13px;color:var(--muted);margin-top:22px">Contengono dati di salute (peso, età, sesso) e, se li scrivi nel nome della dieta, anche dati identificativi: meglio un codice o le iniziali che nome e cognome. Il file li contiene in chiaro: conservalo come una cartella clinica. Caricarne uno <b>sostituisce</b> tutto il contenuto del browser, non lo unisce.</p>
      <button type="button" class="btn dng" data-cancella style="margin-top:8px">Cancella tutto…</button>
      <p style="font-size:13px;color:var(--faint);margin-top:22px">Questa è la nuova interfaccia: le diete sono le stesse della <a href="../">versione classica</a>.</p>`;
    B.querySelector("[data-esporta]").onclick = esporta;
    B.querySelector("[data-importa]").onclick = () => { $("fileImport").value = ""; $("fileImport").click(); };
    B.querySelector("[data-cancella]").onclick = cancellaTutto;
    const inst = B.querySelector("[data-installa]");
    if (inst) inst.onclick = installa;
  }
  B.querySelectorAll("[data-vai]").forEach(b => b.onclick = () => schedaProfilo(b.dataset.vai));
}

function esitoFabbisogno(el) {
  const d = dieta(), r = calcolaFabbisogno(d.profilo);
  if (r.mancanti) {
    const righe = [];
    if (r.mancanti.length) righe.push(`<p>Per la stima servono ancora: <b>${r.mancanti.join(", ")}</b>.</p>`);
    if (r.minorenne) righe.push(`<p class="warn">La formula di Mifflin-St Jeor vale per gli adulti: sotto i ${ETA_ADULTA} anni serve un altro metodo. Gli obiettivi si possono scrivere a mano.</p>`);
    if (r.fuoriScala.length) righe.push(`<p class="warn">Valori fuori scala: serve ${r.fuoriScala.join(" · ")}.</p>`);
    el.innerHTML = `<div class="res">${righe.join("")}</div>`;
    return;
  }
  const corr = r.correzione ? ` ${r.correzione > 0 ? "+" : "−"} ${Math.abs(r.correzione)} kcal di correzione` : "";
  el.innerHTML = `<div class="res">
    <p>Metabolismo basale ${fmtNumero(r.bmr)} kcal × ${virgola(r.fattore)} (attività)${corr}</p>
    <div class="big">${fmtNumero(r.obiettivo)} kcal al giorno</div>
    <div class="tri"><div><b style="color:var(--p)">${fmtNumero(r.proteine)} g</b><span>proteine · ${r.quotaProteine}%</span></div><div><b style="color:var(--g)">${fmtNumero(r.grassi)} g</b><span>grassi · ${r.quotaGrassi}%</span></div><div><b style="color:var(--c)">${fmtNumero(r.carboidrati)} g</b><span>carboidrati · ${r.quotaCarboidrati}%</span></div></div>
    <p>Proteine: ${fmtNumero(round1(r.peso))} kg × ${virgola(round1(r.gPerKg))} g/kg · Grassi: ${r.percGrassi}% delle calorie ÷ 9 kcal/g · Carboidrati: le calorie che restano ÷ 4 kcal/g</p>
    ${r.ripartizioneImpossibile ? `<p class="warn">Proteine e grassi richiesti superano da soli le calorie disponibili: i carboidrati restano a 0. Abbassa i g/kg di proteine o la quota di grassi.</p>` : ""}
    <div style="margin-top:12px"><button type="button" class="btn pri" data-usa>Usa questi obiettivi</button></div></div>`;
  el.querySelector("[data-usa]").onclick = () => {
    d.obiettivo = r.obiettivo > 0 ? r.obiettivo : null;
    d.obiettivoProteine = r.proteine > 0 ? r.proteine : null;
    d.obiettivoGrassi = r.grassi > 0 ? r.grassi : null;
    d.obiettivoCarboidrati = r.carboidrati > 0 ? r.carboidrati : null;
    salva(); disegna();
    toast(d.obiettivo ? "Obiettivi impostati" : "Fabbisogno azzerato dalla correzione: nessun obiettivo impostato");
  };
}

$("profBtn").addEventListener("click", () => apriProfilo("obiettivi"));
document.addEventListener("click", e => {
  const b = e.target.closest("[data-prof]");
  if (b) { apriProfilo(b.dataset.prof); return; }
  const c = e.target.closest("[data-correggi]");
  if (c && !c.closest(".list")) apriModuloAlimento({ id: c.dataset.correggi });
});

// ---------- File ----------

function testoUltimaCopia() {
  const quando = store.ultimaCopia();
  const contenuto = archivioHaContenuto(archivio, alimentiCustom);
  if (!(quando > 0)) return { testo: contenuto ? "Da questo browser non hai ancora salvato nessuna copia su file." : "", inRitardo: contenuto };
  const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
  const giorno = new Date(quando); giorno.setHours(0, 0, 0, 0);
  const giorni = Math.round((oggi - giorno) / 86400000);
  const fa = giorni <= 0 ? "oggi" : giorni === 1 ? "ieri" : `${giorni} giorni fa`;
  return { testo: `Ultima copia su file: ${fa}.`, inRitardo: contenuto && giorni >= GIORNI_PROMEMORIA_COPIA };
}

function esporta() {
  const ok = store.scaricaTesto(JSON.stringify(contenutoEsportazione(archivio, alimentiCustom), null, 1), nomeFileSalvataggio(), "application/json");
  if (ok) { store.segnaUltimaCopia(); toast("Salvato: conserva il file, è la tua copia di sicurezza"); }
  else toast("Salvataggio su file non riuscito");
  if ($("corpoProfilo")) schedaProfilo("dati");
}

$("fileImport").addEventListener("change", async e => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (file.size > MAX_BYTE_FILE) { toast("File troppo grande per essere un salvataggio di Calcolo rapido"); return; }
  let dati;
  try { dati = JSON.parse(await file.text()); } catch (err) { toast("File non leggibile: non è un salvataggio di Calcolo rapido"); return; }
  const r = valutaImportazione(dati, alimentiCustom.length);
  if (r.errore) { toast(r.errore); return; }
  const testo = `<p>Questo <b>sostituisce</b> tutto il lavoro presente in questo browser. Se ti serve, salvalo prima su file.</p>
    ${r.notaAlimenti ? `<p>${esc(r.notaAlimenti)}</p>` : ""}
    ${r.avvisi.length ? `<p style="color:var(--over)"><b>Attenzione:</b> ${esc(r.avvisi.join("; "))}.</p>` : ""}`;
  if (!await conferma(r.domanda, testo, { si: "Carica e sostituisci", pericolo: true })) return;
  archivio = r.archivio;
  alimentiCustom = r.alimenti;
  store.salvaAlimenti(alimentiCustom);
  ricostruisci();
  store.segnaUltimaCopia();
  apriDieta(archivio.dietaAttiva, `Caricate ${r.quante} ${r.quante === 1 ? "dieta" : "diete"} dal file`);
});

async function cancellaTutto() {
  if (!await conferma("Cancellare tutto?", "<p>Tutte le diete, i profili e gli alimenti creati su questo dispositivo. <b>Non si può annullare.</b> Se ti serve una copia, usa prima «Salva una copia su file».</p>", { si: "Continua", pericolo: true })) return;
  if (!await conferma("Confermi?", "<p>Tutto il contenuto di questo browser verrà cancellato, anche per la versione classica.</p>", { si: "Cancella tutto", pericolo: true })) return;
  store.cancellaTutto();
  archivio = creaArchivioVuoto();
  alimentiCustom = [];
  ricostruisci();
  disegnaAvvisi();
  apriDieta(0, "Tutto cancellato");
}

// ================= Copia e stampa =================

async function copiaTesto(testo, messaggio) {
  if (!testo) { toast("Non c'è ancora nulla da copiare"); return; }
  try {
    await navigator.clipboard.writeText(testo);
    toast(messaggio);
  } catch (e) {
    const area = document.createElement("textarea");
    area.value = testo; area.setAttribute("readonly", "");
    area.style.position = "fixed"; area.style.opacity = "0";
    document.body.appendChild(area); area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    area.remove();
    toast(ok ? messaggio : "Copia non riuscita: seleziona il testo a mano");
  }
}

let ambitoStampa = "giornata", perPaziente = false;

$("shareBtn").addEventListener("click", e => {
  const d = dieta(), nome = esc(giornata().nome);
  const piene = d.giornate.filter(g => !pastiVuoti(g.pasti)).length;
  const multipla = d.giornate.length > 1;
  const pop = menu(e.currentTarget, `<div class="lab">Copia negli appunti</div>
    <button type="button" class="mi" data-a="cg">Copia «${nome}»</button>
    ${multipla ? `<button type="button" class="mi" data-a="ct">Copia tutte le giornate <small>${piene} piene</small></button>` : ""}
    <hr><div class="lab">Stampa</div>
    <button type="button" class="mi" data-a="sg">Foglio di lavoro «${nome}»</button>
    ${multipla ? `<button type="button" class="mi" data-a="st">Foglio di lavoro, tutte <small>${piene}</small></button>` : ""}
    <button type="button" class="mi" data-a="pg">Per il paziente — «${nome}»</button>
    ${multipla ? `<button type="button" class="mi" data-a="pt">Per il paziente — tutte <small>${piene}</small></button>` : ""}`);
  pop.addEventListener("click", ev => {
    const a = ev.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    chiudiLayer();
    if (a === "cg") copiaTesto(testoGiornata(catalogo, archivio, d), "Giornata copiata negli appunti");
    else if (a === "ct") copiaTesto(testoTutteLeGiornate(catalogo, archivio, d), "Tutte le giornate copiate negli appunti");
    else stampa(a[1] === "t" ? "tutte" : "giornata", a[0] === "p");
  });
});

function stampa(ambito, paziente) {
  ambitoStampa = ambito; perPaziente = paziente;
  if (!costruisciStampa()) { toast(ambito === "tutte" ? "Non c'è ancora nulla da stampare" : "La giornata è vuota"); return; }
  window.print();
}
window.addEventListener("beforeprint", costruisciStampa);

function costruisciStampa() {
  const d = dieta();
  const tutte = ambitoStampa === "tutte";
  const giornate = tutte ? d.giornate.filter(g => !pastiVuoti(g.pasti)) : [giornata()];
  const area = $("areaStampa");
  if (!giornate.length || (!tutte && pastiVuoti(giornata().pasti))) { area.innerHTML = ""; return false; }
  const conNome = tutte || d.giornate.length > 1;
  const titolo = tutte
    ? `Piano alimentare — ${giornate.length} ${giornate.length === 1 ? "giornata" : "giornate"}`
    : `Giornata alimentare${conNome ? ` — ${esc(giornata().nome)}` : ""}`;
  const data = new Date().toLocaleDateString("it-IT");
  const nomeDieta = archivio.diete.length > 1 ? esc(d.nome) : "";
  if (perPaziente) {
    area.className = "area-stampa stampa-paziente";
    area.innerHTML = `<h1 class="stampa-titolo">${titolo}</h1><p class="stampa-meta">${nomeDieta ? `${nomeDieta} · ` : ""}${data}</p>` +
      giornate.map(g => `<div class="stampa-giornata">${tutte ? `<h2 class="stampa-giornata-titolo">${esc(g.nome)}</h2>` : ""}
        ${PASTI.filter(p => g.pasti[p].length).map(p => `<div class="stampa-pasto"><h3><span>${p}</span></h3><table class="stampa-tabella"><tbody>
          ${g.pasti[p].map(v => `<tr><td>${esc(v.nome)}${v.nota ? ` <em>(${esc(v.nota)})</em>` : ""}</td><td class="num">${testoQuantitaVoce(v)}</td></tr>`).join("")}
        </tbody></table></div>`).join("")}</div>`).join("");
    return true;
  }
  area.className = "area-stampa";
  const obiettivi = [
    d.obiettivo > 0 ? `${arrotonda(d.obiettivo)} kcal` : "",
    d.obiettivoProteine > 0 ? `${dec(d.obiettivoProteine)} g di proteine` : "",
    d.obiettivoGrassi > 0 ? `${dec(d.obiettivoGrassi)} g di grassi` : "",
    d.obiettivoCarboidrati > 0 ? `${dec(d.obiettivoCarboidrati)} g di carboidrati` : ""
  ].filter(Boolean).join(", ");
  const blocco = g => {
    const t = totaliDi(g.pasti), m = ripartizioneMacro(t);
    const pasti = PASTI.filter(p => g.pasti[p].length).map(p => {
      const tp = totaliVoci(g.pasti[p]), meta = obiettivoPasto(d, p);
      return `<div class="stampa-pasto"><h3><span>${p}</span><span>${arrotonda(tp.kcal)}${meta ? ` / ${arrotonda(meta)}` : ""} kcal</span></h3>
        <table class="stampa-tabella"><thead><tr><th>Alimento</th><th class="num">Quantità</th><th class="num">kcal</th><th class="num">Prot.</th><th class="num">Grassi</th><th class="num">Carb.</th></tr></thead><tbody>
        ${g.pasti[p].map(v => {
          const x = calcolaVoce(v.per100, v.grammi), as = v.per100.assenti || [];
          const q = k => as.includes(k) ? "n.d." : dec(x[k]);
          return `<tr><td>${esc(v.nome)}${v.nota ? ` <em>(${esc(v.nota)})</em>` : ""}</td><td class="num">${testoQuantitaVoce(v)}</td><td class="num">${dec(x.kcal)}</td><td class="num">${q("proteine")}</td><td class="num">${q("grassi")}</td><td class="num">${q("carboidrati")}</td></tr>`;
        }).join("")}</tbody></table></div>`;
    }).join("");
    const difetto = testoAssenti(vociDi(g.pasti));
    return `<div class="stampa-giornata">${tutte ? `<h2 class="stampa-giornata-titolo">${esc(g.nome)}</h2>` : ""}${pasti}
      <div class="stampa-totali">Totale giornata: ${arrotonda(t.kcal)} kcal
        <div class="dettaglio">Proteine ${dec(t.proteine)} g (${m.prot}%) · Grassi ${dec(t.grassi)} g (${m.fat}%) · Carboidrati ${dec(t.carboidrati)} g (${m.carb}%)</div>
        ${difetto ? `<div class="dettaglio">${esc(difetto)}</div>` : ""}</div></div>`;
  };
  let riepilogo = "";
  if (tutte) {
    const r = mediaGiornate(giornate);
    if (r && r.numero > 1) {
      const m = ripartizioneMacro(r.media);
      const difetto = testoAssenti(giornate.flatMap(g => vociDi(g.pasti)));
      riepilogo = `<div class="stampa-riepilogo">Media giornaliera su ${r.numero} giornate: ${arrotonda(r.media.kcal)} kcal
        <div class="dettaglio">Proteine ${dec(r.media.proteine)} g (${m.prot}%) · Grassi ${dec(r.media.grassi)} g (${m.fat}%) · Carboidrati ${dec(r.media.carboidrati)} g (${m.carb}%)</div>
        ${difetto ? `<div class="dettaglio">${esc(difetto.replace("Totale per difetto", "Media per difetto"))}</div>` : ""}</div>`;
    }
  }
  area.innerHTML = `<h1 class="stampa-titolo">${titolo}</h1><p class="stampa-meta">${nomeDieta ? `Dieta: ${nomeDieta} · ` : ""}Calcolo rapido del ${data}${obiettivi ? ` · Obiettivo: ${obiettivi}` : ""}</p>` +
    giornate.map(blocco).join("") + riepilogo;
  return true;
}

// ================= Avvisi fissi =================

let versioneNuova = false;
function disegnaAvvisi() {
  const righe = [];
  if (store.salvataggioInErrore()) {
    righe.push(`<div class="avviso rosso" role="alert"><span><b>Attenzione: questo browser non sta salvando.</b> Quello che scrivi resta solo finché la pagina è aperta. Succede quando la memoria del sito è piena o bloccata: salva una copia su file per non perdere il lavoro.</span><button type="button" data-prof="dati">Salva su file</button></div>`);
  }
  if (store.illeggibili().size) {
    righe.push(`<div class="avviso rosso" role="alert"><span><b>I dati salvati in questo browser non si sono potuti leggere.</b> L'app è ripartita da vuoto. Il contenuto originale è stato messo da parte: scaricalo e conservalo, poi ricarica l'ultima copia con «Carica da file».</span><button type="button" data-scarica-illeggibile>Scarica il contenuto</button></div>`);
  }
  if (versioneNuova) {
    righe.push(`<div class="avviso info" role="status"><span><b>È disponibile una versione aggiornata.</b> Le diete restano dove sono.</span><button type="button" data-ricarica>Ricarica</button></div>`);
  }
  $("avvisi").innerHTML = righe.join("");
}
$("avvisi").addEventListener("click", e => {
  if (e.target.closest("[data-ricarica]")) window.location.reload();
  if (e.target.closest("[data-scarica-illeggibile]")) {
    const parti = [...store.illeggibili().entries()].map(([k, g]) => `--- ${k} ---\n${g}\n`);
    if (parti.length) store.scaricaTesto(parti.join("\n"), "calcolo-rapido-illeggibile.txt", "text/plain");
  }
});
store.suSalvataggio(disegnaAvvisi);
store.suIlleggibile(disegnaAvvisi);

// ================= Tastiera =================

document.addEventListener("keydown", e => {
  const t = e.target;
  const inCampo = t.matches && t.matches("input, textarea, select");
  if (e.key === "Escape" && stratoAperto()) { e.preventDefault(); chiudiLayer(); return; }
  if ((e.key === "/" && !inCampo && !stratoAperto()) || ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "k")) {
    e.preventDefault(); apriRicerca(); return;
  }
  if (e.altKey && /^[1-6]$/.test(e.key) && ricercaAperta) {
    e.preventDefault();
    ricercaAperta.pasto = +e.key - 1;
    if (ricercaAperta.a) ricercaAperta.campi();
    toast(`Pasto: ${PASTI[ricercaAperta.pasto]}`);
    return;
  }
  // Ctrl/Cmd+Z annulla, tranne con una finestra aperta, in un campo di
  // rinomina o in un campo che contiene del testo (lì annulla la digitazione).
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
    if (stratoAperto() || (t.hasAttribute && t.hasAttribute("data-rinomina")) || (inCampo && t.value)) return;
    e.preventDefault();
    annulla();
  }
});

// ================= Più schede =================

store.suCambioAltraScheda(tipo => {
  if (tipo === "copia") { if ($("corpoProfilo")) schedaProfilo("dati"); return; }
  const dietaPrima = archivio.dietaAttiva;
  const giornataPrima = dieta().attiva;
  alimentiCustom = store.caricaAlimenti();
  archivio = store.caricaArchivio();
  if (dietaPrima < archivio.diete.length) {
    archivio.dietaAttiva = dietaPrima;
    if (giornataPrima < dieta().giornate.length) dieta().attiva = giornataPrima;
  }
  ricostruisci();
  chiudiLayer(true);
  azzeraAnnulla();
  modificaInCorso = null;
  disegna();
  toast("Aggiornato con le modifiche fatte in un'altra scheda");
});

// ================= Installazione, offline, versione =================

let invitoInstallazione = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); invitoInstallazione = e; });
const eApple = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const giaInstallata = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function installabile() { return !giaInstallata() && (invitoInstallazione || eApple()); }
async function installa() {
  if (invitoInstallazione) {
    invitoInstallazione.prompt();
    const scelta = await invitoInstallazione.userChoice.catch(() => null);
    invitoInstallazione = null;
    if (scelta && scelta.outcome === "accepted") toast("Installata: la trovi tra le tue app");
    return;
  }
  finestra("Installa «Calcolo rapido»", "<p>Su iPhone e iPad: tocca <b>Condividi</b> nella barra di Safari, poi <b>Aggiungi a Home</b>.</p><p>Una volta installata si apre a schermo intero, con icona propria, e funziona anche senza connessione.</p>",
    `<button type="button" class="btn pri" data-chiudi>Ho capito</button>`);
}

const FILE_VERSIONE = ["index.html", "app.js", "style.css", "store.js", "../core/archivio.js", "../core/catalogo.js", "../core/nutrienti.js"];
let impronta = null, ultimoControllo = 0;
async function controllaVersione() {
  if (versioneNuova || !navigator.onLine) return;
  if (Date.now() - ultimoControllo < 5 * 60 * 1000) return;
  ultimoControllo = Date.now();
  try {
    const parti = await Promise.all(FILE_VERSIONE.map(async f => {
      const r = await fetch(f, { method: "HEAD", cache: "no-store" });
      if (!r.ok) throw new Error(f);
      return r.headers.get("ETag") || r.headers.get("Last-Modified") || "";
    }));
    if (!parti.some(Boolean)) return;
    const ora = parti.join("|");
    if (impronta === null) { impronta = ora; return; }
    if (ora !== impronta) { versioneNuova = true; disegnaAvvisi(); }
  } catch (e) { /* senza rete il controllo tace */ }
}
function avviaOffline() {
  controllaVersione();
  setInterval(controllaVersione, 30 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") controllaVersione(); });
  if (!("serviceWorker" in navigator)) return;
  // Lo stesso service worker della versione classica, con lo stesso ambito:
  // network-first, mette in cache anche i file di questa cartella.
  navigator.serviceWorker.register("../sw.js").then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) { versioneNuova = true; disegnaAvvisi(); }
    reg.addEventListener("updatefound", () => {
      const nuovo = reg.installing;
      if (nuovo) nuovo.addEventListener("statechange", () => {
        if (nuovo.state === "installed" && navigator.serviceWorker.controller) { versioneNuova = true; disegnaAvvisi(); }
      });
    });
  }).catch(err => console.warn("Registrazione service worker non riuscita:", err));
}

// ================= Avvio =================

async function caricaTabella() {
  try {
    const r = await fetch("../foods.json");
    if (!r.ok) throw new Error(`foods.json: risposta ${r.status}`);
    const dati = await r.json();
    if (!Array.isArray(dati)) throw new Error("foods.json non contiene un elenco");
    alimentiBase = dati;
    const orfane = categorieOrfane(dati);
    if (orfane.length) console.warn("Calcolo rapido: categorie dei gruppi alimentari assenti da foods.json:\n  " + orfane.join("\n  "));
  } catch (e) {
    alimentiBase = [];
    erroreTabella = true;
    const el = $("erroreTabella");
    el.textContent = "Non è stato possibile caricare l'elenco degli alimenti. Controlla la connessione e ricarica la pagina.";
    el.classList.remove("hidden");
  }
  ricostruisci();
}

async function avvia() {
  applicaTema(store.temaSalvato());
  store.chiediMemoriaPersistente();
  alimentiCustom = store.caricaAlimenti();
  archivio = store.caricaArchivio();
  ricostruisci();
  disegnaAvvisi();
  disegna();
  await caricaTabella();
  disegna();
  avviaOffline();
}
avvia();
