import React, { useRef } from 'react';
import SwipePager from '../components/SwipePager';
import InventoryScreen from './InventoryScreen';
import OrderScreen from './OrderScreen';
import ProductsScreen from './ProductsScreen';
import HistoryScreen from './HistoryScreen';

// Regroupe les 4 écrans "petit-déjeuner" (Chambre froide, Commande, Produits,
// Historique) dans un pager swipable, accessible depuis l'unique onglet du
// bas "Commande". "Commande" est la page d'accueil du groupe (index 1) ;
// on swipe vers la gauche pour Chambre froide, vers la droite pour Produits
// puis Historique.
export default function CommandeGroupScreen({ navigation }) {
  const pagerRef = useRef(null);

  // Ré-appuyer sur l'onglet "Commande" en bas ramène toujours sur la page
  // Commande, même si l'utilisateur avait swipé ailleurs.
  React.useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      pagerRef.current?.goToIndex(1);
    });
    return unsubscribe;
  }, [navigation]);

  return (
    <SwipePager ref={pagerRef} initialIndex={1}>
      <InventoryScreen />
      <OrderScreen />
      <ProductsScreen />
      <HistoryScreen />
    </SwipePager>
  );
}
