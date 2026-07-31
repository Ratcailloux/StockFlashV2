import {
  normalizeFamilyName,
  parseAgeToken,
  classifyAge,
  formatComposition,
  matchFamilyToStay,
} from '../src/utils/chaletParsing';

describe('normalizeFamilyName', () => {
  test('nettoie les préfixes, dates et espaces', () => {
    expect(normalizeFamilyName('VIOLLET')).toBe('VIOLLET');
    expect(normalizeFamilyName('FAMILLE ANTELIN')).toBe('ANTELIN');
    expect(normalizeFamilyName('BARGIARELLI - 01/08 AU 15/08')).toBe('BARGIARELLI');
    expect(normalizeFamilyName('MASSERI 04 AU 12 AOUT 2026')).toBe('MASSERI');
    expect(normalizeFamilyName('FAMILLE : DUGENETAY')).toBe('DUGENETAY');
    expect(normalizeFamilyName('  Dupont ')).toBe('DUPONT');
  });

  test('deux noms proches mais différents restent différents', () => {
    expect(normalizeFamilyName('VIOLLET')).not.toBe(normalizeFamilyName('VIOLET'));
  });
});

describe('parseAgeToken / classifyAge', () => {
  test('nombre simple = années', () => {
    expect(parseAgeToken(44)).toEqual({ ok: true, years: 44 });
    expect(classifyAge(44).category).toBe('adulte');
  });

  test('formats "mois" reconnus comme bébé si < 2 ans', () => {
    expect(classifyAge('11m').category).toBe('bebe');
    expect(classifyAge('9 mois').category).toBe('bebe');
    expect(classifyAge('15 m').category).toBe('bebe');
  });

  test('enfant entre 2 et 17 ans, adulte à partir de 18', () => {
    expect(classifyAge(5).category).toBe('enfant');
    expect(classifyAge(17).category).toBe('enfant');
    expect(classifyAge(18).category).toBe('adulte');
    expect(classifyAge(1).category).toBe('bebe');
  });

  test('valeur non exploitable (erreur de saisie) renvoie category=null', () => {
    expect(classifyAge('M').category).toBeNull();
    expect(classifyAge('PROP').category).toBeNull();
    expect(classifyAge(null).category).toBeNull();
    expect(classifyAge(undefined).category).toBeNull();
  });
});

describe('formatComposition', () => {
  test('formate au format compact demandé (1a-2e-1bb)', () => {
    expect(formatComposition({ adultes: 1, enfants: 2, bebes: 1 })).toBe('1a-2e-1bb');
    expect(formatComposition({ adultes: 2, enfants: 0, bebes: 0 })).toBe('2a');
    expect(formatComposition({})).toBe('0');
  });
});

describe('matchFamilyToStay', () => {
  const stays = [
    { id: 's1', chaletNumber: '01-03', family: 'VIOLLET' },
    { id: 's2', chaletNumber: '05-02', family: 'VIOLET' },
  ];

  test('rapproche par nom normalisé', () => {
    const { stay, ambiguous } = matchFamilyToStay('VIOLLET', stays);
    expect(ambiguous).toBe(false);
    expect(stay.id).toBe('s1');
  });

  test('ne confond pas deux noms proches mais différents', () => {
    const { stay } = matchFamilyToStay('VIOLET', stays);
    expect(stay.id).toBe('s2');
  });

  test('aucun match -> stay null, pas ambigu', () => {
    const { stay, ambiguous } = matchFamilyToStay('INCONNU', stays);
    expect(stay).toBeNull();
    expect(ambiguous).toBe(false);
  });

  test('deux séjours avec le même nom -> ambigu', () => {
    const dupStays = [
      { id: 'a', chaletNumber: '01-01', family: 'MARTIN' },
      { id: 'b', chaletNumber: '02-01', family: 'MARTIN' },
    ];
    const { stay, ambiguous } = matchFamilyToStay('MARTIN', dupStays);
    expect(stay).toBeNull();
    expect(ambiguous).toBe(true);
  });
});
