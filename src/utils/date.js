// Petits utilitaires de date, sans dépendance externe.

export function todayKey() {
  const d = new Date();
  return dateToKey(d);
}

export function dateToKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatKeyForDisplay(key) {
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}
