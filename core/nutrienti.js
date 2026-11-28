// Valori nutrizionali: lettura dei per-100-g, calcolo di una voce, totali,
// percentuali, calorie che i macronutrienti non spiegano, dati mancanti.

import {
  PASTI, KCAL_PER_G, MAX_KCAL_100, MAX_MACRO_100, VALORE_ASSENTE, ETICHETTE_MACRO,
  SCARTO_ALCOL_PERC, SCARTO_ALCOL_KCAL, SCARTO_MODULO_PERC, SCARTO_MODULO_KCAL
} from "./costanti.js";
import { numeroLimitato } from "./numeri.js";
import { round1, fmtNumero, percentualiIntere } from "./testo.js";

// Un -2 della tabella resta zero nei conti ma finisce in `assenti`: "0 g" e
// "non misurato" sono due cose diverse.
export function normalizzaPer100(a) {
  const per100 = {
    kcal: numeroLimitato(a.kcal, MAX_KCAL_100),
    proteine: numeroLimitato(a.proteine, MAX_MACRO_100),
    grassi: numeroLimitato(a.grassi, MAX_MACRO_100),
    carboidrati: numeroLimitato(a.carboidrati, MAX_MACRO_100)
  };
  const daiValori = Object.keys(ETICHETTE_MACRO).filter(k => Number(a[k]) === VALORE_ASSENTE);
  const giaNoti = Array.isArray(a.assenti) ? a.assenti.filter(k => Object.prototype.hasOwnProperty.call(ETICHETTE_MACRO, k)) : [];
  const assenti = Array.from(new Set([...daiValori, ...giaNoti]));
  if (assenti.length) per100.assenti = assenti;
  return per100;
}

// Le voci sono la fotografia dei valori al momento dell'inserimento.
export function copiaPer100(per100) {
  const copia = { ...per100 };
  if (Array.isArray(per100 && per100.assenti)) copia.assenti = per100.assenti.slice();
  return copia;
}

// I grammi si arrotondano PRIMA dei macronutrienti: anteprima e riga inserita
// mostrano esattamente gli stessi numeri.
export function calcolaVoce(per100, grammi) {
  const arrotondati = Math.round(grammi);
  const f = arrotondati / 100;
  return {
    grammi: arrotondati,
    kcal: round1(per100.kcal * f),
    proteine: round1(per100.proteine * f),
    grassi: round1(per100.grassi * f),
    carboidrati: round1(per100.carboidrati * f)
  };
}

export function totaliVoci(voci) {
  return voci.reduce((acc, voce) => {
    const v = calcolaVoce(voce.per100, voce.grammi);
    acc.kcal += v.kcal;
    acc.proteine += v.proteine;
    acc.grassi += v.grassi;
    acc.carboidrati += v.carboidrati;
    return acc;
  }, { kcal: 0, proteine: 0, grassi: 0, carboidrati: 0 });
}

export function vociDi(pasti) {
  return PASTI.flatMap(p => pasti[p] || []);
}

export function totaliDi(pasti) {
  return totaliVoci(vociDi(pasti));
}

export function pastiVuoti(pasti) {
  return PASTI.every(p => !pasti[p] || pasti[p].length === 0);
}

// Percentuali di energia dai tre macronutrienti (4/9/4), che sommano 100.
export function ripartizioneMacro(t) {
  const [prot, fat, carb] = percentualiIntere([
    t.proteine * KCAL_PER_G.proteine, t.grassi * KCAL_PER_G.grassi, t.carboidrati * KCAL_PER_G.carboidrati]);
  return { prot, fat, carb };
}

// Quota di ciascun pasto sulle calorie della giornata.
export function quotePasti(pasti) {
  const kcal = PASTI.map(p => totaliVoci(pasti[p] || []).kcal);
  const quote = percentualiIntere(kcal);
  return new Map(PASTI.map((p, i) => [p, quote[i]]));
}

export function kcalDaiMacro(per100) {
  if (!per100) return 0;
  return per100.proteine * KCAL_PER_G.proteine
    + per100.grassi * KCAL_PER_G.grassi
    + per100.carboidrati * KCAL_PER_G.carboidrati;
}

export function kcalFuoriDaiMacro(per100) {
  if (!per100) return 0;
  return Math.max(0, per100.kcal - kcalDaiMacro(per100));
}

// Vero per gli alimenti la cui energia viene in buona parte dall'alcol.
export function eAlcolico(per100) {
  if (!per100 || !(per100.kcal > 0)) return false;
  const scarto = kcalFuoriDaiMacro(per100);
  return scarto >= SCARTO_ALCOL_KCAL && scarto / per100.kcal >= SCARTO_ALCOL_PERC;
}

// Avviso non bloccante sotto i campi di un alimento creato o corretto; stringa
// vuota quando i conti chiudono.
export function avvisoCoerenza(valori) {
  const per100 = normalizzaPer100(valori);
  const daiMacro = kcalDaiMacro(per100);
  if (!(per100.kcal > 0)) {
    return daiMacro >= SCARTO_MODULO_KCAL
      ? `I macronutrienti valgono ${fmtNumero(round1(daiMacro))} kcal per 100 g, ma le calorie dichiarate sono 0: c'è un numero sbagliato.`
      : "";
  }
  const scarto = per100.kcal - daiMacro;
  if (Math.abs(scarto) < SCARTO_MODULO_KCAL) return "";
  if (Math.abs(scarto) / per100.kcal < SCARTO_MODULO_PERC) return "";
  const dichiarate = fmtNumero(round1(per100.kcal));
  const spiegate = fmtNumero(round1(daiMacro));
  return scarto > 0
    ? `Dichiari ${dichiarate} kcal per 100 g, i macronutrienti ne spiegano ${spiegate}. Se è una bevanda alcolica è normale, l'etanolo non è un macronutriente; altrimenti conviene ricontrollare i numeri.`
    : `I macronutrienti valgono ${spiegate} kcal per 100 g, più delle ${dichiarate} dichiarate: c'è un numero sbagliato.`;
}

// Quali dati mancano, e in quanti alimenti.
export function datiAssenti(voci) {
  const perNutriente = new Map();
  voci.forEach(voce => {
    ((voce.per100 && voce.per100.assenti) || []).forEach(k => {
      if (!perNutriente.has(k)) perNutriente.set(k, new Set());
      perNutriente.get(k).add(voce.nome);
    });
  });
  return perNutriente;
}

export function testoAssenti(voci) {
  const assenti = datiAssenti(voci);
  if (!assenti.size) return "";
  const parti = Array.from(assenti.entries()).map(([k, nomi]) =>
    `${ETICHETTE_MACRO[k]} (${nomi.size} ${nomi.size === 1 ? "alimento" : "alimenti"})`);
  return `Totale per difetto: la tabella non riporta ${parti.join(" · ")}.`;
}

// Media sulle giornate che contengono qualcosa.
export function mediaGiornate(giornate) {
  const piene = giornate.filter(g => !pastiVuoti(g.pasti));
  if (!piene.length) return null;
  const somma = piene.reduce((acc, g) => {
    const t = totaliDi(g.pasti);
    acc.kcal += t.kcal; acc.proteine += t.proteine; acc.grassi += t.grassi; acc.carboidrati += t.carboidrati;
    return acc;
  }, { kcal: 0, proteine: 0, grassi: 0, carboidrati: 0 });
  return {
    numero: piene.length,
    media: {
      kcal: somma.kcal / piene.length,
      proteine: somma.proteine / piene.length,
      grassi: somma.grassi / piene.length,
      carboidrati: somma.carboidrati / piene.length
    }
  };
}
