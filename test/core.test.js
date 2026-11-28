// Test del motore di calcolo: i 30 casi della specifica (SPEC sez. 16) più
// qualche controllo di coerenza. Si lanciano con `npm test` (Node 20+).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { calcolaFabbisogno, notaPercGrassi } from "../core/fabbisogno.js";
import { percentualiIntere, formattaNome } from "../core/testo.js";
import { creaCatalogo } from "../core/catalogo.js";
import { grammiDaMisura, misuraDaGrammi, arrotondaQuantita, misuraProposta, scriviQuantitaVoce, leggiUnita } from "../core/misure.js";
import { calcolaVoce, eAlcolico, avvisoCoerenza, normalizzaPer100 } from "../core/nutrienti.js";
import { candidatiSostituzione } from "../core/sostituzioni.js";
import {
  scostamentoPasto, creaDietaVuota, creaRipartizioneTipica, valutaImportazione, leggiArchivio,
  leggiProfilo, spostaPasto, creaGiornata
} from "../core/archivio.js";
import { testoDiGiornata } from "../core/testo-esportato.js";

const foods = JSON.parse(readFileSync(new URL("../foods.json", import.meta.url), "utf8"));
const catalogo = creaCatalogo(foods, []);
const profilo = (x) => ({ sesso: "M", eta: "30", peso: "70", altezza: "175", attivita: "Moderato", correzione: "-500", gPerKg: "", percGrassi: "", ...x });
const voceDa = (chiave, grammi) => {
  const a = catalogo.alimento(chiave);
  return { nome: a.nome, grammi, nota: "", per100: { ...a.per100 }, ...(a.densita ? { densita: a.densita } : {}), ...(a.gCucchiaio ? { gCucchiaio: a.gCucchiaio } : {}), ...(a.codice ? { codice: a.codice } : {}) };
};

test("1 · fabbisogno di riferimento", () => {
  const r = calcolaFabbisogno(profilo());
  assert.equal(r.bmr, 1649);
  assert.equal(r.tdee, 2556);
  assert.equal(r.obiettivo, 2056);
  assert.equal(r.proteine, 98);
  assert.equal(r.grassi, 62);
  assert.equal(r.carboidrati, 277);
  assert.deepEqual([r.quotaProteine, r.quotaGrassi, r.quotaCarboidrati], [19, 27, 54]);
});

test("2 · minorenne: nessun calcolo", () => {
  const r = calcolaFabbisogno(profilo({ eta: "16" }));
  assert.equal(r.minorenne, true);
  assert.equal(r.obiettivo, undefined);
});

test("3 · peso fuori scala", () => {
  const r = calcolaFabbisogno(profilo({ peso: "20" }));
  assert.ok(r.fuoriScala.some(t => t.includes("peso fra 25 e 300 kg")));
});

test("4 · % grassi 60 riportata a 45", () => {
  const p = profilo({ percGrassi: "60" });
  assert.equal(calcolaFabbisogno(p).percGrassi, 45);
  assert.match(notaPercGrassi(p), /Valore riportato a 45%/);
});

test("5-6 · percentuali intere", () => {
  assert.deepEqual(percentualiIntere([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(percentualiIntere([0, 0]), [0, 0]);
});

test("7-9 · formattazione dei nomi", () => {
  assert.equal(formattaNome("AGLIO, fresco"), "Aglio (fresco)");
  assert.equal(formattaNome("VINO ROSSO (13,5 %vol)"), "Vino rosso (13,5 %vol)");
  assert.equal(formattaNome("POLLO,, INTERO"), "Pollo (intero)");
});

test("10 · «mele» trova la mela (radice)", () => {
  assert.ok(catalogo.cerca("mele").includes("MELA"));
});

test("11 · «zuchine» trova le zucchine (refuso)", () => {
  assert.ok(catalogo.cerca("zuchine").includes("ZUCCHINE"));
});

test("12 · parole in qualunque ordine", () => {
  const a = new Set(catalogo.cerca("petto di pollo"));
  const b = new Set(catalogo.cerca("pollo petto"));
  assert.deepEqual([...a].sort(), [...b].sort());
  assert.ok(a.has("POLLO, PETTO, senza pelle"));
});

test("13 · olio: cucchiaio e cucchiaino", () => {
  assert.equal(Math.round(grammiDaMisura(1, "cucchiaio", 0.91, null) * 100) / 100, 13.65);
  assert.equal(Math.round(grammiDaMisura(1, "cucchiaino", 0.91, null) * 100) / 100, 4.55);
});

test("14 · solido con 9 g a cucchiaio: un cucchiaino è 3 g", () => {
  assert.equal(grammiDaMisura(1, "cucchiaino", null, 9), 3);
});

test("15 · 150 ml in bicchieri", () => {
  assert.equal(arrotondaQuantita(misuraDaGrammi(grammiDaMisura(150, "ml", 1, null), "bicchiere", 1, null)), 0.75);
});

test("16 · cucchiaio → bicchieri → cucchiai senza slittare (dal peso di partenza)", () => {
  const d = 0.91;
  const grammi = grammiDaMisura(1, "cucchiaio", d, null);
  const bicchieri = arrotondaQuantita(misuraDaGrammi(grammi, "bicchiere", d, null));
  // Ripartendo dal numero arrotondato si slitterebbe:
  assert.notEqual(arrotondaQuantita(misuraDaGrammi(grammiDaMisura(bicchieri, "bicchiere", d, null), "cucchiaio", d, null)), 1);
  // L'interfaccia riparte dal peso messo da parte, non da 0,07:
  assert.equal(arrotondaQuantita(misuraDaGrammi(grammi, "cucchiaio", d, null)), 1);
});

test("17 · i grammi si arrotondano prima dei macro", () => {
  const v = calcolaVoce({ kcal: 350, proteine: 0, grassi: 0, carboidrati: 0 }, 80.4);
  assert.equal(v.grammi, 80);
  assert.equal(v.kcal, 280);
});

test("18-19 · alcol", () => {
  assert.equal(eAlcolico({ kcal: 238, proteine: 0, grassi: 0, carboidrati: 0 }), true);
  assert.equal(eAlcolico(normalizzaPer100(foods.find(f => f.nome.startsWith("BIRRA ANALCOLICA")))), false);
});

test("20-21 · avviso di coerenza nel modulo", () => {
  assert.match(avvisoCoerenza({ kcal: 150, proteine: 3, grassi: 3.8, carboidrati: 11.4 }), /Dichiari 150 kcal.*ne spiegano 91,8/);
  assert.match(avvisoCoerenza({ kcal: 0, proteine: 5, grassi: 0, carboidrati: 0 }), /calorie dichiarate sono 0/);
  assert.equal(avvisoCoerenza({ kcal: 100, proteine: 10, grassi: 4, carboidrati: 6 }), "");
});

test("22 · brodo da 7 kcal: nessuna proposta con scarto oltre 2 kcal", () => {
  const brodo = foods.find(f => /^BRODO/.test(f.nome) && f.kcal > 0);
  assert.ok(brodo, "nella tabella c'è un brodo");
  const voce = voceDa(brodo.nome, Math.round(7 * 100 / brodo.kcal));
  const { candidati, kcal } = candidatiSostituzione(catalogo, voce);
  assert.ok(candidati.every(c => Math.abs(c.valori.kcal - kcal) <= Math.max(2, kcal * 0.08)));
});

test("23 · al posto di un succo nessun alcolico", () => {
  const succo = foods.find(f => /^SUCCO/.test(f.nome) && f.densita);
  const { candidati } = candidatiSostituzione(catalogo, voceDa(succo.nome, 200));
  assert.ok(candidati.length > 0);
  assert.ok(candidati.every(c => !eAlcolico(catalogo.foodMap.get(c.chiave))));
});

test("24 · oltre quattro cucchiai la proposta torna ai grammi", () => {
  assert.equal(misuraProposta(18 * 5, null, 18), "g");
  assert.equal(misuraProposta(18 * 2, null, 18), "cucchiaio");
});

test("25-26 · scostamento del pasto", () => {
  const dieta = { ...creaDietaVuota("D", "verde"), obiettivo: 400, ripartizione: { ...creaRipartizioneTipica(), Pranzo: 100 } };
  // Esattamente il 15% (460 su 400) è ancora «in linea», come nella versione
  // storica: la soglia è «oltre il 15%».
  assert.equal(scostamentoPasto(dieta, "Pranzo", 460).testo, "in linea (400)");
  assert.equal(scostamentoPasto(dieta, "Pranzo", 461).testo, "+61 su 400");
  assert.equal(scostamentoPasto(dieta, "Pranzo", 300).testo, "−100 su 400");
  assert.equal(scostamentoPasto(dieta, "Pranzo", 430).testo, "in linea (400)");
});

test("27 · import di 15 diete: se ne caricano 10, e lo si dice", () => {
  const diete = Array.from({ length: 15 }, (_, i) => creaDietaVuota(`D${i}`, "verde"));
  const r = valutaImportazione({ formato: "calcolo-rapido", versione: 1, archivio: { diete, dietaAttiva: 0 } }, 0);
  assert.equal(r.domanda, "Caricare 10 diete dal file?");
  assert.equal(r.archivio.diete.length, 10);
  assert.ok(r.avvisi.some(a => a.includes("15 diete")));
});

test("28 · __proto__ nel profilo salvato non inquina il prototipo", () => {
  const salvato = JSON.parse('{"sesso":"F","__proto__":{"inquinato":true}}');
  const p = leggiProfilo(salvato);
  assert.equal(p.inquinato, undefined);
  assert.equal({}.inquinato, undefined);
});

test("29 · attività «constructor» trattata come Moderato", () => {
  const r = calcolaFabbisogno(profilo({ attivita: "constructor" }));
  assert.equal(r.fattore, 1.55);
  assert.ok(Number.isFinite(r.obiettivo));
});

test("30 · quantità in linea: 0 e vuoto non si scrivono", () => {
  const voce = { grammi: 100, per100: { kcal: 100, proteine: 0, grassi: 0, carboidrati: 0 } };
  assert.equal(scriviQuantitaVoce(voce, 0), false);
  assert.equal(scriviQuantitaVoce(voce, NaN), false);
  assert.equal(scriviQuantitaVoce(voce, 6000), false);
  assert.equal(voce.grammi, 100);
  assert.equal(scriviQuantitaVoce(voce, 0.4), true);
  assert.equal(voce.grammi, 1);
});

// ---------- Controlli in più ----------

test("lettura: unità «constructor» scartata, «ml» legacy recuperato", () => {
  assert.deepEqual(leggiUnita({ unita: "constructor", quantita: 1 }), {});
  assert.deepEqual(leggiUnita({ unita: "ml", ml: 200, densita: 1.03 }), { densita: 1.03, unita: "ml", quantita: 200 });
});

test("lettura: stato a dieta singola e a giornata singola migrano", () => {
  const a = leggiArchivio({ obiettivo: 1800, giornata: { Pranzo: [{ nome: "X", grammi: 50, per100: { kcal: 100, proteine: 1, grassi: 1, carboidrati: 1 } }] } });
  assert.equal(a.diete.length, 1);
  assert.equal(a.diete[0].obiettivo, 1800);
  assert.equal(a.diete[0].giornate[0].nome, "Giorno 1");
  assert.equal(a.diete[0].giornate[0].pasti.Pranzo.length, 1);
});

// Le due interfacce scrivono nella stessa memoria: un archivio salvato dalla
// versione classica deve passare dalla nuova senza perdere né cambiare niente.
test("compatibilità: un archivio della versione classica resta identico", () => {
  const classico = {
    diete: [{
      nome: "M.R.", colore: "blu", obiettivo: 1800, obiettivoProteine: 95, obiettivoGrassi: 60.5, obiettivoCarboidrati: 220,
      ripartizione: { "Colazione": 20, "Spuntino mattina": 5, "Pranzo": 35, "Merenda": 10, "Cena": 25, "Spuntino serale": 5 },
      giornate: [{ nome: "Lunedì", pasti: {
        "Colazione": [{ nome: "Latte di vacca (parzialmente scremato uht)", grammi: 206, nota: "tiepido", per100: { kcal: 46, proteine: 3.5, grassi: 1.6, carboidrati: 5 }, densita: 1.03, unita: "bicchiere", quantita: 1, codice: 123 }],
        "Spuntino mattina": [], "Pranzo": [{ nome: "Parmigiano", grammi: 10, nota: "", per100: { kcal: 387, proteine: 33.5, grassi: 28.1, carboidrati: 0, assenti: ["carboidrati"] }, gCucchiaio: 5, codice: 8001 }],
        "Merenda": [{ nome: "Pane mio", grammi: 50, nota: "", per100: { kcal: 250, proteine: 8, grassi: 1.5, carboidrati: 48 }, idAlimento: "abc-1" }],
        "Cena": [], "Spuntino serale": [] } },
      { nome: "Martedì", pasti: { "Colazione": [], "Spuntino mattina": [], "Pranzo": [], "Merenda": [], "Cena": [], "Spuntino serale": [] } }],
      attiva: 1,
      profilo: { sesso: "F", eta: "42", peso: "68.5", altezza: "165", attivita: "Leggero", correzione: "-300", gPerKg: "", percGrassi: "" }
    }],
    dietaAttiva: 0
  };
  const letto = leggiArchivio(JSON.parse(JSON.stringify(classico)));
  assert.deepEqual(letto, classico);
  // e rileggere quello che la nuova scrive non cambia nulla
  assert.deepEqual(leggiArchivio(JSON.parse(JSON.stringify(letto))), letto);
});

test("sposta e scambia un pasto", () => {
  const g = creaGiornata("G");
  g.pasti.Pranzo = [{ nome: "A" }]; g.pasti.Cena = [{ nome: "B" }];
  spostaPasto(g, "Pranzo", g, "Cena", "scambia");
  assert.deepEqual([g.pasti.Pranzo[0].nome, g.pasti.Cena[0].nome], ["B", "A"]);
  spostaPasto(g, "Pranzo", g, "Cena", "sposta");
  assert.deepEqual(g.pasti.Pranzo, []);
  assert.deepEqual(g.pasti.Cena.map(v => v.nome), ["A", "B"]);
});

test("testo copiato: totale, macro e nota per difetto", () => {
  const dieta = creaDietaVuota("D", "verde");
  dieta.obiettivo = 1800;
  dieta.giornate[0].pasti.Pranzo = [voceDa("PARMIGIANO", 10)];
  const t = testoDiGiornata(catalogo, dieta, dieta.giornate[0], false);
  assert.match(t, /PRANZO — 39 kcal/);
  assert.match(t, /TOTALE GIORNATA: 39 kcal \(obiettivo 1800 kcal\)/);
  assert.match(t, /Totale per difetto: la tabella non riporta carboidrati \(1 alimento\)/);
});
