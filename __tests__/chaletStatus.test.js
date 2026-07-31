import {
  getChaletEventsForDate,
  isPresentOvernight,
  countPresentOvernight,
  buildRowsForDate,
} from '../src/utils/chaletStatus';

const STAYS = [
  { id: 's1', chaletNumber: '01-03', family: 'VIOLLET', arrival: '2026-08-03', departure: '2026-08-11' },
  { id: 's2', chaletNumber: '05-02', family: 'VIOLET', arrival: '2026-08-01', departure: '2026-08-08' },
  // Rotation le même jour sur le chalet 02-01 : un départ et une arrivée.
  { id: 's3', chaletNumber: '02-01', family: 'DEPART', arrival: '2026-07-28', departure: '2026-08-04' },
  { id: 's4', chaletNumber: '02-01', family: 'ARRIVEE', arrival: '2026-08-04', departure: '2026-08-11' },
];

test('arrivée détectée le jour J', () => {
  const { arriving, departing, staying } = getChaletEventsForDate('01-03', STAYS, '2026-08-03');
  expect(arriving.family).toBe('VIOLLET');
  expect(departing).toBeNull();
  expect(staying).toBeNull();
});

test('départ détecté le jour J', () => {
  const { departing } = getChaletEventsForDate('05-02', STAYS, '2026-08-08');
  expect(departing.family).toBe('VIOLET');
});

test('présence "normale" (ni arrivée ni départ ce jour-là)', () => {
  const { staying, arriving, departing } = getChaletEventsForDate('01-03', STAYS, '2026-08-05');
  expect(staying.family).toBe('VIOLLET');
  expect(arriving).toBeNull();
  expect(departing).toBeNull();
});

test('aucun séjour ne couvre cette date -> tout est null', () => {
  const events = getChaletEventsForDate('01-03', STAYS, '2026-09-01');
  expect(events.arriving).toBeNull();
  expect(events.departing).toBeNull();
  expect(events.staying).toBeNull();
});

test('rotation le même jour : départ ET arrivée détectés séparément sur le même chalet', () => {
  const { departing, arriving } = getChaletEventsForDate('02-01', STAYS, '2026-08-04');
  expect(departing.family).toBe('DEPART');
  expect(arriving.family).toBe('ARRIVEE');
});

describe('isPresentOvernight / countPresentOvernight', () => {
  test('un départ ce jour-là ne compte pas dans les présents du soir', () => {
    expect(isPresentOvernight(STAYS[1], '2026-08-08')).toBe(false);
  });
  test('une arrivée ce jour-là compte dans les présents du soir', () => {
    expect(isPresentOvernight(STAYS[0], '2026-08-03')).toBe(true);
  });
  test('un séjour en cours compte', () => {
    expect(isPresentOvernight(STAYS[0], '2026-08-05')).toBe(true);
  });
  test('compte total sur la date de rotation : le sortant ne compte pas, l\'entrant compte', () => {
    // Le 04/08 : VIOLLET (en cours) + VIOLET (en cours) + ARRIVEE (arrive ce
    // jour) comptent ; DEPART (part ce jour) ne compte pas.
    expect(countPresentOvernight(STAYS, '2026-08-04')).toBe(3);
  });
});

describe('buildRowsForDate', () => {
  const CHALETS = [
    { id: '01-03', number: '01-03' },
    { id: '02-01', number: '02-01' },
    { id: '09-01', number: '09-01' },
  ];

  test('un chalet libre donne une ligne "empty"', () => {
    const rows = buildRowsForDate(CHALETS, STAYS, '2026-09-01');
    const row = rows.find((r) => r.chalet.id === '09-01');
    expect(row.kind).toBe('empty');
  });

  test('un chalet en rotation (départ + arrivée le même jour) donne deux lignes', () => {
    const rows = buildRowsForDate(CHALETS, STAYS, '2026-08-04');
    const chaletRows = rows.filter((r) => r.chalet.id === '02-01');
    expect(chaletRows).toHaveLength(2);
    expect(chaletRows.map((r) => r.kind).sort()).toEqual(['arrival', 'departure']);
  });

  test('conserve l\'ordre du catalogue', () => {
    const rows = buildRowsForDate(CHALETS, STAYS, '2026-08-05');
    const order = rows.map((r) => r.chalet.id);
    expect(order[0]).toBe('01-03');
  });
});
