// L'archivio delle diete: creazione, lettura difensiva di quello che arriva
// dal browser o da un file, nomi e colori liberi, ripartizione per pasto,
// import ed export. Nessun accesso al DOM né al localStorage.

import {
  PASTI, MAX_DIETE, MAX_GIORNATE, MAX_NOME, MAX_NOME_ALIMENTO, MAX_NOTA,
  MAX_GRAMMI_VOCE, MAX_VOCI_PASTO, MAX_ALIMENTI_CUSTOM, MAX_OBIETTIVO_KCAL,
  MAX_OBIETTIVO_MACRO, COLORI_DIETA, FATTORI_ATTIVITA, RIPARTIZIONE_TIPICA,
  TOLLERANZA_PASTO, VERSIONE_FILE
} from "./costanti.js";
import { numeroLimitato, numeroDaCampo } from "./numeri.js";
import { leggiUnita } from "./misure.js";
import { normalizzaPer100, pastiVuoti, totaliVoci } from "./nutrienti.js";
import { formattaNome, arrotonda } from "./testo.js";

const proprio = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// Un valore che non è dei nostri ("constructor", "toString") NON deve
// indicizzare le tabelle: risponderebbe con roba ereditata da Object.
export function attivitaValida(v) {
  return proprio(FATTORI_ATTIVITA, v) ? v : "Moderato";
}

export function coloreValido(id) {
  return COLORI_DIETA.some(c => c.id === id) ? id : COLORI_DIETA[0].id;
}

export function nomeColore(id) {
  const c = COLORI_DIETA.find(x => x.id === coloreValido(id));
  return c ? c.nome : "";
}

export function creaPastiVuoti() {
  const g = {};
  PASTI.forEach(p => { g[p] = []; });
  return g;
}

export function creaGiornata(nome) {
  return { nome, pasti: creaPastiVuoti() };
}

export function creaProfiloVuoto() {
  return { sesso: "", eta: "", peso: "", altezza: "", attivita: "Moderato", correzione: "", gPerKg: "", percGrassi: "" };
}

export function creaDietaVuota(nome, colore) {
  return {
    nome: nome || "Dieta 1",
    colore: coloreValido(colore),
    obiettivo: null,
    obiettivoProteine: null,
    obiettivoGrassi: null,
    obiettivoCarboidrati: null,
    ripartizione: null,
    giornate: [creaGiornata("Giorno 1")],
    attiva: 0,
    profilo: creaProfiloVuoto()
  };
}

export function creaArchivioVuoto() {
  return { diete: [creaDietaVuota("Dieta 1", COLORI_DIETA[0].id)], dietaAttiva: 0 };
}

// ---------- Ripartizione per pasto ----------

export function creaRipartizioneTipica() {
  const r = {};
  PASTI.forEach(p => { r[p] = RIPARTIZIONE_TIPICA[p] || 0; });
  return r;
}

export function leggiRipartizione(salvata) {
  if (!salvata || typeof salvata !== "object") return null;
  const r = {};
  PASTI.forEach(p => {
    const v = Number(proprio(salvata, p) ? salvata[p] : 0);
    r[p] = v > 0 && v <= 100 ? v : 0;
  });
  return sommaRipartizione(r) > 0 ? r : null;
}

export function sommaRipartizione(r) {
  return PASTI.reduce((s, p) => s + (Number(r[p]) || 0), 0);
}

export function ripartizioneValida(r) {
  return Math.abs(sommaRipartizione(r) - 100) < 0.5;
}

// Calorie previste per un pasto, o null: servono ripartizione E obiettivo.
export function obiettivoPasto(dieta, pasto) {
  if (!dieta.ripartizione || !(dieta.obiettivo > 0)) return null;
  const perc = Number(dieta.ripartizione[pasto]) || 0;
  if (perc <= 0) return null;
  return (dieta.obiettivo * perc) / 100;
}

// Confronto fra le calorie di un pasto e il suo obiettivo, con tolleranza 15%.
// stato: "in-linea" | "oltre" | "sotto"; null se il pasto non ha obiettivo.
export function scostamentoPasto(dieta, pasto, kcalPasto) {
  const meta = obiettivoPasto(dieta, pasto);
  if (!meta) return null;
  const scarto = kcalPasto - meta;
  const fuori = Math.abs(scarto) > meta * TOLLERANZA_PASTO;
  const stato = !fuori ? "in-linea" : scarto > 0 ? "oltre" : "sotto";
  const testo = !fuori
    ? `in linea (${arrotonda(meta)})`
    : scarto > 0
      ? `+${arrotonda(scarto)} su ${arrotonda(meta)}`
      : `−${arrotonda(-scarto)} su ${arrotonda(meta)}`;
  return { meta, scarto, stato, testo };
}

// ---------- Nomi e colori liberi ----------

export function nomeGiornataLibero(dieta) {
  const usati = new Set(dieta.giornate.map(g => g.nome));
  for (let i = 1; i <= MAX_GIORNATE + 1; i++) {
    const nome = `Giorno ${i}`;
    if (!usati.has(nome)) return nome;
  }
  return "Giornata";
}

export function nomeDietaLibero(archivio) {
  const usati = new Set(archivio.diete.map(d => d.nome));
  for (let i = 1; i <= MAX_DIETE + 1; i++) {
    const nome = `Dieta ${i}`;
    if (!usati.has(nome)) return nome;
  }
  return "Dieta";
}

export function nomeDietaUnico(archivio, nome, esclusa) {
  const base = nome.slice(0, MAX_NOME);
  const usati = new Set(archivio.diete.filter((d, i) => i !== esclusa).map(d => d.nome));
  if (!usati.has(base)) return base;
  for (let i = 2; i <= MAX_DIETE + 1; i++) {
    const tentativo = `${base.slice(0, 36)} (${i})`;
    if (!usati.has(tentativo)) return tentativo;
  }
  return base;
}

export function coloreDietaLibero(archivio) {
  const usati = new Set(archivio.diete.map(d => d.colore));
  const libero = COLORI_DIETA.find(c => !usati.has(c.id));
  return libero ? libero.id : COLORI_DIETA[archivio.diete.length % COLORI_DIETA.length].id;
}

// ---------- Lettura difensiva ----------

export function leggiProfilo(salvato) {
  const profilo = creaProfiloVuoto();
  if (!salvato || typeof salvato !== "object") return profilo;
  profilo.sesso = salvato.sesso === "M" || salvato.sesso === "F" ? salvato.sesso : "";
  profilo.attivita = attivitaValida(salvato.attivita);
  profilo.eta = numeroDaCampo(salvato.eta);
  profilo.peso = numeroDaCampo(salvato.peso);
  profilo.altezza = numeroDaCampo(salvato.altezza);
  profilo.correzione = numeroDaCampo(salvato.correzione);
  profilo.gPerKg = numeroDaCampo(salvato.gPerKg);
  profilo.percGrassi = numeroDaCampo(salvato.percGrassi);
  return profilo;
}

export function leggiPasti(salvati) {
  const pasti = creaPastiVuoti();
  PASTI.forEach(pasto => {
    const voci = salvati && typeof salvati === "object" && proprio(salvati, pasto) && Array.isArray(salvati[pasto]) ? salvati[pasto] : [];
    pasti[pasto] = voci.filter(v => v && v.per100).slice(0, MAX_VOCI_PASTO).map(v => ({
      nome: String(v.nome || "Alimento").slice(0, MAX_NOME_ALIMENTO),
      grammi: numeroLimitato(v.grammi, MAX_GRAMMI_VOCE),
      nota: String(v.nota || "").slice(0, MAX_NOTA),
      per100: normalizzaPer100(v.per100),
      ...(typeof v.idAlimento === "string" && v.idAlimento.trim()
        ? { idAlimento: v.idAlimento.trim().slice(0, 40) } : {}),
      ...(Number(v.codice) > 0 && !v.idAlimento ? { codice: Number(v.codice) } : {}),
      ...leggiUnita(v)
    }));
  });
  return pasti;
}

export function leggiDieta(salvata, nomePredefinito, colorePredefinito) {
  const dieta = creaDietaVuota(nomePredefinito, colorePredefinito);
  if (!salvata || typeof salvata !== "object") return dieta;
  dieta.nome = String(salvata.nome || nomePredefinito).slice(0, MAX_NOME);
  dieta.colore = coloreValido(salvata.colore || colorePredefinito);
  dieta.obiettivo = numeroLimitato(salvata.obiettivo, MAX_OBIETTIVO_KCAL) || null;
  dieta.obiettivoProteine = numeroLimitato(salvata.obiettivoProteine, MAX_OBIETTIVO_MACRO) || null;
  dieta.obiettivoGrassi = numeroLimitato(salvata.obiettivoGrassi, MAX_OBIETTIVO_MACRO) || null;
  dieta.obiettivoCarboidrati = numeroLimitato(salvata.obiettivoCarboidrati, MAX_OBIETTIVO_MACRO) || null;
  dieta.ripartizione = leggiRipartizione(salvata.ripartizione);
  dieta.profilo = leggiProfilo(salvata.profilo);
  if (Array.isArray(salvata.giornate) && salvata.giornate.length) {
    dieta.giornate = salvata.giornate.slice(0, MAX_GIORNATE).map((g, i) => ({
      nome: String((g && g.nome) || `Giorno ${i + 1}`).slice(0, MAX_NOME),
      pasti: leggiPasti(g && g.pasti)
    }));
    const attiva = Number(salvata.attiva);
    dieta.attiva = attiva >= 0 && attiva < dieta.giornate.length ? attiva : 0;
  } else if (salvata.giornata) {
    // Stato scritto prima delle schede multiple: diventa la prima giornata.
    dieta.giornate = [{ nome: "Giorno 1", pasti: leggiPasti(salvata.giornata) }];
    dieta.attiva = 0;
  }
  return dieta;
}

// Da un oggetto salvato (browser o file) all'archivio. Stato scritto prima
// delle diete multiple: diventa la prima dieta.
export function leggiArchivio(salvato) {
  const nuovo = creaArchivioVuoto();
  if (!salvato || typeof salvato !== "object" || Array.isArray(salvato)) return nuovo;
  if (Array.isArray(salvato.diete) && salvato.diete.length) {
    nuovo.diete = salvato.diete.slice(0, MAX_DIETE).map((d, i) =>
      leggiDieta(d, `Dieta ${i + 1}`, COLORI_DIETA[i % COLORI_DIETA.length].id));
    const attiva = Number(salvato.dietaAttiva);
    nuovo.dietaAttiva = attiva >= 0 && attiva < nuovo.diete.length ? attiva : 0;
  } else {
    nuovo.diete = [leggiDieta(salvato, "Dieta 1", COLORI_DIETA[0].id)];
    nuovo.dietaAttiva = 0;
  }
  return nuovo;
}

let contatoreIdAlimento = 0;
export function nuovoIdAlimento() {
  contatoreIdAlimento += 1;
  return `a${Date.now().toString(36)}-${contatoreIdAlimento.toString(36)}`;
}

export function leggiAlimentiCustom(dati) {
  if (!Array.isArray(dati)) return [];
  return dati.slice(0, MAX_ALIMENTI_CUSTOM)
    .filter(a => a && (typeof a.nome === "string" || typeof a.nome === "number") && String(a.nome).trim() !== "")
    .map(a => ({
      id: typeof a.id === "string" && a.id.trim() ? a.id.trim().slice(0, 40) : nuovoIdAlimento(),
      nome: String(a.nome).trim().slice(0, MAX_NOME_ALIMENTO),
      ...(typeof a.categoria === "string" && a.categoria.trim()
        ? { categoria: a.categoria.trim().slice(0, 60) } : {}),
      ...normalizzaPer100(a)
    }));
}

// Vero se gli alimenti letti vanno riscritti subito (id assegnati adesso):
// altrimenti al prossimo avvio nascerebbero id nuovi e il legame si spezzerebbe.
export function alimentiDaRiscrivere(grezzi, letti) {
  return letti.length > 0 && (!Array.isArray(grezzi)
    || grezzi.length !== letti.length
    || grezzi.some(a => !a || typeof a.id !== "string" || !a.id.trim()));
}

// Voci legacy con i -2 portati a zero senza `assenti`: se vengono dalla
// tabella riprendono l'elenco da lì.
export function recuperaAssenti(archivio, catalogo) {
  archivio.diete.forEach(dieta => dieta.giornate.forEach(giornata => PASTI.forEach(pasto => {
    giornata.pasti[pasto].forEach(voce => {
      if (!voce.per100 || voce.per100.assenti || !catalogo.vieneDallaTabella(voce)) return;
      const tabella = catalogo.tabellaPerNome.get(voce.nome);
      if (tabella && tabella.assenti) voce.per100.assenti = tabella.assenti.slice();
    });
  })));
}

// Tutte le voci, in tutte le diete, nate da un alimento personalizzato.
export function vociDelAlimento(archivio, alimento, catalogo) {
  const atteso = formattaNome(alimento.nome);
  const trovate = [];
  archivio.diete.forEach(dieta => dieta.giornate.forEach(giornata => PASTI.forEach(pasto => {
    giornata.pasti[pasto].forEach(voce => {
      const combacia = voce.idAlimento
        ? voce.idAlimento === alimento.id
        : voce.nome === atteso && !catalogo.vieneDallaTabella(voce);
      if (combacia) trovate.push({ dieta, giornata, pasto, voce });
    });
  })));
  return trovate;
}

export function archivioHaContenuto(archivio, alimentiCustom) {
  return archivio.diete.some(d => d.giornate.some(g => !pastiVuoti(g.pasti)))
    || (alimentiCustom || []).length > 0;
}

// ---------- File ----------

export function contenutoEsportazione(archivio, alimentiCustom, adesso = new Date()) {
  return { formato: "calcolo-rapido", versione: VERSIONE_FILE, esportatoIl: adesso.toISOString(), archivio, alimentiCustom };
}

export function nomeFileSalvataggio(d = new Date()) {
  const p = n => String(n).padStart(2, "0");
  return `calcolo-rapido-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

// Esamina un file già decodificato. Torna { errore } oppure quello che serve
// per chiedere conferma e poi sostituire: archivio, alimenti, domanda, avvisi.
export function valutaImportazione(dati, quantiAlimentiAttuali) {
  if (!dati || dati.formato !== "calcolo-rapido" || !dati.archivio) {
    return { errore: "File non riconosciuto: non è un salvataggio di Calcolo rapido" };
  }
  const nelFile = Array.isArray(dati.archivio.diete) ? dati.archivio.diete.length : 0;
  if (!nelFile) return { errore: "Il file non contiene nessuna dieta" };

  const quante = Math.min(nelFile, MAX_DIETE);
  const avvisi = [];
  if (nelFile > MAX_DIETE) avvisi.push(`il file contiene ${nelFile} diete, ne verranno caricate le prime ${MAX_DIETE}`);
  const giornateTagliate = dati.archivio.diete.slice(0, MAX_DIETE)
    .filter(d => d && Array.isArray(d.giornate) && d.giornate.length > MAX_GIORNATE).length;
  if (giornateTagliate) {
    avvisi.push(`${giornateTagliate === 1 ? "una dieta ha" : `${giornateTagliate} diete hanno`} più di ${MAX_GIORNATE} giornate: si terranno le prime ${MAX_GIORNATE}`);
  }
  if (Number(dati.versione) > VERSIONE_FILE) {
    avvisi.push("il file viene da una versione più recente dell'app: quello che questa versione non conosce andrà perso (conviene ricaricare la pagina per aggiornarla)");
  }
  const alimenti = leggiAlimentiCustom(dati.alimentiCustom);
  const notaAlimenti = quantiAlimentiAttuali
    ? `${quantiAlimentiAttuali === 1 ? "Anche l'alimento che hai creato viene sostituito" : `Anche i ${quantiAlimentiAttuali} alimenti che hai creato vengono sostituiti`}: il file ne porta ${alimenti.length || "nessuno"}.`
    : "";
  const archivio = leggiArchivio(dati.archivio);
  return {
    quante, avvisi, notaAlimenti, archivio, alimenti,
    domanda: `Caricare ${quante} ${quante === 1 ? "dieta" : "diete"} dal file?`
  };
}

// ---------- Giornate e pasti ----------

export function spostaGiornata(dieta, da, a) {
  const n = dieta.giornate.length;
  if (da === a || da < 0 || a < 0 || da >= n || a >= n) return false;
  const aperta = dieta.giornate[dieta.attiva];
  const [giornata] = dieta.giornate.splice(da, 1);
  dieta.giornate.splice(a, 0, giornata);
  dieta.attiva = dieta.giornate.indexOf(aperta);
  return true;
}

// Sposta o scambia un pasto. Le voci cambiano casella, non si copiano.
export function spostaPasto(giornataPartenza, pastoPartenza, giornataArrivo, pastoArrivo, modo) {
  const voci = giornataPartenza.pasti[pastoPartenza] || [];
  const arrivo = giornataArrivo.pasti[pastoArrivo] || [];
  if (!voci.length || (giornataPartenza === giornataArrivo && pastoPartenza === pastoArrivo)) return false;
  if (modo === "scambia") {
    giornataArrivo.pasti[pastoArrivo] = voci;
    giornataPartenza.pasti[pastoPartenza] = arrivo;
  } else {
    giornataArrivo.pasti[pastoArrivo] = arrivo.concat(voci);
    giornataPartenza.pasti[pastoPartenza] = [];
  }
  return true;
}

// Testo dell'esito per il dialogo sposta/scambia.
export function esitoSpostaPasto(giornataArrivo, pastoArrivo, stessaCasella, dove, pastoPartenza) {
  if (stessaCasella) return "È il pasto di partenza: scegli un'altra destinazione.";
  const esistenti = giornataArrivo.pasti[pastoArrivo] || [];
  if (!esistenti.length) return `${dove} è vuoto: «Sposta» e «Scambia» qui fanno la stessa cosa.`;
  return `${dove} ha già ${esistenti.length} ${esistenti.length === 1 ? "alimento" : "alimenti"} (${arrotonda(totaliVoci(esistenti).kcal)} kcal): «Scambia» li porta qui in ${pastoPartenza}, «Sposta» ve li lascia e vi aggiunge i tuoi.`;
}
