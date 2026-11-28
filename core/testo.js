// Formattazione di numeri e nomi, all'italiana.

export function round1(n) { return Math.round(n * 10) / 10; }

// Un decimale da mostrare, all'italiana: "3,4 g". Senza separatore delle migliaia.
export function dec(n) { return round1(n).toLocaleString("it-IT", { useGrouping: false }); }

export function arrotonda(n) { return Math.round(n); }

// Numeri all'italiana, senza decimali inutili: 250 ml, non "250,0 ml".
export function fmtNumero(n) { return Number(n).toLocaleString("it-IT"); }

export function segno(n) { return n > 0 ? `+${fmtNumero(n)}` : fmtNumero(n); }

export function escapeHtml(testo) {
  return String(testo)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Minuscolo e senza accenti: "però" e "pero" devono corrispondere.
export function normalizzaTesto(s) {
  return (s == null ? "" : String(s)).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

const NOMI_PROPRI = new Set(["bruxelles", "witloof", "iceberg", "cheddar", "grana", "parmigiano", "gouda", "brie", "emmental", "camembert", "philadelphia", "gorgonzola"]);

function sentenceCase(str) {
  return str.trim().split(/\s+/).map((p, i) => {
    const w = p.toLowerCase();
    if (NOMI_PROPRI.has(w) || i === 0) return w.charAt(0).toUpperCase() + w.slice(1);
    return w;
  }).join(" ");
}

// La virgola che separa la coda sta sempre fuori dalle parentesi: in
// «VINO ROSSO (13,5 %vol)» quella dentro è un separatore decimale.
function primaVirgolaDiCoda(nome) {
  let dentro = 0;
  for (let i = 0; i < nome.length; i++) {
    const c = nome[i];
    if (c === "(") dentro++;
    else if (c === ")") dentro = Math.max(0, dentro - 1);
    else if (c === "," && dentro === 0) return i;
  }
  return -1;
}

// "AGLIO, fresco" → "Aglio (fresco)". La virgola iniziale doppia
// ("POLLO,, INTERO") si toglie.
export function formattaNome(nome) {
  if (!nome) return nome;
  const i = primaVirgolaDiCoda(nome);
  const main = i >= 0 ? nome.slice(0, i) : nome;
  const qual = i >= 0 ? nome.slice(i + 1).replace(/^[\s,]+/, "").trim() : "";
  const mainFmt = sentenceCase(main);
  return qual ? `${mainFmt} (${qual.toLowerCase()})` : mainFmt;
}

// Percentuali intere che sommano 100 (metodo dei resti più grandi), o tutti
// zeri se la somma è zero.
export function percentualiIntere(valori) {
  const somma = valori.reduce((s, v) => s + v, 0);
  if (somma <= 0) return valori.map(() => 0);
  const esatte = valori.map(v => (v / somma) * 100);
  const intere = esatte.map(Math.floor);
  let resto = 100 - intere.reduce((s, v) => s + v, 0);
  valori.map((_, i) => i)
    .sort((i, j) => (esatte[j] - intere[j]) - (esatte[i] - intere[i]))
    .forEach(i => { if (resto > 0) { intere[i]++; resto--; } });
  return intere;
}

// "il vino", "il vino e la birra", "il vino, la birra e altri 2"
export function elencoNomi(nomi) {
  if (nomi.length <= 2) return nomi.join(" e ");
  if (nomi.length === 3) return `${nomi[0]}, ${nomi[1]} e ${nomi[2]}`;
  return `${nomi.slice(0, 2).join(", ")} e altri ${nomi.length - 2}`;
}
