import { addDays, formatLongDate, jsDateToKey, keyToJsDate } from '../src/utils/dateNav';

test('addDays avance/recule correctement, y compris à cheval sur un mois', () => {
  expect(addDays('2026-08-03', 1)).toBe('2026-08-04');
  expect(addDays('2026-08-03', -1)).toBe('2026-08-02');
  expect(addDays('2026-08-31', 1)).toBe('2026-09-01');
  expect(addDays('2026-09-01', -1)).toBe('2026-08-31');
});

test('formatLongDate donne le jour de semaine en français', () => {
  // 03/08/2026 est un lundi.
  expect(formatLongDate('2026-08-03')).toBe('Lundi 03/08/2026');
});

test('jsDateToKey / keyToJsDate font l\'aller-retour', () => {
  const key = '2026-08-03';
  const jsDate = keyToJsDate(key);
  expect(jsDateToKey(jsDate)).toBe(key);
});
