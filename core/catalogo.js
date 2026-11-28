// Il catalogo degli alimenti: tabella (foods.json, sola lettura) più quelli
// creati dall'utente, con l'indice di ricerca. Si ricostruisce SEMPRE da zero:
// un alimento tuo con il nome di uno della tabella lo copre, ed eliminandolo
// quello della tabella deve riaffiorare.

import { GRUPPI_ALIMENTARI } from "./costanti.js";
import { formattaNome, normalizzaTesto } from "./testo.js";
import { normalizzaPer100, kcalFuoriDaiMacro, eAlcolico } from "./nutrienti.js";

const PAROLE_VUOTE = new Set(["di", "del", "dello", "della", "dei", "degli", "delle",
  "e", "ed", "o", "a", "al", "allo", "alla", "ai", "agli", "alle", "da", "dal", "dalla",
  "in", "nel", "nella", "con", "per", "su", "il", "lo", "la", "i", "gli", "le", "un", "uno", "una"]);
const MIN_LETTERE_REFUSO = 5;
const MAX_RISULTATI = 50;

export function paroleDi(testo) {
  return testo.split(/[^a-z0-9]+/).filter(p => p && !PAROLE_VUOTE.has(p));
}

// Radice leggera: via le vocali in fondo (mel-a/mel-e).
export function radice(parola) {
  if (parola.length < 4) return parola;
  const senza = parola.replace(/[aeiou]+$/, "");
  return senza.length >= 3 ? senza : parola;
}

export function alPiuUnaLettera(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

function iniziaParola(testo, q) {
  let i = testo.indexOf(q);
  while (i !== -1) {
    if (i === 0 || /[\s,.;:/(\['"«-]/.test(testo.charAt(i - 1))) return true;
    i = testo.indexOf(q, i + 1);
  }
  return false;
}

function rangoCorrispondenza(voce, q) {
  if (voce.testoMostrato.startsWith(q) || voce.testoChiave.startsWith(q)) return 0;
  if (iniziaParola(voce.testoMostrato, q) || iniziaParola(voce.testoChiave, q)) return 1;
  if (voce.testoMostrato.includes(q) || voce.testoChiave.includes(q)) return 2;
  return null;
}

function rangoParola(cercata, radiceCercata, parole) {
  if (parole.some(({ p, radice: r }) => p.startsWith(cercata) || r === radiceCercata)) return 3;
  if (cercata.length < MIN_LETTERE_REFUSO) return null;
  const somiglia = parole.some(({ p }) =>
    alPiuUnaLettera(cercata, p) || alPiuUnaLettera(cercata, p.slice(0, cercata.length)));
  return somiglia ? 4 : null;
}

function rangoAParole(voce, cercate) {
  let peggiore = 0;
  for (const { p, radice: r } of cercate) {
    const rango = rangoParola(p, r, voce.parole);
    if (rango === null) return null;
    peggiore = Math.max(peggiore, rango);
  }
  return peggiore;
}

const gruppoDiCategoria = new Map();
GRUPPI_ALIMENTARI.forEach((categorie, i) => categorie.forEach(c => gruppoDiCategoria.set(c, i)));

export function stessoGruppo(categoriaA, categoriaB) {
  if (!categoriaA || !categoriaB) return false;
  const a = gruppoDiCategoria.get(categoriaA);
  const b = gruppoDiCategoria.get(categoriaB);
  return a === undefined || b === undefined ? categoriaA === categoriaB : a === b;
}

export function categorieCompatibili(categoria) {
  const gruppo = gruppoDiCategoria.get(categoria);
  return gruppo === undefined ? [categoria] : GRUPPI_ALIMENTARI[gruppo];
}

// Le categorie dei gruppi che non esistono nella tabella (refusi corretti in
// un nuovo export): da segnalare, altrimenti le sostituzioni si impoveriscono
// in silenzio.
export function categorieOrfane(alimenti) {
  const presenti = new Set(alimenti.map(a => a && a.categoria).filter(Boolean));
  return GRUPPI_ALIMENTARI.flat().filter(c => !presenti.has(c));
}

export function creaCatalogo(alimentiBase, alimentiCustom) {
  const foodMap = new Map();        // chiave -> per100
  const categoriaDi = new Map();
  const densitaDi = new Map();
  const cucchiaioDi = new Map();
  const codiceDi = new Map();
  const tabellaPerNome = new Map(); // nome mostrato -> per100 della TABELLA
  const idCustomDi = new Map();     // chiave -> id dell'alimento personalizzato

  (alimentiBase || []).forEach(a => {
    if (!a || typeof a.nome !== "string") return;
    foodMap.set(a.nome, normalizzaPer100(a));
    tabellaPerNome.set(formattaNome(a.nome), normalizzaPer100(a));
    if (Number(a.codice) > 0) codiceDi.set(a.nome, Number(a.codice));
    if (Number(a.densita) > 0) densitaDi.set(a.nome, Number(a.densita));
    if (Number(a.gCucchiaio) > 0) cucchiaioDi.set(a.nome, Number(a.gCucchiaio));
    if (a.categoria) categoriaDi.set(a.nome, String(a.categoria));
  });
  (alimentiCustom || []).forEach(a => {
    foodMap.set(a.nome, normalizzaPer100(a));
    if (a.id) idCustomDi.set(a.nome, a.id);
    codiceDi.delete(a.nome);
    if (a.categoria) categoriaDi.set(a.nome, String(a.categoria));
  });

  const foodNames = Array.from(foodMap.keys()).sort((a, b) => formattaNome(a).localeCompare(formattaNome(b), "it"));
  const displayToKey = new Map();
  foodNames.forEach(k => displayToKey.set(normalizzaTesto(formattaNome(k)), k));
  const indiceRicerca = foodNames.map(k => {
    const testoChiave = normalizzaTesto(k);
    const testoMostrato = normalizzaTesto(formattaNome(k));
    const parole = Array.from(new Set([...paroleDi(testoMostrato), ...paroleDi(testoChiave)]));
    return {
      chiave: k, testoChiave, testoMostrato,
      parole: parole.map(p => ({ p, radice: radice(p) })),
      quanteParole: paroleDi(testoMostrato).length
    };
  });

  const categorieTabella = Array.from(new Set((alimentiBase || []).map(a => a && a.categoria).filter(Boolean)))
    .sort((a, b) => String(a).localeCompare(String(b), "it"));

  const catalogo = {
    foodMap, categoriaDi, densitaDi, cucchiaioDi, codiceDi, tabellaPerNome, idCustomDi,
    foodNames, categorieTabella,
    alimentiCustom: alimentiCustom || [],

    // Fino a 50 chiavi, dalla corrispondenza migliore.
    cerca(testo) {
      const q = normalizzaTesto(String(testo || "").trim());
      if (!q) return [];
      const cercate = paroleDi(q).map(p => ({ p, radice: radice(p) }));
      const primaCercata = cercate.length ? cercate[0].p : null;
      const trovati = [];
      indiceRicerca.forEach(voce => {
        let rango = rangoCorrispondenza(voce, q);
        if (rango === null && cercate.length) rango = rangoAParole(voce, cercate);
        if (rango === null) return;
        const inTesta = rango >= 3 && primaCercata && voce.parole.length
          && (voce.parole[0].p.startsWith(primaCercata) || voce.parole[0].radice === radice(primaCercata)) ? 0 : 1;
        trovati.push({ rango, inTesta, lunghezza: rango >= 3 ? voce.quanteParole : 0, chiave: voce.chiave });
      });
      trovati.sort((a, b) => (a.rango - b.rango) || (a.inTesta - b.inTesta) || (a.lunghezza - b.lunghezza));
      return trovati.slice(0, MAX_RISULTATI).map(t => t.chiave);
    },

    // Dal testo digitato (o dal nome mostrato di una voce) alla chiave.
    risolviChiave(testo) {
      const raw = (testo || "").trim();
      if (!raw) return null;
      if (foodMap.has(raw)) return raw;
      return displayToKey.get(normalizzaTesto(raw)) || null;
    },

    // Tutto quello che serve per inserire un alimento.
    alimento(chiave) {
      if (!chiave || !foodMap.has(chiave)) return null;
      return {
        chiave,
        nome: formattaNome(chiave),
        per100: foodMap.get(chiave),
        densita: densitaDi.get(chiave) || null,
        gCucchiaio: cucchiaioDi.get(chiave) || null,
        categoria: categoriaDi.get(chiave) || "",
        idAlimento: idCustomDi.get(chiave) || null,
        codice: codiceDi.get(chiave) || null
      };
    },

    ePersonalizzato(chiave) {
      return (alimentiCustom || []).some(a => a.nome === chiave);
    },

    // Vero se la voce viene dalla tabella: timbri prima, poi nome e valori.
    vieneDallaTabella(voce) {
      if (voce.codice) return true;
      if (voce.idAlimento) return false;
      const tabella = tabellaPerNome.get(voce.nome);
      if (!tabella || !voce.per100) return false;
      return ["kcal", "proteine", "grassi", "carboidrati"].every(k => tabella[k] === voce.per100[k]);
    },

    // L'alimento personalizzato da cui viene una voce, o null.
    customDellaVoce(voce) {
      const custom = alimentiCustom || [];
      if (voce.idAlimento) return custom.find(a => a.id === voce.idAlimento) || null;
      if (catalogo.vieneDallaTabella(voce)) return null;
      const chiave = catalogo.risolviChiave(voce.nome);
      const id = chiave ? idCustomDi.get(chiave) : null;
      return id ? custom.find(a => a.id === id) || null : null;
    },

    daPersonalizzato(voce) {
      return Boolean(voce.idAlimento) || catalogo.customDellaVoce(voce) !== null;
    },

    // Calorie della giornata non spiegate dai macro, divise per causa: alcol
    // (alimenti della tabella) o valori incoerenti (alimenti tuoi).
    kcalNonSpiegate(voci) {
      const alcol = { kcal: 0, nomi: [] };
      const incoerenti = new Map();
      voci.forEach(voce => {
        if (!eAlcolico(voce.per100)) return;
        const kcal = kcalFuoriDaiMacro(voce.per100) * (Math.round(voce.grammi) / 100);
        if (!catalogo.daPersonalizzato(voce)) {
          alcol.kcal += kcal;
          if (!alcol.nomi.includes(voce.nome)) alcol.nomi.push(voce.nome);
          return;
        }
        const chiave = voce.idAlimento || voce.nome;
        const riga = incoerenti.get(chiave)
          || { kcal: 0, nome: voce.nome, per100: voce.per100, alimento: catalogo.customDellaVoce(voce) };
        riga.kcal += kcal;
        incoerenti.set(chiave, riga);
      });
      return { alcol, incoerenti: Array.from(incoerenti.values()) };
    }
  };
  return catalogo;
}
