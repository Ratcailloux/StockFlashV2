// Utilitaires de navigation par jour pour l'écran Chalet présent. Tout est
// calculé en UTC pour éviter les décalages de fuseau horaire (une clé
// "AAAA-MM-JJ" représente un jour calendaire, pas un instant précis).

function toDateKeyUTC(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateKey, delta) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + delta);
  return toDateKeyUTC(date);
}

const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export function formatLongDate(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const weekday = WEEKDAYS[date.getUTCDay()];
  return `${weekday} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export function jsDateToKey(jsDate) {
  return toDateKeyUTC(
    new Date(Date.UTC(jsDate.getFullYear(), jsDate.getMonth(), jsDate.getDate()))
  );
}

export function keyToJsDate(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}
