// Costanti del motore di calcolo. Sono le stesse della versione storica
// (app.js) e vanno tenute identiche: i salvataggi delle due interfacce stanno
// nella stessa memoria del browser e devono dare gli stessi numeri.

export const PASTI = ["Colazione", "Spuntino mattina", "Pranzo", "Merenda", "Cena", "Spuntino serale"];

export const CHIAVE_STATO = "rapido-stato-v1";
export const CHIAVE_ALIMENTI = "rapido-alimenti-v1";
export const PREFISSO_ILLEGGIBILE = "rapido-illeggibile:";
export const CHIAVE_ULTIMA_COPIA = "rapido-ultima-copia";
export const CHIAVE_TEMA = "calcolo-rapido-tema";

export const FATTORI_ATTIVITA = {
  "Sedentario": 1.2,
  "Leggero": 1.375,
  "Moderato": 1.55,
  "Intenso": 1.725,
  "Molto intenso": 1.9
};

export const G_PER_KG_SUGGERITO = {
  "Sedentario": 1,
  "Leggero": 1.2,
  "Moderato": 1.4,
  "Intenso": 1.6,
  "Molto intenso": 1.8
};

export const ETA_ADULTA = 18;
export const LIMITI_PROFILO = {
  eta:     { nome: "età",     min: ETA_ADULTA, max: 100, unita: "anni" },
  peso:    { nome: "peso",    min: 25,  max: 300, unita: "kg" },
  altezza: { nome: "altezza", min: 120, max: 230, unita: "cm" }
};

export const PERC_GRASSI_SUGGERITA = 27;
export const PERC_GRASSI_MIN = 15;
export const PERC_GRASSI_MAX = 45;

export const KCAL_PER_G = { proteine: 4, grassi: 9, carboidrati: 4 };

export const RIPARTIZIONE_TIPICA = {
  "Colazione": 20,
  "Spuntino mattina": 5,
  "Pranzo": 35,
  "Merenda": 10,
  "Cena": 25,
  "Spuntino serale": 5
};
export const TOLLERANZA_PASTO = 0.15;

export const MAX_NOME_ALIMENTO = 60;
export const MAX_NOTA = 80;
export const MAX_NOME = 40;
export const MAX_GRAMMI_VOCE = 5000;
export const MAX_KCAL_100 = 1000;
export const MAX_MACRO_100 = 120;
export const MAX_VOCI_PASTO = 200;
export const MAX_ALIMENTI_CUSTOM = 2000;
export const MAX_OBIETTIVO_KCAL = 10000;
export const MAX_OBIETTIVO_MACRO = 2000;
export const MAX_BYTE_FILE = 5 * 1024 * 1024;
export const MAX_GIORNATE = 7;
export const MAX_DIETE = 10;
export const MAX_ANNULLA = 20;

export const VALORE_ASSENTE = -2;
export const ETICHETTE_MACRO = { kcal: "calorie", proteine: "proteine", grassi: "grassi", carboidrati: "carboidrati" };

// Gli id finiscono nello stato salvato: non vanno rinominati.
export const COLORI_DIETA = [
  { id: "verde",    nome: "Verde" },
  { id: "blu",      nome: "Blu" },
  { id: "viola",    nome: "Viola" },
  { id: "ambra",    nome: "Ambra" },
  { id: "mattone",  nome: "Mattone" },
  { id: "turchese", nome: "Turchese" },
  { id: "rosa",     nome: "Rosa" },
  { id: "ardesia",  nome: "Ardesia" }
];

// Calorie non spiegate dai macronutrienti (vedi nutrienti.js).
export const SCARTO_ALCOL_PERC = 0.30;
export const SCARTO_ALCOL_KCAL = 10;
export const SCARTO_MODULO_PERC = 0.10;
export const SCARTO_MODULO_KCAL = 5;

// Misure casalinghe.
export const ML_CUCCHIAIO = 15;
export const ML_CUCCHIAINO = 5;
export const ML_BICCHIERE = 200;
export const CUCCHIAINI_PER_CUCCHIAIO = ML_CUCCHIAIO / ML_CUCCHIAINO;
export const MAX_CUCCHIAI_PROPOSTI = 4;
export const MISURE = {
  g:          { uno: "g", molti: "g", passo: 1 },
  ml:         { uno: "ml", molti: "ml", passo: 1 },
  cucchiaio:  { uno: "cucchiaio", molti: "cucchiai", passo: 0.5 },
  cucchiaino: { uno: "cucchiaino", molti: "cucchiaini", passo: 0.5 },
  bicchiere:  { uno: "bicchiere", molti: "bicchieri", passo: 0.5 }
};

// Sostituzioni equivalenti.
export const MAX_SOSTITUZIONI = 15;
export const MAX_GRAMMI_SOSTITUTO = 500;
export const SCARTO_KCAL_MAX = 0.08;
export const SCARTO_KCAL_MIN = 2;
export const GRUPPI_ALIMENTARI = [
  ["Carni di tutti I tipi, frattaglie", "Pesci, crostacei, molluschi", "Uova",
   "Legumi e prodotti della soia", "Formaggi", "Insaccati e salumi"],
  ["Cereali, farine, pasta, crakers", "Tuberi, patate, fecola"],
  ["Brioches, merendine, biscotti", "Dolci, ciocc, zucchero, marmellate"]
];
export const PORZIONI = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  25, 30, 35, 40, 45, 50,
  60, 70, 75, 80, 90, 100, 110, 120, 125, 130, 140, 150, 160, 175, 180, 190, 200,
  220, 250, 280, 300, 320, 350, 400, 450, 500
];

export const VERSIONE_FILE = 1;
export const GIORNI_PROMEMORIA_COPIA = 7;
