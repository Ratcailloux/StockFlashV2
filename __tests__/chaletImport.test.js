import * as XLSX from 'xlsx';
import {
  normalizeChaletNumber,
  isKnownChalet,
  parseSheetDate,
  readCardexEntry,
  readPlanningWorkbook,
  parseChaletGridSheet,
} from '../src/utils/chaletImport';

function ficheClientWorkbook(rowsAOA) {
  const sheet = XLSX.utils.aoa_to_sheet(rowsAOA);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Fiche Client');
  return wb;
}

describe('normalizeChaletNumber', () => {
  test.each([
    ['01.03', '01-03'],
    ['C1803', '18-03'],
    ['C02.05', '02-05'],
    ['C1204', '12-04'],
    ['C19.02', '19-02'],
    ['C04-02', '04-02'],
    ['07.03', '07-03'],
    ['C14-01', '14-01'],
  ])('reconnaît %s -> %s', (input, expected) => {
    const result = normalizeChaletNumber(input);
    expect(result.ok).toBe(true);
    expect(result.id).toBe(expected);
  });

  test.each([['NUM CHALET'], ['02/08-09/08'], [''], [null]])(
    'rejette les valeurs non exploitables : %s',
    (input) => {
      expect(normalizeChaletNumber(input).ok).toBe(false);
    }
  );
});

describe('isKnownChalet', () => {
  test('reconnaît un chalet réel du catalogue', () => {
    expect(isKnownChalet('01-01')).toBe(true);
    expect(isKnownChalet('19-04')).toBe(true);
  });
  test("rejette un numéro qui n'existe pas", () => {
    expect(isKnownChalet('07-14')).toBe(false);
    expect(isKnownChalet('99-99')).toBe(false);
  });
});

describe('parseSheetDate', () => {
  test('lit une date JS (cellDates)', () => {
    expect(parseSheetDate(new Date(Date.UTC(2026, 7, 3)))).toBe('2026-08-03');
  });
  test('lit un texte jj/mm/aaaa', () => {
    expect(parseSheetDate('03/08/2026')).toBe('2026-08-03');
  });
  test('lit un numéro de série Excel', () => {
    // 46237 = 03/08/2026 en numérotation Excel (jours depuis 30/12/1899).
    expect(parseSheetDate(46237)).toBe('2026-08-03');
  });
  test('renvoie null si illisible', () => {
    expect(parseSheetDate('FAIT?')).toBeNull();
    expect(parseSheetDate(null)).toBeNull();
  });
});

describe('readCardexEntry', () => {
  test('lit une fiche bien remplie (cas VIOLLET)', () => {
    const rows = [];
    rows[0] = ['VIOLLET'];
    rows[1] = ['01.03'];
    rows[6] = [null, 44, 47, 15, 12, 13];
    const wb = ficheClientWorkbook(rows);
    const result = readCardexEntry(wb, 'viollet.xlsx');

    expect(result.hasError).toBe(false);
    expect(result.familyRaw).toBe('VIOLLET');
    expect(result.adultes).toBe(2);
    expect(result.enfants).toBe(3);
    expect(result.bebes).toBe(0);
  });

  test('détecte les âges au format "mois" (bébé)', () => {
    const rows = [];
    rows[0] = ['CARBONNAUX'];
    rows[1] = ['C1804'];
    rows[6] = [null, 35, 35, 5, 4, '9m'];
    const wb = ficheClientWorkbook(rows);
    const result = readCardexEntry(wb, 'carbonnaux.xlsx');

    expect(result.hasError).toBe(false);
    expect(result.adultes).toBe(2);
    expect(result.enfants).toBe(2);
    expect(result.bebes).toBe(1);
  });

  test("signale une erreur si un âge n'est pas exploitable (cas HENRY : genre au lieu d'âge)", () => {
    const rows = [];
    rows[0] = ['HENRY'];
    rows[1] = ['C07.03'];
    rows[6] = [null, 'M', 'F', 'F', 'F', 'M '];
    const wb = ficheClientWorkbook(rows);
    const result = readCardexEntry(wb, 'henry.xlsx');

    expect(result.hasError).toBe(true);
    expect(result.errorReasons.length).toBeGreaterThan(0);
  });

  test('signale une erreur si aucun âge trouvé', () => {
    const rows = [];
    rows[0] = ['FAMILLE ANTELIN'];
    rows[1] = ['NUM CHALET'];
    rows[6] = [];
    const wb = ficheClientWorkbook(rows);
    const result = readCardexEntry(wb, 'antelin.xlsx');

    expect(result.hasError).toBe(true);
  });

  test("signale une erreur si l'onglet Fiche Client est absent", () => {
    const sheet = XLSX.utils.aoa_to_sheet([['x']]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, 'Autre Onglet');
    const result = readCardexEntry(wb, 'mauvais.xlsx');
    expect(result.hasError).toBe(true);
  });
});

describe('readPlanningWorkbook', () => {
  function planningWorkbook(rowsAOA) {
    const sheet = XLSX.utils.aoa_to_sheet(rowsAOA);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, 'Planning');
    return wb;
  }

  test('lit un planning bien formé', () => {
    const wb = planningWorkbook([
      ['N° Chalet', 'Famille', 'Arrivée', 'Départ'],
      ['01-03', 'VIOLLET', '03/08/2026', '11/08/2026'],
      ['05-02', 'VIOLET', '01/08/2026', '08/08/2026'],
    ]);
    const stays = readPlanningWorkbook(wb);
    expect(stays).toHaveLength(2);
    expect(stays[0]).toMatchObject({
      chaletNumber: '01-03',
      family: 'VIOLLET',
      arrival: '2026-08-03',
      departure: '2026-08-11',
      hasError: false,
    });
    expect(stays[1].chaletNumber).toBe('05-02');
  });

  test('signale une ligne avec un chalet inconnu du catalogue', () => {
    const wb = planningWorkbook([
      ['N° Chalet', 'Famille', 'Arrivée', 'Départ'],
      ['99-99', 'INCONNU', '03/08/2026', '11/08/2026'],
    ]);
    const stays = readPlanningWorkbook(wb);
    expect(stays[0].hasError).toBe(true);
  });

  test('signale une ligne avec une date illisible', () => {
    const wb = planningWorkbook([
      ['N° Chalet', 'Famille', 'Arrivée', 'Départ'],
      ['01-01', 'DUPONT', 'pas une date', '11/08/2026'],
    ]);
    const stays = readPlanningWorkbook(wb);
    expect(stays[0].hasError).toBe(true);
  });
});

describe('parseChaletGridSheet (format réel "AFFECTATION CHALETS")', () => {
  // Reproduit la structure réelle : titre fusionné, en-tête "N°/TYPE/PROPRIETAIRE"
  // + un jour par colonne, ligne de dates "jj/mm" (sans année), puis une ligne
  // par chalet où les cellules fusionnées représentent la durée d'un séjour
  // (le nom de famille n'est écrit que dans la cellule de gauche de la fusion).
  function gridSheet(aoa, merges) {
    const sheet = XLSX.utils.aoa_to_sheet(aoa);
    sheet['!merges'] = merges;
    return sheet;
  }

  const HEADER = ['N°', 'TYPE', 'PROPRIETAIRE', 'Samedi', 'Dimanche', 'Lundi', 'Mardi'];
  const DATES = ['', '', '', '25/07', '26/07', '27/07', '28/07'];
  const referenceDate = new Date('2026-07-20T00:00:00Z');

  test('lit un séjour de plusieurs jours (cellule fusionnée) et un séjour d\'une nuit', () => {
    const sheet = gridSheet(
      [
        ['S26 - AFFECTATION CHALETS'],
        HEADER,
        DATES,
        [],
        ['01-01', 'C2V', 'LORIN - GUINARD', '', 'DUPONT', '', ''],
        ['01-02', 'C3V', 'GRAVEJAT', 'MARTIN', '', '', ''],
      ],
      [{ s: { r: 4, c: 4 }, e: { r: 4, c: 5 } }] // fusion Dimanche->Lundi pour DUPONT
    );

    const stays = parseChaletGridSheet(sheet, { referenceDate });
    expect(stays).toHaveLength(2);

    const dupont = stays.find((s) => s.family === 'DUPONT');
    expect(dupont).toMatchObject({
      chaletNumber: '01-01',
      arrival: '2026-07-26',
      departure: '2026-07-28',
      hasError: false,
    });

    const martin = stays.find((s) => s.family === 'MARTIN');
    expect(martin).toMatchObject({
      chaletNumber: '01-02',
      arrival: '2026-07-25',
      departure: '2026-07-26',
      hasError: false,
    });
  });

  test('signale un chalet inconnu du catalogue', () => {
    const sheet = gridSheet(
      [['S26 - AFFECTATION CHALETS'], HEADER, DATES, [], ['99-99', 'X', 'Y', '', 'TRUC', '', '']],
      []
    );
    const stays = parseChaletGridSheet(sheet, { referenceDate });
    expect(stays).toHaveLength(1);
    expect(stays[0].hasError).toBe(true);
  });

  test("renvoie null si la feuille ne correspond pas au format grille (pas d'en-tête N°)", () => {
    const sheet = XLSX.utils.aoa_to_sheet([['Chalet', 'Famille', 'Arrivée', 'Départ']]);
    expect(parseChaletGridSheet(sheet, { referenceDate })).toBeNull();
  });

  test('readPlanningWorkbook détecte automatiquement le format grille', () => {
    const sheet = gridSheet(
      [
        ['S26 - AFFECTATION CHALETS'],
        HEADER,
        DATES,
        [],
        ['01-01', 'C2V', 'LORIN - GUINARD', '', 'DUPONT', '', ''],
      ],
      [{ s: { r: 4, c: 4 }, e: { r: 4, c: 5 } }]
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, 'S26');

    const stays = readPlanningWorkbook(wb, 'S26', { referenceDate });
    expect(stays).toHaveLength(1);
    expect(stays[0].family).toBe('DUPONT');
  });
});
