// Lettura difensiva dei numeri che arrivano da un salvataggio o da un campo.

// Un numero finito e positivo, al massimo `tetto`; tutto il resto è 0.
export function numeroLimitato(v, tetto) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(n, tetto) : 0;
}

// "70,5" e "70.5" sono lo stesso peso.
export function numeroProfilo(v) {
  return Number(String(v == null ? "" : v).trim().replace(",", "."));
}

// I campi del profilo conservano quello che è stato battuto: stringhe, ma solo
// se rileggono un numero, e con il punto.
export function numeroDaCampo(v) {
  if (typeof v === "number") return isFinite(v) ? String(v) : "";
  if (typeof v !== "string") return "";
  const pulito = v.trim().slice(0, 12).replace(",", ".");
  if (!pulito || isNaN(parseFloat(pulito))) return "";
  return pulito;
}
