// Fonctions pures de rapprochement / classification pour l'import des
// séjours (planning) et des fiches clients (zip). Séparées de la lecture de
// fichiers (xlsx/zip) pour rester testables sans dépendance native.

// Normalise un nom de famille pour permettre un rapprochement fiable malgré
// les variations de saisie ("FAMILLE Dupont", "Dupont - 01/08 au 08/08",
// "DUPONT ", accents, casse...).
export function normalizeFamilyName(raw) {
  if (!raw) return '';
  let s = String(raw)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // accents
    .toUpperCase();

  // Retire les préfixes usuels.
  s = s.replace(/^\s*(FAMILLE|FAMILY|PROP|CARDEX)\s*[:\-]?\s*/i, '');

  // Coupe dès qu'on rencontre un indice de date (chiffre, "DU", "AU",
  // "SEJOUR", nom de mois...) : tout ce qui suit n'est plus le nom.
  const cutMatch = s.match(
    /\b(?:DU|AU|SEJOUR|JANV|FEVR|MARS|AVR|MAI|JUIN|JUIL|AOUT|SEPT|OCT|NOV|DEC)\b|\d/
  );
  if (cutMatch && cutMatch.index > 0) {
    s = s.slice(0, cutMatch.index);
  }

  // Ne garde que lettres, espaces, tirets et apostrophes.
  s = s.replace(/[^A-Z '\-\/]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  // Retire les tirets/slashs isolés laissés en bout de chaîne après la coupe
  // (ex : "BARGIARELLI -" -> "BARGIARELLI").
  s = s.replace(/[\s\-\/]+$/, '').replace(/^[\s\-\/]+/, '');
  return s;
}

// Essaie d'interpréter un âge saisi sous des formes très variées :
// nombre (années), "11m" / "9 mois" / "15 m" (mois), "35 ans", ou du texte
// non exploitable (ex : erreur de saisie comme "M"/"F"/"PROP").
export function parseAgeToken(raw) {
  if (raw === null || raw === undefined || raw === '') return { ok: false };
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return { ok: true, years: raw };
  }
  const s = String(raw).trim().toLowerCase();
  if (!s) return { ok: false };

  const monthsMatch = s.match(/^(\d+(?:[.,]\d+)?)\s*(m|mo|mois)\b/);
  if (monthsMatch) {
    return { ok: true, months: parseFloat(monthsMatch[1].replace(',', '.')) };
  }
  const yearsMatch = s.match(/^(\d+(?:[.,]\d+)?)\s*(a|an|ans|y|yr|yrs)?\b/);
  if (yearsMatch && yearsMatch[1]) {
    return { ok: true, years: parseFloat(yearsMatch[1].replace(',', '.')) };
  }
  return { ok: false };
}

// Seuils par défaut : bébé < 2 ans, enfant 2-17, adulte 18+.
export const DEFAULT_AGE_THRESHOLDS = { babyMaxYears: 2, adultMinYears: 18 };

export function classifyAge(raw, thresholds = DEFAULT_AGE_THRESHOLDS) {
  const parsed = parseAgeToken(raw);
  if (!parsed.ok) return { category: null };

  const years = parsed.years !== undefined ? parsed.years : parsed.months / 12;
  if (years < thresholds.babyMaxYears) return { category: 'bebe' };
  if (years < thresholds.adultMinYears) return { category: 'enfant' };
  return { category: 'adulte' };
}

// Construit le code compact type "1a-2e-1bb" à partir d'un décompte.
export function formatComposition({ adultes = 0, enfants = 0, bebes = 0 }) {
  const parts = [];
  if (adultes) parts.push(`${adultes}a`);
  if (enfants) parts.push(`${enfants}e`);
  if (bebes) parts.push(`${bebes}bb`);
  return parts.length ? parts.join('-') : '0';
}

// Trouve, parmi une liste de séjours { id, chaletNumber, family }, celui dont
// le nom de famille (normalisé) correspond au nom rapproché depuis une fiche
// client. Retourne { stay, ambiguous } — `stay` est null si aucun match ou si
// plusieurs séjours différents partagent ce nom (ambiguïté = à corriger à la
// main).
export function matchFamilyToStay(familyRaw, stays) {
  const normalized = normalizeFamilyName(familyRaw);
  if (!normalized) return { stay: null, ambiguous: false, normalized };

  const matches = stays.filter((s) => normalizeFamilyName(s.family) === normalized);
  if (matches.length === 1) return { stay: matches[0], ambiguous: false, normalized };
  if (matches.length > 1) return { stay: null, ambiguous: true, normalized };
  return { stay: null, ambiguous: false, normalized };
}
