import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../context/StoreContext';
import { formatKeyForDisplay } from '../utils/date';

// Historique jour par jour : nombre de produits saisis et nombre de produits
// à commander, pour retrouver rapidement ce qui a été fait un jour donné.
export default function HistoryScreen() {
  const { history, products, computeOrder } = useStore();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Historique</Text>
        <Text style={styles.subtitle}>Vos jours précédents</Text>
      </View>
      <FlatList
        data={history}
        keyExtractor={(e) => e.dateKey}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>Rien encore. Commencez par saisir un stock du matin.</Text>}
        renderItem={({ item }) => {
          const stocksCount = item.stocks ? Object.keys(item.stocks).length : 0;
          const toOrderCount = computeOrder(item.dateKey).filter((r) => r.toOrder > 0).length;
          return (
            <View style={styles.row}>
              <Text style={styles.date}>{formatKeyForDisplay(item.dateKey)}</Text>
              <Text style={styles.detail}>
                {stocksCount}/{products.length} produits saisis · {toOrderCount} à commander
              </Text>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1115' },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 13, color: '#9aa0a6', marginTop: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  row: {
    backgroundColor: '#1a1d24',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 10,
  },
  date: { color: '#fff', fontSize: 16, fontWeight: '700' },
  detail: { color: '#8b909a', fontSize: 13, marginTop: 4 },
  empty: { color: '#8b909a', textAlign: 'center', marginTop: 40, fontSize: 15 },
});
