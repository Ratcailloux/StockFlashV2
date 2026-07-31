import React from 'react';
import { act, create } from 'react-test-renderer';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChaletProvider, useChalets } from '../src/context/ChaletContext';

beforeEach(async () => {
  await AsyncStorage.clear();
});

function Harness({ onReady }) {
  const chalets = useChalets();
  onReady(chalets);
  return <Text>ready</Text>;
}

async function mountChalets(onReady) {
  await act(async () => {
    create(
      <ChaletProvider>
        <Harness onReady={onReady} />
      </ChaletProvider>
    );
  });
}

test('importPlanningStays ajoute des séjours et les fusionne sans perdre la composition', async () => {
  let ctx;
  await mountChalets((c) => {
    ctx = c;
  });

  await act(async () => {
    ctx.importPlanningStays([
      {
        id: 'p1',
        chaletNumber: '01-03',
        family: 'VIOLLET',
        arrival: '2026-08-03',
        departure: '2026-08-11',
        hasError: false,
        errorReasons: [],
      },
    ]);
  });

  expect(ctx.stays).toHaveLength(1);
  const stayId = ctx.stays[0].id;

  await act(async () => {
    ctx.applyCardexResults([
      {
        fileName: 'viollet.xlsx',
        familyRaw: 'VIOLLET',
        adultes: 2,
        enfants: 3,
        bebes: 0,
        hasError: false,
        errorReasons: [],
      },
    ]);
  });

  expect(ctx.stays[0].adultes).toBe(2);
  expect(ctx.stays[0].compositionStatus).toBe('ok');

  // Ré-importer le même séjour (planning mis à jour) ne doit pas effacer la
  // composition déjà rapprochée.
  await act(async () => {
    ctx.importPlanningStays([
      {
        id: 'p1-bis',
        chaletNumber: '01-03',
        family: 'VIOLLET',
        arrival: '2026-08-03',
        departure: '2026-08-11',
        hasError: false,
        errorReasons: [],
      },
    ]);
  });

  expect(ctx.stays).toHaveLength(1);
  expect(ctx.stays[0].id).toBe(stayId);
  expect(ctx.stays[0].adultes).toBe(2);
});

test('une fiche client non rapprochée va dans unmatchedCardex, résoluble manuellement', async () => {
  let ctx;
  await mountChalets((c) => {
    ctx = c;
  });

  await act(async () => {
    ctx.importPlanningStays([
      {
        id: 'p1',
        chaletNumber: '01-03',
        family: 'VIOLLET',
        arrival: '2026-08-03',
        departure: '2026-08-11',
        hasError: false,
        errorReasons: [],
      },
    ]);
  });

  await act(async () => {
    ctx.applyCardexResults([
      {
        fileName: 'inconnu.xlsx',
        familyRaw: 'UN NOM QUI NE MATCHE RIEN',
        adultes: 2,
        enfants: 0,
        bebes: 0,
        hasError: false,
        errorReasons: [],
      },
    ]);
  });

  expect(ctx.unmatchedCardex).toHaveLength(1);
  const unmatchedId = ctx.unmatchedCardex[0].id;
  const stayId = ctx.stays[0].id;

  await act(async () => {
    ctx.resolveUnmatchedCardex(unmatchedId, stayId);
  });

  expect(ctx.unmatchedCardex).toHaveLength(0);
  expect(ctx.stays[0].adultes).toBe(2);
  expect(ctx.stays[0].compositionStatus).toBe('ok');
});

test('updateStay permet de corriger manuellement dates ou effectif', async () => {
  let ctx;
  await mountChalets((c) => {
    ctx = c;
  });

  await act(async () => {
    ctx.importPlanningStays([
      {
        id: 'p1',
        chaletNumber: '01-03',
        family: 'VIOLLET',
        arrival: '2026-08-03',
        departure: '2026-08-11',
        hasError: false,
        errorReasons: [],
      },
    ]);
  });

  const stayId = ctx.stays[0].id;
  await act(async () => {
    ctx.updateStay(stayId, { adultes: 3, enfants: 1, bebes: 0, compositionStatus: 'ok' });
  });

  expect(ctx.stays[0].adultes).toBe(3);
  expect(ctx.stays[0].enfants).toBe(1);
});

test('le catalogue des chalets est exposé par le contexte', async () => {
  let ctx;
  await mountChalets((c) => {
    ctx = c;
  });
  expect(ctx.chalets.length).toBe(72);
});
