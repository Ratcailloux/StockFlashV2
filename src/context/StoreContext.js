import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { todayKey } from '../utils/date';
import { DEFAULT_PRODUCT_CATALOG } from '../data/productCatalog';

const PRODUCTS_KEY = 'stockflash:products:v2';
const ENTRIES_KEY = 'stockflash:entries:v2';

const StoreContext = createContext(null);

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [entries, setEntries] = useState({});
  const [loaded, setLoaded] = useState(false);

  // Chargement initial depuis le stockage local du téléphone.
  useEffect(() => {
    (async () => {
      try {
        const [rawProducts, rawEntries] = await Promise.all([
          AsyncStorage.getItem(PRODUCTS_KEY),
          AsyncStorage.getItem(ENTRIES_KEY),
        ]);
        setProducts(rawProducts ? JSON.parse(rawProducts) : DEFAULT_PRODUCT_CATALOG);
        if (rawEntries) {
          setEntries(JSON.parse(rawEntries));
        }
      } catch (e) {
        console.warn('Erreur de chargement du stockage local', e);
        setProducts(DEFAULT_PRODUCT_CATALOG);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // Sauvegarde automatique à chaque changement, une fois le chargement initial fait.
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(products)).catch(() => {});
  }, [products, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(entries)).catch(() => {});
  }, [entries, loaded]);

  const addProduct = useCallback((product) => {
    setProducts((prev) => [
      ...prev,
      {
        id: makeId(),
        name: product.name?.trim() || 'Produit sans nom',
        category: product.category?.trim() || 'Autre',
        subcategory: product.subcategory?.trim() || '',
      },
    ]);
  }, []);

  const updateProduct = useCallback((id, patch) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const deleteProduct = useCallback((id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setEntries((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((dateKey) => {
        if (next[dateKey]?.stocks && id in next[dateKey].stocks) {
          const stocks = { ...next[dateKey].stocks };
          delete stocks[id];
          next[dateKey] = { ...next[dateKey], stocks };
        }
      });
      return next;
    });
  }, []);

  const getEntry = useCallback(
    (dateKey) => entries[dateKey] || { stocks: {} },
    [entries]
  );

  // Deux champs par produit et par jour :
  // - "desired"  : quantité souhaitée (nombre de personnes qui en veulent)
  // - "current"  : quantité actuelle en chambre froide
  const setDesired = useCallback((dateKey, productId, value) => {
    setEntries((prev) => {
      const current = prev[dateKey] || { stocks: {} };
      const existing = current.stocks?.[productId] || {};
      return {
        ...prev,
        [dateKey]: {
          ...current,
          stocks: { ...current.stocks, [productId]: { ...existing, desired: value } },
          savedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const setCurrentQty = useCallback((dateKey, productId, value) => {
    setEntries((prev) => {
      const current = prev[dateKey] || { stocks: {} };
      const existing = current.stocks?.[productId] || {};
      return {
        ...prev,
        [dateKey]: {
          ...current,
          stocks: { ...current.stocks, [productId]: { ...existing, current: value } },
          savedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  // Commande = quantité souhaitée - quantité actuelle (jamais négatif).
  // Toujours renvoyé dans l'ordre du catalogue (même ordre que la feuille
  // EXEMPLE : BOULANG. -> CHAUD -> FROID -> SEC).
  const computeOrder = useCallback(
    (dateKey) => {
      const entry = entries[dateKey] || { stocks: {} };
      return products.map((product) => {
        const cell = entry.stocks?.[product.id] || {};
        const desired = Number(cell.desired) || 0;
        const current = Number(cell.current) || 0;
        const toOrder = Math.max(0, desired - current);
        return { product, desired, current, toOrder };
      });
    },
    [entries, products]
  );

  const history = useMemo(() => {
    return Object.keys(entries)
      .sort((a, b) => (a < b ? 1 : -1))
      .map((dateKey) => ({ dateKey, ...entries[dateKey] }));
  }, [entries]);

  const value = useMemo(
    () => ({
      loaded,
      products,
      addProduct,
      updateProduct,
      deleteProduct,
      entries,
      getEntry,
      setDesired,
      setCurrentQty,
      computeOrder,
      history,
      todayKey: todayKey(),
    }),
    [
      loaded,
      products,
      addProduct,
      updateProduct,
      deleteProduct,
      entries,
      getEntry,
      setDesired,
      setCurrentQty,
      computeOrder,
      history,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore doit être utilisé à l'intérieur de StoreProvider");
  return ctx;
}
