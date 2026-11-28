// Stima del fabbisogno con Mifflin-St Jeor, livello di attività e
// correzione; macro suggeriti (proteine g/kg, grassi % kcal, carboidrati il
// resto).

import {
  FATTORI_ATTIVITA, G_PER_KG_SUGGERITO, ETA_ADULTA, LIMITI_PROFILO,
  PERC_GRASSI_SUGGERITA, PERC_GRASSI_MIN, PERC_GRASSI_MAX, KCAL_PER_G
} from "./costanti.js";
import { numeroProfilo } from "./numeri.js";
import { attivitaValida } from "./archivio.js";
import { ripartizioneMacro } from "./nutrienti.js";

export function gPerKgSuggerito(attivita) {
  return G_PER_KG_SUGGERITO[attivitaValida(attivita)];
}

export function gPerKgEffettivo(p) {
  const digitato = parseFloat(String(p.gPerKg).replace(",", "."));
  if (digitato > 0) return digitato;
  return gPerKgSuggerito(p.attivita);
}

export function percGrassiEffettiva(p) {
  const digitata = parseFloat(String(p.percGrassi).replace(",", "."));
  if (!(digitata > 0)) return PERC_GRASSI_SUGGERITA;
  return Math.min(PERC_GRASSI_MAX, Math.max(PERC_GRASSI_MIN, digitata));
}

// Torna { mancanti, fuoriScala, minorenne } se la stima non si può fare,
// altrimenti tutti i passaggi del calcolo.
export function calcolaFabbisogno(p) {
  const eta = numeroProfilo(p.eta);
  const peso = numeroProfilo(p.peso);
  const altezza = numeroProfilo(p.altezza);
  const mancanti = [];
  const fuoriScala = [];
  let minorenne = false;
  if (!p.sesso) mancanti.push("sesso");
  Object.keys(LIMITI_PROFILO).forEach(campo => {
    const limite = LIMITI_PROFILO[campo];
    const valore = numeroProfilo(p[campo]);
    if (String(p[campo] == null ? "" : p[campo]).trim() === "" || !isFinite(valore)) {
      mancanti.push(limite.nome);
    } else if (campo === "eta" && valore > 0 && valore < ETA_ADULTA) {
      minorenne = true;
    } else if (valore < limite.min || valore > limite.max) {
      fuoriScala.push(`${limite.nome} fra ${limite.min} e ${limite.max} ${limite.unita}`);
    }
  });
  if (mancanti.length || fuoriScala.length || minorenne) return { mancanti, fuoriScala, minorenne };

  const costante = p.sesso === "M" ? 5 : -161;
  const bmr = Math.round(10 * peso + 6.25 * altezza - 5 * eta + costante);
  if (!(bmr > 0)) return { mancanti: [], fuoriScala: ["valori di peso, altezza ed età compatibili fra loro"], minorenne: false };
  const attivita = attivitaValida(p.attivita);
  const fattore = FATTORI_ATTIVITA[attivita];
  const tdee = Math.round(bmr * fattore);
  const correzione = Math.round(Number(String(p.correzione).replace(",", ".").replace("−", "-")) || 0);
  const obiettivo = Math.max(0, tdee + correzione);

  const gPerKg = gPerKgEffettivo(p);
  const proteine = Math.round(peso * gPerKg);
  const percGrassi = percGrassiEffettiva(p);
  const grassi = Math.round((obiettivo * percGrassi / 100) / KCAL_PER_G.grassi);
  const kcalResidue = obiettivo - proteine * KCAL_PER_G.proteine - grassi * KCAL_PER_G.grassi;
  const carboidrati = Math.max(0, Math.round(kcalResidue / KCAL_PER_G.carboidrati));
  const ripartizioneImpossibile = kcalResidue < 0;

  const quota = (grammi, kcalG) => obiettivo > 0 ? Math.round(((grammi * kcalG) / obiettivo) * 100) : 0;
  const quote = ripartizioneImpossibile || obiettivo <= 0
    ? { prot: quota(proteine, KCAL_PER_G.proteine), fat: quota(grassi, KCAL_PER_G.grassi), carb: quota(carboidrati, KCAL_PER_G.carboidrati) }
    : ripartizioneMacro({ proteine, grassi, carboidrati });

  return {
    bmr, attivita, fattore, tdee, correzione, obiettivo, peso,
    gPerKg, proteine, quotaProteine: quote.prot,
    percGrassi, grassi, quotaGrassi: quote.fat,
    carboidrati, quotaCarboidrati: quote.carb,
    ripartizioneImpossibile
  };
}

// Note sotto i campi g/kg e % grassi.
export function notaGkg(p) {
  const suggerito = String(gPerKgSuggerito(p.attivita)).replace(".", ",");
  const digitato = parseFloat(String(p.gPerKg).replace(",", "."));
  const base = "Riferimenti: 0,8–1 g/kg adulto sedentario · 1,2–1,6 attivo · 1,6–2,2 sportivo.";
  return digitato > 0 ? base : `Vuoto: usiamo ${suggerito} g/kg, il valore tipico per il livello di attività scelto. ${base}`;
}

export function notaPercGrassi(p) {
  const digitata = parseFloat(String(p.percGrassi).replace(",", "."));
  const usata = percGrassiEffettiva(p);
  const base = "Riferimento LARN: 20–35% delle calorie. I carboidrati sono la parte che resta.";
  if (!(digitata > 0)) return `Vuoto: usiamo ${PERC_GRASSI_SUGGERITA}%. ${base}`;
  if (digitata !== usata) return `Valore riportato a ${usata}%: sono ammesse quote fra ${PERC_GRASSI_MIN}% e ${PERC_GRASSI_MAX}%. ${base}`;
  return base;
}
