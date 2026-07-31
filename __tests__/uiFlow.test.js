import React from 'react';
import { act, create } from 'react-test-renderer';
import { Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { TEST_SAFE_AREA_METRICS } from './helpers/testMetrics';

beforeEach(async () => {
  await AsyncStorage.clear();
});

// Test d'intégration "façon utilisateur" : on navigue réellement entre les
// onglets en appuyant sur leurs boutons, on remplit les champs comme au
// clavier, et on vérifie ce qui s'affiche à l'écran. Les 4 écrans du groupe
// "Commande" (Chambre froide / Commande / Produits / Historique) sont tous
// montés simultanément dans le pager swipable — pas besoin de "naviguer"
// entre eux pour les tester, seul le swipe (geste tactile) change ce qui est
// visible à l'écran.

function findTextInstance(root, label) {
  return root.findAll(
    (node) => node.type === Text && String(node.props.children) === String(label)
  )[0];
}

function pressByText(root, label) {
  const textNode = findTextInstance(root, label);
  if (!textNode) throw new Error(`Texte introuvable : "${label}"`);
  let current = textNode.parent;
  while (current && typeof current.props.onPress !== 'function') {
    current = current.parent;
  }
  if (!current) throw new Error(`Aucun élément cliquable au-dessus de "${label}"`);
  act(() => {
    current.props.onPress();
  });
}

async function mount() {
  let tree;
  await act(async () => {
    tree = create(<App initialMetrics={TEST_SAFE_AREA_METRICS} />);
  });
  return tree;
}

test("l'onglet du bas Chalet présent affiche bien l'écran des chalets", async () => {
  const tree = await mount();

  pressByText(tree.root, 'Chalet présent');
  expect(findTextInstance(tree.root, '01-01')).toBeTruthy();
  expect(
    tree.root.findAll(
      (n) => n.type === Text && /chalets? présents? ce soir/i.test(String(n.props.children))
    ).length
  ).toBeGreaterThan(0);

  await act(async () => {
    tree.unmount();
  });
});

test("la commande affiche le bon nombre à commander une fois le stock saisi (les deux écrans sont déjà montés)", async () => {
  const tree = await mount();

  // Chambre froide : "Croissant" -> souhaité 30, actuel 12.
  const croissantLabel = findTextInstance(tree.root, 'Croissant');
  const croissantRow = croissantLabel.parent;
  const [desiredInput, currentInput] = croissantRow.findAllByType(TextInput);

  await act(async () => {
    desiredInput.props.onChangeText('30');
    desiredInput.props.onEndEditing({ nativeEvent: { text: '30' } });
  });
  await act(async () => {
    currentInput.props.onChangeText('12');
    currentInput.props.onEndEditing({ nativeEvent: { text: '12' } });
  });

  // 30 - 12 = 18 à commander pour le Croissant, visible sans "naviguer"
  // puisque l'écran Commande est déjà monté dans le même pager.
  expect(findTextInstance(tree.root, '18')).toBeTruthy();

  await act(async () => {
    tree.unmount();
  });
});

test('ajouter un produit depuis le formulaire le fait apparaître dans la liste', async () => {
  const tree = await mount();

  pressByText(tree.root, '+ Ajouter un produit');

  const inputs = tree.root.findAllByType(TextInput);
  const nameInput = inputs.find((n) => n.props.placeholder === 'Ex : Charcuterie type A');
  const categoryInput = inputs.find((n) => n.props.placeholder === 'Ex : FROID');
  const subcategoryInput = inputs.find(
    (n) => n.props.placeholder === 'Ex : Charcuterie et poisson fumé'
  );

  await act(async () => {
    nameInput.props.onChangeText('Compote');
    categoryInput.props.onChangeText('SEC');
    subcategoryInput.props.onChangeText('Divers');
  });

  pressByText(tree.root, 'Enregistrer');

  expect(findTextInstance(tree.root, 'Compote')).toBeTruthy();

  await act(async () => {
    tree.unmount();
  });
});
