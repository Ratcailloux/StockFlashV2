import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_CHALET_CATALOG } from '../data/chaletCatalog';
import { matchFamilyToStay } from './../utils/chaletParsing';

const STAYS_KEY = 'stockflash:chalet-stays:v1';
const UNMATCHED_KEY = 'stockflash:chalet-unmatched:v1';

const ChaletContext = createContext(null);

function stayKey(s) {
  return `${s.chaletNumber}__${s.arrival}__${s.departure}`;
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ChaletProvider({ children }) {
  const [stays, setStays] = useState([]);
  const [unmatchedCardex, setUnmatchedCardex] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [rawStays, rawUnmatched] = await Promise.all([
          AsyncStorage.getItem(STAYS_KEY),
          AsyncStorage.getItem(UNMATCHED_KEY),
        ]);
        if (rawStays) setStays(JSON.parse(rawStays));
        if (rawUnmatched) setUnmatchedCardex(JSON.parse(rawUnmatched));
      } catch (e) {
        console.warn('Erreur de chargement du stockage local (chalets)', e);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STAYS_KEY, JSON.stringify(stays)).catch(() => {});
  }, [stays, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(UNMATCHED_KEY, JSON.stringify(unmatchedCardex)).catch(() => {});
  }, [unmatchedCardex, loaded]);

  // Fusionne les séjours importés depuis le planning : un séjour déjà connu
  // (même chalet + mêmes dates) est mis à jour (nom, erreurs) sans perdre la
  // composition déjà saisie/rapprochée ; un séjour inconnu est ajouté.
  const importPlanningStays = useCallback((importedStays) => {
    setStays((prev) => {
      const byKey = new Map(prev.map((s) => [stayKey(s), s]));
      importedStays.forEach((imported) => {
        const key = stayKey(imported);
        const existing = byKey.get(key);
        if (existing) {
          byKey.set(key, {
            ...existing,
            family: imported.family,
            hasError: imported.hasError,
            errorReasons: imported.errorReasons,
          });
        } else {
          byKey.set(key, { ...imported, id: imported.id || makeId('stay') });
        }
      });
      return Array.from(byKey.values());
    });
  }, []);

  // Rapproche chaque fiche client lue (zip) avec un séjour existant par nom
  // de famille. En cas de match : la composition (et l'erreur éventuelle de
  // lecture des âges) est appliquée au séjour. Sans match fiable : la fiche
  // est mise de côté dans `unmatchedCardex`, à rapprocher manuellement.
  const applyCardexResults = useCallback((cardexResults) => {
    setStays((prevStays) => {
      const next = [...prevStays];
      const stillUnmatched = [];

      cardexResults.forEach((result) => {
        const { stay, ambiguous } = matchFamilyToStay(result.familyRaw, next);
        if (stay) {
          const idx = next.findIndex((s) => s.id === stay.id);
          next[idx] = {
            ...next[idx],
            adultes: result.adultes,
            enfants: result.enfants,
            bebes: result.bebes,
            compositionStatus: result.hasError ? 'error' : 'ok',
            compositionErrors: result.errorReasons,
          };
        } else {
          stillUnmatched.push({
            id: makeId('unmatched'),
            ...result,
            ambiguous,
          });
        }
      });

      if (stillUnmatched.length) {
        setUnmatchedCardex((prev) => [...prev, ...stillUnmatched]);
      }
      return next;
    });
  }, []);

  const updateStay = useCallback((stayId, patch) => {
    setStays((prev) => prev.map((s) => (s.id === stayId ? { ...s, ...patch } : s)));
  }, []);

  const resolveUnmatchedCardex = useCallback((cardexId, targetStayId) => {
    setUnmatchedCardex((prevUnmatched) => {
      const entry = prevUnmatched.find((u) => u.id === cardexId);
      if (entry) {
        setStays((prevStays) =>
          prevStays.map((s) =>
            s.id === targetStayId
              ? {
                  ...s,
                  adultes: entry.adultes,
                  enfants: entry.enfants,
                  bebes: entry.bebes,
                  compositionStatus: entry.hasError ? 'error' : 'ok',
                  compositionErrors: entry.errorReasons,
                }
              : s
          )
        );
      }
      return prevUnmatched.filter((u) => u.id !== cardexId);
    });
  }, []);

  const dismissUnmatchedCardex = useCallback((cardexId) => {
    setUnmatchedCardex((prev) => prev.filter((u) => u.id !== cardexId));
  }, []);

  const value = useMemo(
    () => ({
      loaded,
      chalets: DEFAULT_CHALET_CATALOG,
      stays,
      unmatchedCardex,
      importPlanningStays,
      applyCardexResults,
      updateStay,
      resolveUnmatchedCardex,
      dismissUnmatchedCardex,
    }),
    [
      loaded,
      stays,
      unmatchedCardex,
      importPlanningStays,
      applyCardexResults,
      updateStay,
      resolveUnmatchedCardex,
      dismissUnmatchedCardex,
    ]
  );

  return <ChaletContext.Provider value={value}>{children}</ChaletContext.Provider>;
}

export function useChalets() {
  const ctx = useContext(ChaletContext);
  if (!ctx) throw new Error('useChalets doit être utilisé à l\'intérieur de ChaletProvider');
  return ctx;
}
