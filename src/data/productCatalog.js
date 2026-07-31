// Catalogue de produits repris tel quel (mêmes noms, même ordre, mêmes
// catégories/sous-catégories) depuis l'onglet "EXEMPLE" du fichier Excel
// PDJ_W26_MASTER_CF_TEMPLATE. Sert de liste de départ pour l'onglet
// "Produits" — modifiable ensuite directement dans l'app si besoin.

function slugify(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const RAW_CATALOG = [
  ['BOULANG.', 'Pains', 'Baguette blanche'],
  ['BOULANG.', 'Pains', 'Baguette céréale'],
  ['BOULANG.', 'Pains', 'Pain noir multigraines (Healthy)'],
  ['BOULANG.', 'Viennoiserie', 'Croissant'],
  ['BOULANG.', 'Viennoiserie', 'Pain au chocolat'],
  ['BOULANG.', 'Viennoiserie', 'Pain au raisin'],
  ['BOULANG.', 'Viennoiserie', 'Brioche (1 pour 2pax)'],
  ['CHAUD', 'Accompagnement Chaud', 'Bacon (2pour1pax)'],
  ['CHAUD', 'Accompagnement Chaud', 'Diots de Savoie (2pour1pax)'],
  ['CHAUD', 'Accompagnement Chaud', 'Baked Beans'],
  ['CHAUD', 'Accompagnement Chaud', 'Champignons'],
  ['FROID', 'Crêpes et pancakes', 'Crepes (2 pour 1PAX)'],
  ['FROID', 'Crêpes et pancakes', 'Pancakes (2 pour 1PAX)'],
  ['FROID', 'Oeufs', 'Oeufs frais (2 par personne)'],
  ['FROID', 'Oeufs', 'Accompagnement Emmental'],
  ['FROID', 'Oeufs', 'Accompagnement Champignons'],
  ['FROID', 'Oeufs', 'Accompagnement Jambon'],
  ['FROID', 'Oeufs', 'Oeufs brouillés'],
  ['FROID', 'Fromage', 'Fromage 1 (pâte dur) (2par personnes)'],
  ['FROID', 'Fromage', 'Fromage 2 (pâte molle) (2par personnes)'],
  ['FROID', 'Fromage', 'Fromage 3 (chèvre ou autre) (2par personnes)'],
  ['FROID', 'Charcuterie et poisson fumé', 'Charcuterie type A (2par personnes)'],
  ['FROID', 'Charcuterie et poisson fumé', 'Charcuterie type B (2par personnes)'],
  ['FROID', 'Charcuterie et poisson fumé', 'Charcuterie type C (2par personnes)'],
  ['FROID', 'Charcuterie et poisson fumé', 'Truite / saumon fumé (2 par personne)'],
  ['FROID', 'Jus de Fruits', 'Orange'],
  ['FROID', 'Jus de Fruits', 'Pamplemousse'],
  ['FROID', 'Jus de Fruits', 'Jus de Pomme'],
  ['FROID', 'Lait', 'Entier'],
  ['FROID', 'Lait', 'Demi écrémé'],
  ['FROID', 'Lait', "Lait d'amande"],
  ['FROID', 'Lait', "Lait d'avoine"],
  ['FROID', 'Lait', 'Lait de soja'],
  ['FROID', 'Crêmerie', 'Yaourt Soja'],
  ['FROID', 'Crêmerie', 'Yaourt Nature'],
  ['FROID', 'Crêmerie', 'Yaourt aux fruits'],
  ['FROID', 'Crêmerie', 'Yaourt brebis'],
  ['FROID', 'Crêmerie', 'Beurre doux'],
  ['FROID', 'Crêmerie', 'Beurre demi-sel'],
  ['FROID', 'Fruits', 'Corbeille de fruits de saison'],
  ['FROID', 'Fruits', 'Salade de fruits'],
  ['FROID', 'Fruits', 'Segments de fruits'],
  ['SEC', 'Céréales', 'Muesli'],
  ['SEC', 'Céréales', 'Granola'],
  ['SEC', 'Céréales', 'Corn Flakes'],
  ['SEC', 'Céréales', 'Chocapic'],
  ['SEC', 'Céréales', 'Frosties'],
  ['SEC', 'Miel, Confitures et Tartinable', 'Miel'],
  ['SEC', 'Miel, Confitures et Tartinable', 'Confiture'],
  ['SEC', 'Miel, Confitures et Tartinable', 'Nutella'],
  ['SEC', 'Miel, Confitures et Tartinable', 'Pâtes à tartiner Bocuse'],
  ['SEC', 'Miel, Confitures et Tartinable', 'Caramel'],
];

export const DEFAULT_PRODUCT_CATALOG = RAW_CATALOG.map(([category, subcategory, name], index) => ({
  id: `${slugify(category)}__${slugify(name)}__${index}`,
  category,
  subcategory,
  name,
}));
