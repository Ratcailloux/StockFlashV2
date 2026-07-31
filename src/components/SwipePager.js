import React, { useCallback, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { View, ScrollView, StyleSheet, Dimensions } from 'react-native';

// Pager horizontal "swipe" simple (ScrollView paginé), sans dépendance
// native supplémentaire. Utilisé pour naviguer entre les écrans du groupe
// Commande (Chambre froide / Commande / Produits / Historique) en swipant
// de gauche à droite ou droite à gauche.
//
// `initialIndex` définit la page affichée au montage. La ref exposée permet
// de revenir à une page précise depuis l'extérieur (ex : ré-appui sur
// l'onglet "Commande" en bas remet sur la page Commande).
const SwipePager = forwardRef(function SwipePager({ children, initialIndex = 0, onIndexChange }, ref) {
  const scrollRef = useRef(null);
  const [width, setWidth] = useState(Dimensions.get('window').width);
  const pages = React.Children.toArray(children);

  useImperativeHandle(ref, () => ({
    goToIndex(index, animated = true) {
      scrollRef.current?.scrollTo({ x: index * width, y: 0, animated });
    },
  }));

  const handleLayout = useCallback((e) => {
    setWidth(e.nativeEvent.layout.width);
  }, []);

  const handleMomentumScrollEnd = useCallback(
    (e) => {
      const index = Math.round(e.nativeEvent.contentOffset.x / width);
      onIndexChange?.(index);
    },
    [width, onIndexChange]
  );

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        contentOffset={{ x: initialIndex * width, y: 0 }}
      >
        {pages.map((page, index) => (
          <View key={index} style={{ width }}>
            {page}
          </View>
        ))}
      </ScrollView>
    </View>
  );
});

export default SwipePager;

const styles = StyleSheet.create({
  container: { flex: 1 },
});
