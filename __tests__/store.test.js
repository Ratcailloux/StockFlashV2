import React from 'react';
import { act, create } from 'react-test-renderer';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StoreProvider, useStore } from '../src/context/StoreContext';

// Vérifie le cœur métier de l'app : commande = qté souhaitée - qté actuelle
// (jamais négative), et le catalogue de produits repris du fichier Excel.

// Chaque test doit repartir du catalogue par défaut : on vide le stockage
// simulé entre deux tests (sinon un produit ajouté dans un test précédent
// resterait présent, car le mock AsyncStorage est un singleton en mémoire).
beforeEach(async () => {
  await AsyncStorage.clear();
});

function Harness({ onReady }) {
  const store = useStore();
  onReady(store);
  return <Text>ready</Text>;
}

async function mountStore(onReady) {
  let tree;
  await act(async () => {
    tree = create(
      <StoreProvider>
        <Harness onReady={onReady} />
      </StoreProvider>
    );
  });
  return tree;
}

test('computeOrder calcule la commande = qté souhaitée - qté actuelle', async () => {
  let store;
  await mountStore((s) => {
    store = s;
  });
  const today = store.todayKey;
  const croissant = store.products.find((p) => p.name === 'Croissant');
  expect(croissant).toBeTruthy();

  await act(async () => {
    store.setDesired(today, croissant.id, 30);
    store.setCurrentQty(today, croissant.id, 12);
  });

  const rows = store.computeOrder(today);
  const row = rows.find((r) => r.product.id === croissant.id);
  expect(row.desired).toBe(30);
  expect(row.current).toBe(12);
  expect(row.toOrder).toBe(18);
});

test('la commande ne descend jamais sous zéro même si le stock dépasse le besoin', async () => {
  let store;
  await mountStore((s) => {
    store = s;
  });
  const today = store.todayKey;
  const croissant = store.products.find((p) => p.name === 'Croissant');

  await act(async () => {
    store.setDesired(today, croissant.id, 5);
    store.setCurrentQty(today, croissant.id, 40);
  });

  const rows = store.computeOrder(today);
  const row = rows.find((r) => r.product.id === croissant.id);
  expect(row.toOrder).toBe(0);
});

test('addProduct ajoute bien un produit utilisable dans computeOrder', async () => {
  let store;
  await mountStore((s) => {
    store = s;
  });
  const today = store.todayKey;
  const initialCount = store.products.length;

  await act(async () => {
    store.addProduct({ name: 'Compote', category: 'SEC', subcategory: 'Divers' });
  });

  expect(store.products.length).toBe(initialCount + 1);
  const compote = store.products.find((p) => p.name === 'Compote');
  expect(compote).toBeTruthy();

  await act(async () => {
    store.setDesired(today, compote.id, 4);
    store.setCurrentQty(today, compote.id, 1);
  });

  const rows = store.computeOrder(today);
  const row = rows.find((r) => r.product.id === compote.id);
  expect(row.toOrder).toBe(3);
});

test('le catalogue de départ suit le même ordre que la feuille EXEMPLE (BOULANG. -> CHAUD -> FROID -> SEC)', async () => {
  let store;
  await mountStore((s) => {
    store = s;
  });
  expect(store.products).toHaveLength(52);
  expect(store.products[0].name).toBe('Baguette blanche');
  expect(store.products[0].category).toBe('BOULANG.');
  expect(store.products.some((p) => p.name === 'Charcuterie type A (2par personnes)')).toBe(true);
});
