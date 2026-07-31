import React from 'react';
import { act, create } from 'react-test-renderer';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { TEST_SAFE_AREA_METRICS } from './helpers/testMetrics';

beforeEach(async () => {
  await AsyncStorage.clear();
});

// Test de fumée : on monte réellement l'application (navigation + écrans)
// pour attraper toute erreur de rendu avant livraison (ex : thème
// React Navigation incomplet, hook mal utilisé, import cassé...).
test("App se monte sans planter, sur l'onglet Commande par défaut", async () => {
  let tree;
  await act(async () => {
    tree = create(<App initialMetrics={TEST_SAFE_AREA_METRICS} />);
  });

  // Le groupe "Commande" monte ses 4 écrans simultanément (pager swipable) :
  // Chambre froide, Commande, Produits et Historique sont tous présents.
  const texts = tree.root.findAllByType(Text).map((n) => n.props.children);
  expect(texts).toEqual(
    expect.arrayContaining(['Chambre froide', "+ Ajouter un produit", 'Vos jours précédents'])
  );

  await act(async () => {
    tree.unmount();
  });
});
