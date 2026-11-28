// Sostituzioni equivalenti: alimenti che, in una porzione scrivibile, danno le
// stesse calorie della voce. Calorie = vincolo, proteine (poi carboidrati) =
// criterio d'ordine, una selezione varia fra le categorie del gruppo.

import {
  MAX_SOSTITUZIONI, MAX_GRAMMI_SOSTITUTO, SCARTO_KCAL_MAX, SCARTO_KCAL_MIN, PORZIONI, MISURE
} from "./costanti.js";
import { round1, fmtNumero, formattaNome } from "./testo.js";
import { calcolaVoce, eAlcolico, copiaPer100 } from "./nutrienti.js";
import {
  misuraProposta, misuraDaGrammi, grammiDaMisura, etichettaMisura, misureDisponibili, arrotondaQuantita
} from "./misure.js";
import { stessoGruppo } from "./catalogo.js";

export function porzioneVicina(valore) {
  if (!(valore > 0)) return null;
  return PORZIONI.reduce((migliore, p) =>
    Math.abs(p - valore) < Math.abs(migliore - valore) ? p : migliore, PORZIONI[0]);
}

export function quantitaUsabile(valore, unita) {
  if (unita === "g" || unita === "ml") return porzioneVicina(valore);
  const passo = (MISURE[unita] || MISURE.g).passo;
  return Math.max(passo, Math.round(valore / passo) * passo);
}

const SCARTO_IGNOTO = 1e6;
const distanza = d => (d === null ? SCARTO_IGNOTO : Math.abs(d));
const piuVicino = (a, b) => (distanza(a.dProt) - distanza(b.dProt)) || (distanza(a.dCarb) - distanza(b.dCarb));

function selezioneVaria(ordinati) {
  const quota = Math.max(1, Math.floor(MAX_SOSTITUZIONI / new Set(ordinati.map(c => c.categoria)).size));
  const scelti = [];
  const quante = new Map();
  ordinati.forEach(c => {
    const n = quante.get(c.categoria) || 0;
    if (n >= quota || scelti.length >= MAX_SOSTITUZIONI) return;
    quante.set(c.categoria, n + 1);
    scelti.push(c);
  });
  ordinati.forEach(c => {
    if (scelti.length >= MAX_SOSTITUZIONI || scelti.includes(c)) return;
    scelti.push(c);
  });
  return scelti.sort(piuVicino);
}

// Candidati per la sostituzione di una voce.
export function candidatiSostituzione(catalogo, voce) {
  const chiaveOriginale = catalogo.risolviChiave(voce.nome);
  const per100Originale = calcolaVoce(voce.per100, voce.grammi);
  const kcalDaPareggiare = per100Originale.kcal;
  const per100Voce = voce.per100;
  const personalizzata = catalogo.daPersonalizzato(voce);
  const categoria = catalogo.categoriaDi.get(chiaveOriginale) || null;
  const candidati = [];
  const partiamoDaUnAlcolico = eAlcolico(per100Voce) && !personalizzata;
  const assentiVoce = (per100Voce && per100Voce.assenti) || [];
  const scartoMacro = (k, v, per100) =>
    assentiVoce.includes(k) || (per100.assenti || []).includes(k)
      ? null
      : round1(v[k] - per100Originale[k]);

  catalogo.foodMap.forEach((per100, chiave) => {
    if (chiave === chiaveOriginale) return;
    if (!partiamoDaUnAlcolico && eAlcolico(per100)) return;
    if (categoria && !stessoGruppo(categoria, catalogo.categoriaDi.get(chiave))) return;
    if (!(per100.kcal > 0)) return;
    const grammiEsatti = (kcalDaPareggiare * 100) / per100.kcal;
    if (grammiEsatti < 1 || grammiEsatti > MAX_GRAMMI_SOSTITUTO) return;
    const densitaCand = catalogo.densitaDi.get(chiave) || null;
    const cucchiaioCand = catalogo.cucchiaioDi.get(chiave) || null;
    const misuraCand = misuraProposta(grammiEsatti, densitaCand, cucchiaioCand);
    const valoreEsatto = misuraCand === "g"
      ? grammiEsatti
      : misuraDaGrammi(grammiEsatti, misuraCand, densitaCand, cucchiaioCand);
    const valore = quantitaUsabile(valoreEsatto, misuraCand);
    if (!(valore > 0)) return;
    const grammi = misuraCand === "g"
      ? valore
      : Math.max(1, Math.round(grammiDaMisura(valore, misuraCand, densitaCand, cucchiaioCand)));
    if (grammi > MAX_GRAMMI_SOSTITUTO) return;
    const v = calcolaVoce(per100, grammi);
    const scarto = v.kcal - kcalDaPareggiare;
    if (Math.abs(scarto) > Math.max(SCARTO_KCAL_MIN, kcalDaPareggiare * SCARTO_KCAL_MAX)) return;
    candidati.push({
      chiave, nome: formattaNome(chiave), grammi, valore, unita: misuraCand,
      quantita: `${fmtNumero(valore)} ${etichettaMisura(misuraCand, valore)}`,
      categoria: catalogo.categoriaDi.get(chiave) || "",
      valori: v,
      dKcal: Math.round(scarto),
      dProt: scartoMacro("proteine", v, per100),
      dFat: scartoMacro("grassi", v, per100),
      dCarb: scartoMacro("carboidrati", v, per100)
    });
  });
  return { categoria, kcal: kcalDaPareggiare, candidati: selezioneVaria(candidati.sort(piuVicino)) };
}

// Applica un candidato alla voce (che viene modificata). Torna la nota persa.
export function applicaSostituzione(catalogo, voce, scelto) {
  const notaPersa = voce.nota;
  voce.nome = formattaNome(scelto.chiave);
  voce.grammi = scelto.grammi;
  voce.per100 = copiaPer100(catalogo.foodMap.get(scelto.chiave));
  const densitaNuova = catalogo.densitaDi.get(scelto.chiave) || null;
  const cucchiaioNuovo = catalogo.cucchiaioDi.get(scelto.chiave) || null;
  delete voce.densita; delete voce.gCucchiaio; delete voce.unita;
  delete voce.quantita; delete voce.ml;
  delete voce.idAlimento; delete voce.codice;
  const idNuovo = catalogo.idCustomDi.get(scelto.chiave);
  if (idNuovo) voce.idAlimento = idNuovo;
  else if (catalogo.codiceDi.has(scelto.chiave)) voce.codice = catalogo.codiceDi.get(scelto.chiave);
  if (densitaNuova) voce.densita = densitaNuova;
  if (cucchiaioNuovo) voce.gCucchiaio = cucchiaioNuovo;
  const misuraNuova = misureDisponibili(densitaNuova, cucchiaioNuovo).includes(scelto.unita)
    ? scelto.unita
    : misuraProposta(voce.grammi, densitaNuova, cucchiaioNuovo);
  if (misuraNuova !== "g") {
    voce.unita = misuraNuova;
    voce.quantita = misuraNuova === scelto.unita && scelto.valore > 0
      ? arrotondaQuantita(scelto.valore)
      : arrotondaQuantita(misuraDaGrammi(voce.grammi, misuraNuova, densitaNuova, cucchiaioNuovo));
  }
  voce.nota = "";
  return notaPersa;
}
