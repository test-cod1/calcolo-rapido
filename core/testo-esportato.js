// Il testo da incollare (Word, cartella clinica): pasto, giornata, tutte le
// giornate con media. Stesse frasi su dati mancanti e alcol dello schermo.

import { PASTI } from "./costanti.js";
import { arrotonda, dec, elencoNomi } from "./testo.js";
import { totaliVoci, totaliDi, ripartizioneMacro, vociDi, testoAssenti, mediaGiornate } from "./nutrienti.js";
import { testoQuantitaVoce } from "./misure.js";
import { obiettivoPasto } from "./archivio.js";

export function testoPasto(dieta, pasto, pasti) {
  const voci = pasti[pasto];
  if (!voci || !voci.length) return "";
  const t = totaliVoci(voci);
  const righe = voci.map(voce => `- ${voce.nome}: ${testoQuantitaVoce(voce)}${voce.nota ? ` (${voce.nota})` : ""}`);
  const meta = obiettivoPasto(dieta, pasto);
  const kcalPasto = meta ? `${arrotonda(t.kcal)} / ${arrotonda(meta)} kcal` : `${arrotonda(t.kcal)} kcal`;
  return `${pasto.toUpperCase()} — ${kcalPasto}\n${righe.join("\n")}`;
}

export function rigaMacroTesto(dieta, t) {
  const macro = ripartizioneMacro(t);
  const conMeta = (valore, meta) => meta > 0 ? `${dec(valore)}/${dec(meta)} g` : `${dec(valore)} g`;
  return `Proteine ${conMeta(t.proteine, dieta.obiettivoProteine)} (${macro.prot}%)` +
    ` · Grassi ${conMeta(t.grassi, dieta.obiettivoGrassi)} (${macro.fat}%)` +
    ` · Carboidrati ${conMeta(t.carboidrati, dieta.obiettivoCarboidrati)} (${macro.carb}%)`;
}

export function noteTesto(catalogo, voci, kcalTotali) {
  const note = [];
  const alcol = catalogo.kcalNonSpiegate(voci).alcol;
  if (alcol.kcal >= 1) {
    note.push(`${arrotonda(alcol.kcal)} kcal su ${arrotonda(kcalTotali)} vengono dall'alcol (${elencoNomi(alcol.nomi)}): le percentuali riguardano solo proteine, grassi e carboidrati.`);
  }
  const difetto = testoAssenti(voci);
  if (difetto) note.push(difetto);
  return note.length ? `\n${note.join("\n")}` : "";
}

export function testoDiGiornata(catalogo, dieta, giornata, conNome) {
  const blocchi = PASTI.map(p => testoPasto(dieta, p, giornata.pasti)).filter(Boolean);
  if (!blocchi.length) return "";
  const t = totaliDi(giornata.pasti);
  const obiettivo = dieta.obiettivo > 0 ? ` (obiettivo ${arrotonda(dieta.obiettivo)} kcal)` : "";
  const intestazione = conNome ? `${giornata.nome.toUpperCase()}\n\n` : "";
  return intestazione + blocchi.join("\n\n") +
    `\n\nTOTALE GIORNATA: ${arrotonda(t.kcal)} kcal${obiettivo}` +
    `\n${rigaMacroTesto(dieta, t)}` +
    noteTesto(catalogo, vociDi(giornata.pasti), t.kcal);
}

function conIntestazioneDieta(archivio, dieta, testo) {
  if (!testo || archivio.diete.length <= 1) return testo;
  return `DIETA: ${dieta.nome.toUpperCase()}\n${"═".repeat(28)}\n\n${testo}`;
}

export function testoGiornata(catalogo, archivio, dieta) {
  return conIntestazioneDieta(archivio, dieta,
    testoDiGiornata(catalogo, dieta, dieta.giornate[dieta.attiva], dieta.giornate.length > 1));
}

export function testoTutteLeGiornate(catalogo, archivio, dieta) {
  const blocchi = dieta.giornate.map(g => testoDiGiornata(catalogo, dieta, g, true)).filter(Boolean);
  if (!blocchi.length) return "";
  const riepilogo = mediaGiornate(dieta.giornate);
  let coda = "";
  if (riepilogo && riepilogo.numero > 1) {
    coda = `\n\n${"─".repeat(28)}\nRIEPILOGO — ${riepilogo.numero} giornate` +
      `\nMedia giornaliera: ${arrotonda(riepilogo.media.kcal)} kcal` +
      `\n${rigaMacroTesto(dieta, riepilogo.media)}` +
      (testoAssenti(dieta.giornate.flatMap(g => vociDi(g.pasti))) ? "\nMedia per difetto: in qualche giornata mancano dei dati (vedi sopra)." : "");
  }
  return conIntestazioneDieta(archivio, dieta, blocchi.join(`\n\n${"─".repeat(28)}\n\n`) + coda);
}
