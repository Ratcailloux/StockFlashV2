// Calcule, pour un chalet et une date données, ce qu'il faut afficher :
// un départ (rouge), une arrivée (bleu), une présence "normale" (le séjour
// couvre cette date sans arrivée/départ ce jour-là), ou rien.
// Un même chalet peut avoir un départ ET une arrivée le même jour (rotation
// dans la journée) : les deux sont retournés séparément.
export function getChaletEventsForDate(chaletNumber, stays, dateKey) {
  const chaletStays = stays.filter((s) => s.chaletNumber === chaletNumber);

  const departing = chaletStays.find((s) => s.departure === dateKey) || null;
  const arriving = chaletStays.find((s) => s.arrival === dateKey) || null;
  const staying =
    chaletStays.find((s) => s.arrival < dateKey && dateKey < s.departure) || null;

  return { departing, arriving, staying };
}

// Un séjour compte dans "présents ce soir" s'il a commencé au plus tard ce
// jour-là et se termine strictement après (un départ ce jour-là ne compte
// pas, une arrivée ce jour-là compte).
export function isPresentOvernight(stay, dateKey) {
  return stay.arrival <= dateKey && dateKey < stay.departure;
}

export function countPresentOvernight(stays, dateKey) {
  return stays.filter((s) => isPresentOvernight(s, dateKey)).length;
}

// Construit la liste des lignes à afficher pour l'écran Chalet présent, dans
// l'ordre du catalogue. Un chalet en rotation (départ ET arrivée le même
// jour) produit DEUX lignes distinctes ; sinon une seule ligne (présence
// normale ou libre).
export function buildRowsForDate(chalets, stays, dateKey) {
  const rows = [];
  chalets.forEach((chalet) => {
    const { arriving, departing, staying } = getChaletEventsForDate(
      chalet.number,
      stays,
      dateKey
    );

    if (!arriving && !departing && !staying) {
      rows.push({ key: chalet.id, chalet, kind: 'empty', stay: null });
      return;
    }
    if (departing) {
      rows.push({ key: `${chalet.id}-depart`, chalet, kind: 'departure', stay: departing });
    }
    if (arriving) {
      rows.push({ key: `${chalet.id}-arrivee`, chalet, kind: 'arrival', stay: arriving });
    }
    if (!arriving && !departing && staying) {
      rows.push({ key: `${chalet.id}-present`, chalet, kind: 'staying', stay: staying });
    }
  });
  return rows;
}
