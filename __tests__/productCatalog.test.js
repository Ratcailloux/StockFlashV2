import { DEFAULT_PRODUCT_CATALOG } from '../src/data/productCatalog';

// Vérifie que le catalogue repris de l'onglet "EXEMPLE" du fichier Excel est
// complet, dans le bon ordre, et que chaque produit a un identifiant unique.
test('le catalogue contient les 52 produits de la feuille EXEMPLE, dans le même ordre', () => {
  expect(DEFAULT_PRODUCT_CATALOG).toHaveLength(52);
  expect(DEFAULT_PRODUCT_CATALOG[0].name).toBe('Baguette blanche');
  expect(DEFAULT_PRODUCT_CATALOG[0].category).toBe('BOULANG.');
  expect(DEFAULT_PRODUCT_CATALOG[DEFAULT_PRODUCT_CATALOG.length - 1].name).toBe('Caramel');
  expect(DEFAULT_PRODUCT_CATALOG[DEFAULT_PRODUCT_CATALOG.length - 1].category).toBe('SEC');

  const ids = DEFAULT_PRODUCT_CATALOG.map((p) => p.id);
  expect(new Set(ids).size).toBe(ids.length);

  // L'ordre des catégories doit suivre BOULANG. -> CHAUD -> FROID -> SEC,
  // sans catégorie qui réapparaît après en avoir quitté une autre (feuille
  // EXEMPLE = blocs contigus).
  const categorySequence = [];
  DEFAULT_PRODUCT_CATALOG.forEach((p) => {
    if (categorySequence[categorySequence.length - 1] !== p.category) {
      categorySequence.push(p.category);
    }
  });
  expect(categorySequence).toEqual(['BOULANG.', 'CHAUD', 'FROID', 'SEC']);
});
