// Memoria del browser: le stesse chiavi della versione classica, così le due
// interfacce vedono e scrivono le stesse diete. Qui c'è solo l'accesso al
// localStorage, con i suoi esiti; tutte le regole di lettura stanno in core/.

import {
  CHIAVE_STATO, CHIAVE_ALIMENTI, PREFISSO_ILLEGGIBILE, CHIAVE_ULTIMA_COPIA, CHIAVE_TEMA
} from "../core/costanti.js";
import { leggiArchivio, leggiAlimentiCustom, alimentiDaRiscrivere } from "../core/archivio.js";

const salvataggiNonRiusciti = new Set();
const contenutiIlleggibili = new Map();
const ascoltatori = { salvataggio: [], illeggibile: [] };

export function suSalvataggio(fn) { ascoltatori.salvataggio.push(fn); }
export function suIlleggibile(fn) { ascoltatori.illeggibile.push(fn); }

export function salvataggioInErrore() { return salvataggiNonRiusciti.size > 0; }
export function illeggibili() { return contenutiIlleggibili; }

function scriviChiave(chiave, valore) {
  let riuscito = true;
  try { localStorage.setItem(chiave, JSON.stringify(valore)); } catch (e) { riuscito = false; }
  const prima = salvataggiNonRiusciti.size;
  if (riuscito) salvataggiNonRiusciti.delete(chiave); else salvataggiNonRiusciti.add(chiave);
  if (salvataggiNonRiusciti.size !== prima) ascoltatori.salvataggio.forEach(fn => fn(salvataggiNonRiusciti.size > 0));
  return riuscito;
}

// Un contenuto che c'è ma non si decodifica viene messo da parte prima che il
// primo salvataggio lo sovrascriva.
function leggiChiave(chiave, accettabile) {
  let grezzo = null;
  try { grezzo = localStorage.getItem(chiave); } catch (e) { return null; }
  if (grezzo === null) return null;
  let valore;
  try { valore = JSON.parse(grezzo); } catch (e) { valore = undefined; }
  if (valore !== undefined && accettabile(valore)) return valore;
  contenutiIlleggibili.set(chiave, grezzo);
  try { localStorage.setItem(PREFISSO_ILLEGGIBILE + chiave, grezzo); } catch (e) { /* resta lo scaricamento */ }
  ascoltatori.illeggibile.forEach(fn => fn());
  return null;
}

export function caricaArchivio() {
  const salvato = leggiChiave(CHIAVE_STATO, v => v !== null && typeof v === "object" && !Array.isArray(v));
  return leggiArchivio(salvato);
}

export function caricaAlimenti() {
  const grezzi = leggiChiave(CHIAVE_ALIMENTI, Array.isArray) || [];
  const letti = leggiAlimentiCustom(grezzi);
  if (alimentiDaRiscrivere(grezzi, letti)) salvaAlimenti(letti);
  return letti;
}

export function salvaArchivio(archivio) { return scriviChiave(CHIAVE_STATO, archivio); }
export function salvaAlimenti(alimenti) { return scriviChiave(CHIAVE_ALIMENTI, alimenti); }

export function ultimaCopia() {
  try { return Number(localStorage.getItem(CHIAVE_ULTIMA_COPIA)); } catch (e) { return NaN; }
}
export function segnaUltimaCopia() {
  try { localStorage.setItem(CHIAVE_ULTIMA_COPIA, String(Date.now())); } catch (e) { /* ignora */ }
}

export function temaSalvato() {
  try {
    const t = localStorage.getItem(CHIAVE_TEMA);
    if (t === "chiaro" || t === "notte") return t;
  } catch (e) { /* storage non disponibile */ }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "notte" : "chiaro";
}
export function salvaTema(t) {
  try { localStorage.setItem(CHIAVE_TEMA, t); } catch (e) { /* ignora */ }
}

export function cancellaTutto() {
  try {
    localStorage.removeItem(CHIAVE_STATO);
    localStorage.removeItem(CHIAVE_ALIMENTI);
    localStorage.removeItem(CHIAVE_ULTIMA_COPIA);
    localStorage.removeItem(PREFISSO_ILLEGGIBILE + CHIAVE_STATO);
    localStorage.removeItem(PREFISSO_ILLEGGIBILE + CHIAVE_ALIMENTI);
  } catch (e) { /* si riparte comunque da vuoto */ }
  contenutiIlleggibili.clear();
}

export function chiediMemoriaPersistente() {
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) { /* non disponibile */ }
}

// Un'altra scheda (anche della versione classica) ha cambiato le diete o gli
// alimenti: `fn` riceve "dati" o "copia".
export function suCambioAltraScheda(fn) {
  window.addEventListener("storage", e => {
    if (e.storageArea !== localStorage) return;
    if (e.key === null || e.key === CHIAVE_STATO || e.key === CHIAVE_ALIMENTI) fn("dati");
    else if (e.key === CHIAVE_ULTIMA_COPIA) fn("copia");
  });
}

export function scaricaTesto(testo, nomeFile, tipo) {
  try {
    const blob = new Blob([testo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nomeFile;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return true;
  } catch (e) {
    return false;
  }
}
