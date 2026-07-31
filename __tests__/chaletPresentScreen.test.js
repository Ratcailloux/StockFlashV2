import React from 'react';
import { act, create } from 'react-test-renderer';
import { Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ChaletPresentScreen from '../src/screens/ChaletPresentScreen';
import { ChaletProvider } from '../src/context/ChaletContext';
import { todayKey } from '../src/utils/date';
import { addDays } from '../src/utils/dateNav';
import { TEST_SAFE_AREA_METRICS } from './helpers/testMetrics';

beforeEach(async () => {
  await AsyncStorage.clear();
});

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

async function seedStay(stay) {
  await AsyncStorage.setItem('stockflash:chalet-stays:v1', JSON.stringify([stay]));
}

async function mountScreen() {
  let tree;
  await act(async () => {
    tree = create(
      <SafeAreaProvider initialMetrics={TEST_SAFE_AREA_METRICS}>
        <ChaletProvider>
          <ChaletPresentScreen />
        </ChaletProvider>
      </SafeAreaProvider>
    );
  });
  // Laisse le temps au chargement AsyncStorage (async) de se terminer.
  await act(async () => {
    await Promise.resolve();
  });
  return tree;
}

test('un chalet avec un séjour en cours affiche la famille et la composition', async () => {
  const today = todayKey();
  await seedStay({
    id: 'stay-1',
    chaletNumber: '01-01',
    family: 'DUPONT',
    arrival: addDays(today, -2),
    departure: addDays(today, 3),
    adultes: 2,
    enfants: 1,
    bebes: 0,
    compositionStatus: 'ok',
    hasError: false,
  });

  const tree = await mountScreen();

  expect(findTextInstance(tree.root, 'DUPONT')).toBeTruthy();
  expect(findTextInstance(tree.root, '2a-1e')).toBeTruthy();

  await act(async () => {
    tree.unmount();
  });
});

test('taper sur un chalet ouvre la fenêtre de modification et permet de corriger l\'effectif', async () => {
  const today = todayKey();
  await seedStay({
    id: 'stay-1',
    chaletNumber: '01-01',
    family: 'DUPONT',
    arrival: addDays(today, -2),
    departure: addDays(today, 3),
    adultes: 2,
    enfants: 1,
    bebes: 0,
    compositionStatus: 'ok',
    hasError: false,
  });

  const tree = await mountScreen();

  pressByText(tree.root, 'DUPONT');

  // La fenêtre de modification doit maintenant afficher le titre du séjour.
  expect(findTextInstance(tree.root, '01-01 · DUPONT')).toBeTruthy();

  const inputs = tree.root.findAllByType(TextInput);
  const adultesInput = inputs.find((n) => String(n.props.value) === '2');
  expect(adultesInput).toBeTruthy();

  await act(async () => {
    adultesInput.props.onChangeText('4');
  });

  pressByText(tree.root, 'Enregistrer');

  expect(findTextInstance(tree.root, '4a-1e')).toBeTruthy();

  await act(async () => {
    tree.unmount();
  });
});

test('un chalet arrivant aujourd\'hui compte dans "présents ce soir", un chalet partant aujourd\'hui non', async () => {
  const today = todayKey();
  await AsyncStorage.setItem(
    'stockflash:chalet-stays:v1',
    JSON.stringify([
      {
        id: 'arriving',
        chaletNumber: '01-01',
        family: 'ARRIVANT',
        arrival: today,
        departure: addDays(today, 5),
        adultes: 2,
        enfants: 0,
        bebes: 0,
        compositionStatus: 'ok',
      },
      {
        id: 'departing',
        chaletNumber: '01-02',
        family: 'PARTANT',
        arrival: addDays(today, -5),
        departure: today,
        adultes: 2,
        enfants: 0,
        bebes: 0,
        compositionStatus: 'ok',
      },
    ])
  );

  const tree = await mountScreen();

  expect(findTextInstance(tree.root, '1 chalet présent ce soir')).toBeTruthy();

  await act(async () => {
    tree.unmount();
  });
});
