// Misure casalinghe. I valori della tabella sono per 100 GRAMMI: il grammo
// resta l'unità dei conti, la misura casalinga è ciò che si scrive e si legge.
// I liquidi passano dalla densità, i solidi dai grammi di un cucchiaio raso.

import {
  ML_CUCCHIAIO, ML_CUCCHIAINO, ML_BICCHIERE, CUCCHIAINI_PER_CUCCHIAIO,
  MAX_CUCCHIAI_PROPOSTI, MISURE, MAX_GRAMMI_VOCE
} from "./costanti.js";
import { fmtNumero } from "./testo.js";
import { numeroLimitato } from "./numeri.js";

export function misureDisponibili(densita, gCucchiaio) {
  if (densita > 0) return ["ml", "cucchiaio", "cucchiaino", "bicchiere", "g"];
  if (gCucchiaio > 0) return ["cucchiaio", "cucchiaino", "g"];
  return ["g"];
}

// Grammi da una quantità in una misura; null se la conversione non si può fare.
export function grammiDaMisura(quantita, unita, densita, gCucchiaio) {
  if (!(quantita > 0)) return null;
  if (unita === "g") return quantita;
  if (unita === "ml") return densita > 0 ? quantita * densita : null;
  if (unita === "bicchiere") return densita > 0 ? quantita * ML_BICCHIERE * densita : null;
  if (unita === "cucchiaio") {
    if (densita > 0) return quantita * ML_CUCCHIAIO * densita;
    return gCucchiaio > 0 ? quantita * gCucchiaio : null;
  }
  if (unita === "cucchiaino") {
    if (densita > 0) return quantita * ML_CUCCHIAINO * densita;
    return gCucchiaio > 0 ? quantita * gCucchiaio / CUCCHIAINI_PER_CUCCHIAIO : null;
  }
  return null;
}

export function misuraDaGrammi(grammi, unita, densita, gCucchiaio) {
  const perUno = grammiDaMisura(1, unita, densita, gCucchiaio);
  return perUno > 0 ? grammi / perUno : null;
}

// La misura con cui l'app PROPONE una quantità calcolata da lei: oltre quattro
// cucchiai si torna ai grammi.
export function misuraProposta(grammi, densita, gCucchiaio) {
  const misura = misureDisponibili(densita, gCucchiaio)[0];
  if (misura !== "cucchiaio" && misura !== "cucchiaino") return misura;
  const quanti = misuraDaGrammi(grammi, misura, densita, gCucchiaio);
  return quanti > MAX_CUCCHIAI_PROPOSTI ? "g" : misura;
}

// Due decimali: 150 ml sono 0,75 bicchieri.
export function arrotondaQuantita(n) {
  return Math.round(n * 100) / 100;
}

export function etichettaMisura(unita, quantita) {
  const m = MISURE[unita] || MISURE.g;
  return Math.abs(quantita) === 1 ? m.uno : m.molti;
}

// Quantità e unità di una voce, come è stata scritta.
export function quantitaVoce(voce) {
  const unita = voce.unita;
  if (unita && unita !== "g" && MISURE[unita]) {
    const q = Number(voce.quantita) > 0
      ? Number(voce.quantita)
      : misuraDaGrammi(voce.grammi, unita, voce.densita, voce.gCucchiaio);
    if (q > 0) return { valore: arrotondaQuantita(q), unita };
  }
  return { valore: voce.grammi, unita: "g" };
}

export function testoQuantitaVoce(voce) {
  const q = quantitaVoce(voce);
  return `${fmtNumero(q.valore)} ${etichettaMisura(q.unita, q.valore)}`;
}

// Rilegge dal salvataggio i campi della misura, scartando quello che non torna.
export function leggiUnita(v) {
  if (!v || typeof v !== "object") return {};
  const densita = Number(v.densita) > 0 ? Number(v.densita) : undefined;
  const gCucchiaio = Number(v.gCucchiaio) > 0 ? Number(v.gCucchiaio) : undefined;
  const base = {};
  if (densita) base.densita = densita;
  if (gCucchiaio) base.gCucchiaio = gCucchiaio;

  const unita = v.unita;
  if (!unita || unita === "g" || !Object.prototype.hasOwnProperty.call(MISURE, unita)) return base;
  // "ml" era l'unico campo delle prime versioni: vale come quantità.
  const quantita = numeroLimitato(v.quantita, MAX_GRAMMI_VOCE)
    || (unita === "ml" ? numeroLimitato(v.ml, MAX_GRAMMI_VOCE) : 0);
  if (!(grammiDaMisura(1, unita, densita, gCucchiaio) > 0)) return base;
  return quantita > 0 ? { ...base, unita, quantita } : { ...base, unita };
}

// Scrive la quantità di una voce a partire dal numero digitato nell'unità
// della voce. Torna false se il numero non è utilizzabile o supera il tetto.
export function scriviQuantitaVoce(voce, valore) {
  const unita = voce.unita;
  if (unita && unita !== "g") valore = arrotondaQuantita(valore);
  if (!(valore > 0)) return false;
  const grammi = unita && unita !== "g"
    ? grammiDaMisura(valore, unita, voce.densita, voce.gCucchiaio)
    : null;
  const pesati = Math.max(1, Math.round(grammi !== null ? grammi : valore));
  if (pesati > MAX_GRAMMI_VOCE) return false;
  if (grammi !== null) voce.quantita = valore;
  voce.grammi = pesati;
  return true;
}
