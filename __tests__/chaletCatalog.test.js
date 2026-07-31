import { DEFAULT_CHALET_CATALOG } from '../src/data/chaletCatalog';

// Vérifie que la liste des chalets reprise du PDF "AFFECTATION CHALETS" est
// complète et dans le même ordre (colonnes N° / TYPE / PROP).
test('le catalogue des chalets contient les 72 chalets du PDF, dans le même ordre', () => {
  expect(DEFAULT_CHALET_CATALOG).toHaveLength(72);
  expect(DEFAULT_CHALET_CATALOG[0]).toEqual({
    id: '01-01',
    number: '01-01',
    type: 'C2V',
    prop: 'LORIN - GUINARD',
  });
  expect(DEFAULT_CHALET_CATALOG[DEFAULT_CHALET_CATALOG.length - 1]).toEqual({
    id: '19-04',
    number: '19-04',
    type: 'C4V',
    prop: 'LECACHEUR',
  });

  const ids = DEFAULT_CHALET_CATALOG.map((c) => c.id);
  expect(new Set(ids).size).toBe(ids.length);
});
