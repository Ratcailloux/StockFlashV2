import * as XLSX from 'xlsx';
import { classifyAge } from './chaletParsing';
import { DEFAULT_CHALET_CATALOG } from '../data/chaletCatalog';

const CHALET_IDS = new Set(DEFAULT_CHALET_CATALOG.map((c) => c.id));

// Normalise un numéro de chalet saisi sous des formes très diverses
// ("01.03", "C1803", "C02.05", "C04-02"...) vers le format "NN-NN" utilisé
// par le catalogue. Ne vérifie PAS que le chalet existe (voir isKnownChalet).
export function normalizeChaletNumber(raw) {
  if (!raw) return { ok: false };
  const digits = String(raw).replace(/[^0-9]/g, '');
  if (digits.length !== 4) return { ok: false };
  return { ok: true, id: `${digits.slice(0, 2)}-${digits.slice(2)}` };
}

export function isKnownChalet(id) {
  return CHALET_IDS.has(id);
}

// Convertit une valeur de cellule Excel (Date JS, numéro de série Excel, ou
// texte "jj/mm/aaaa") en clé "AAAA-MM-JJ". Renvoie null si non interprétable
// (pas d'année fournie, format inconnu...).
export function parseSheetDate(raw) {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return toDateKey(raw);
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    // Numéro de série Excel (jours depuis 1899-12-30).
    const epoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(epoch.getTime() + raw * 86400000);
    if (!Number.isNaN(d.getTime())) return toDateKey(d);
  }
  const s = String(raw).trim();
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (m) {
    const [, dd, mm, yyRaw] = m;
    const yyyy = yyRaw.length === 2 ? Number(yyRaw) + 2000 : Number(yyRaw);
    const d = new Date(Date.UTC(yyyy, Number(mm) - 1, Number(dd)));
    if (!Number.isNaN(d.getTime())) return toDateKey(d);
  }
  return null;
}

function toDateKey(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Lit la feuille "Fiche Client" d'un classeur (fiche individuelle d'une
// famille) et en extrait la composition (adultes/enfants/bébés) à partir de
// la ligne des âges. Renvoie un résultat toujours exploitable, avec un
// indicateur d'erreur si quelque chose n'a pas pu être lu correctement.
export function readCardexEntry(workbook, fileName = '') {
  const sheet = workbook.Sheets['Fiche Client'];
  if (!sheet) {
    return {
      fileName,
      familyRaw: null,
      chaletRaw: null,
      adultes: 0,
      enfants: 0,
      bebes: 0,
      hasError: true,
      errorReasons: ["Pas d'onglet \"Fiche Client\" dans ce fichier"],
    };
  }

  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: true });
  const familyRaw = rows[0]?.[0] ?? null;
  const chaletRaw = rows[1]?.[0] ?? null;
  const ageRow = rows[6] || []; // ligne 7 (index 6) = "Age"

  let adultes = 0;
  let enfants = 0;
  let bebes = 0;
  const errorReasons = [];
  let occupantsFound = 0;

  for (let col = 1; col <= 7; col += 1) {
    const cell = ageRow[col];
    if (cell === null || cell === undefined || cell === '') continue;
    occupantsFound += 1;
    const { category } = classifyAge(cell);
    if (category === 'adulte') adultes += 1;
    else if (category === 'enfant') enfants += 1;
    else if (category === 'bebe') bebes += 1;
    else errorReasons.push(`Âge non reconnu : "${cell}"`);
  }

  if (occupantsFound === 0) {
    errorReasons.push('Aucun âge trouvé sur la fiche');
  }
  if (!familyRaw) {
    errorReasons.push('Nom de famille introuvable (case A1 vide)');
  }

  return {
    fileName,
    familyRaw,
    chaletRaw,
    adultes,
    enfants,
    bebes,
    hasError: errorReasons.length > 0,
    errorReasons,
  };
}

function addDaysToKey(dateKey, delta) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return toDateKey(new Date(Date.UTC(y, m - 1, d + delta)));
}

// Interprète une cellule d'en-tête de date au format "jj/mm" (sans année).
function parseDayMonth(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { day, month };
}

// Une feuille "jj/mm" ne porte pas l'année : on choisit celle qui rapproche
// le plus la date de la date de référence (aujourd'hui, par défaut), pour
// gérer les plannings à cheval sur un changement d'année.
function resolveYear({ day, month }, referenceDate) {
  const refYear = referenceDate.getUTCFullYear();
  let best = refYear;
  let bestDiff = Infinity;
  [refYear - 1, refYear, refYear + 1].forEach((y) => {
    const d = new Date(Date.UTC(y, month - 1, day));
    const diff = Math.abs(d.getTime() - referenceDate.getTime());
    if (diff < bestDiff) {
      bestDiff = diff;
      best = y;
    }
  });
  return best;
}

// Lit un planning au format "grille" : une ligne par chalet (colonnes N° /
// TYPE / PROPRIETAIRE), puis une colonne par jour (cellules fusionnées =
// durée du séjour, nom de famille écrit dans la cellule de gauche de la
// fusion). C'est le format réel utilisé par les fichiers "AFFECTATION
// CHALETS" du gestionnaire. Renvoie null si la feuille ne correspond pas à
// ce format (pour laisser la main au format "colonnes" ci-dessous).
export function parseChaletGridSheet(sheet, { referenceDate = new Date() } = {}) {
  if (!sheet) return null;
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
  if (!rows.length) return null;

  const headerRowIndex = rows.findIndex((row) => /^n[°o]$/i.test(String(row[0] || '').trim()));
  if (headerRowIndex === -1) return null;

  const dateRow = rows[headerRowIndex + 1];
  if (!dateRow) return null;

  // Colonnes de dates : reconstruites en séquence (jour +1 par colonne) à
  // partir de la 1ère date lisible, pour éviter toute ambiguïté d'année sur
  // les libellés suivants.
  const colToDateKey = new Map();
  let prevKey = null;
  for (let col = 3; col < dateRow.length; col += 1) {
    const parsed = parseDayMonth(dateRow[col]);
    if (!parsed) continue;
    let dateKey;
    if (!prevKey) {
      const year = resolveYear(parsed, referenceDate);
      dateKey = toDateKey(new Date(Date.UTC(year, parsed.month - 1, parsed.day)));
    } else {
      dateKey = addDaysToKey(prevKey, 1);
    }
    colToDateKey.set(col, dateKey);
    prevKey = dateKey;
  }
  if (!colToDateKey.size) return null;
  const lastDateCol = Math.max(...colToDateKey.keys());

  const mergesByRow = new Map();
  (sheet['!merges'] || []).forEach((m) => {
    if (m.s.r !== m.e.r || m.s.c < 3) return; // pas de fusions verticales attendues ici
    if (!mergesByRow.has(m.s.r)) mergesByRow.set(m.s.r, []);
    mergesByRow.get(m.s.r).push(m);
  });

  const stays = [];
  for (let r = headerRowIndex + 2; r < rows.length; r += 1) {
    const row = rows[r];
    const chaletParsed = normalizeChaletNumber(row[0]);
    if (!chaletParsed.ok) continue; // ligne vide, séparateur ou légende

    const rowMerges = mergesByRow.get(r) || [];
    const handledCols = new Set(rowMerges.map((m) => m.s.c));
    const occupancies = rowMerges.map((m) => ({ startCol: m.s.c, endCol: m.e.c }));
    for (let c = 3; c <= lastDateCol; c += 1) {
      if (handledCols.has(c)) continue;
      const value = row[c];
      if (value === '' || value === null || value === undefined) continue;
      occupancies.push({ startCol: c, endCol: c }); // séjour d'une seule nuit
    }

    occupancies
      .sort((a, b) => a.startCol - b.startCol)
      .forEach((occ, idx) => {
        const family = row[occ.startCol];
        if (!family || !String(family).trim()) return;
        const arrival = colToDateKey.get(occ.startCol) || null;
        const lastNightKey = colToDateKey.get(occ.endCol);
        const departure = lastNightKey ? addDaysToKey(lastNightKey, 1) : null;

        const errorReasons = [];
        if (!isKnownChalet(chaletParsed.id))
          errorReasons.push(`Chalet "${chaletParsed.id}" inconnu au catalogue`);
        if (!arrival || !departure) errorReasons.push('Dates de séjour illisibles sur le planning');

        stays.push({
          id: `planning-grid-${r}-${occ.startCol}-${idx}`,
          chaletNumber: chaletParsed.id,
          family: String(family).trim(),
          arrival,
          departure,
          adultes: 0,
          enfants: 0,
          bebes: 0,
          compositionStatus: 'unknown',
          source: 'import',
          hasError: errorReasons.length > 0,
          errorReasons,
        });
      });
  }

  return stays;
}

// Lit une feuille de planning (chalet / famille / arrivée / départ) en
// acceptant des intitulés de colonnes variés. Renvoie une liste de séjours ;
// chaque séjour indique s'il a pu être lu correctement (dates valides,
// chalet reconnu dans le catalogue).
export function readPlanningWorkbook(workbook, sheetName, options) {
  const targetSheetName = sheetName || workbook.SheetNames[0];
  const sheet = workbook.Sheets[targetSheetName];
  if (!sheet) return [];

  const gridStays = parseChaletGridSheet(sheet, options);
  if (gridStays) return gridStays;

  const rows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: true });
  if (!rows.length) return [];

  const headerKeys = Object.keys(rows[0]);
  const chaletKey = headerKeys.find((k) => /chalet|n[°o]/i.test(k));
  const familyKey = headerKeys.find((k) => /famille|nom|client/i.test(k));
  const arrivalKey = headerKeys.find((k) => /arriv/i.test(k));
  const departureKey = headerKeys.find((k) => /d[ée]part/i.test(k));

  return rows
    .map((row, index) => {
      const chaletRaw = chaletKey ? row[chaletKey] : null;
      const family = familyKey ? row[familyKey] : null;
      const arrivalRaw = arrivalKey ? row[arrivalKey] : null;
      const departureRaw = departureKey ? row[departureKey] : null;

      const chaletParsed = normalizeChaletNumber(chaletRaw);
      const arrival = parseSheetDate(arrivalRaw);
      const departure = parseSheetDate(departureRaw);

      const errorReasons = [];
      if (!chaletParsed.ok) errorReasons.push(`Numéro de chalet illisible : "${chaletRaw}"`);
      else if (!isKnownChalet(chaletParsed.id))
        errorReasons.push(`Chalet "${chaletParsed.id}" inconnu au catalogue`);
      if (!family) errorReasons.push('Nom de famille manquant');
      if (!arrival) errorReasons.push(`Date d'arrivée illisible : "${arrivalRaw}"`);
      if (!departure) errorReasons.push(`Date de départ illisible : "${departureRaw}"`);

      return {
        id: `planning-${index}`,
        chaletNumber: chaletParsed.ok ? chaletParsed.id : null,
        family: family ? String(family).trim() : null,
        arrival,
        departure,
        adultes: 0,
        enfants: 0,
        bebes: 0,
        compositionStatus: 'unknown',
        source: 'import',
        hasError: errorReasons.length > 0,
        errorReasons,
      };
    })
    .filter((stay) => stay.chaletNumber || stay.family); // ignore lignes totalement vides
}
