// Regroupe une liste de lignes (produit + éventuelles données associées) en
// sections Catégorie > Sous-catégorie, en conservant l'ordre d'apparition
// (celui du catalogue, lui-même repris de la feuille EXEMPLE).
export function groupByCategory(rows, getProduct = (r) => r.product ?? r) {
  const sections = [];
  const sectionIndex = new Map();

  rows.forEach((row) => {
    const product = getProduct(row);
    const key = `${product.category}__${product.subcategory || ''}`;
    if (!sectionIndex.has(key)) {
      sectionIndex.set(key, sections.length);
      sections.push({
        key,
        category: product.category,
        subcategory: product.subcategory,
        title: product.subcategory
          ? `${product.category} · ${product.subcategory}`
          : product.category,
        data: [],
      });
    }
    sections[sectionIndex.get(key)].data.push(row);
  });

  return sections;
}
