import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TextInput, SectionList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../context/StoreContext';
import { formatKeyForDisplay } from '../utils/date';
import { groupByCategory } from '../utils/grouping';

function toText(n) {
  return n === undefined || n === null ? '' : String(n);
}

// Écran de saisie (chambre froide) : pour chaque produit, deux champs —
// "Qté souhaitée" (combien de personnes en veulent) et "Qté actuelle"
// (ce qu'il reste en chambre froide). Regroupé par catégorie, dans l'ordre
// du catalogue (feuille EXEMPLE).
export default function InventoryScreen() {
  const { products, todayKey, getEntry, setDesired, setCurrentQty } = useStore();
  const entry = getEntry(todayKey);

  const sections = useMemo(() => groupByCategory(products, (p) => p), [products]);

  const [desiredValues, setDesiredValues] = useState({});
  const [currentValues, setCurrentValues] = useState({});

  useEffect(() => {
    const d = {};
    const c = {};
    products.forEach((p) => {
      const cell = entry.stocks?.[p.id] || {};
      d[p.id] = toText(cell.desired);
      c[p.id] = toText(cell.current);
    });
    setDesiredValues(d);
    setCurrentValues(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.length, todayKey]);

  function commitDesired(productId, text) {
    const num = parseFloat(String(text).replace(',', '.'));
    setDesired(todayKey, productId, Number.isFinite(num) ? num : 0);
  }

  function commitCurrent(productId, text) {
    const num = parseFloat(String(text).replace(',', '.'));
    setCurrentQty(todayKey, productId, Number.isFinite(num) ? num : 0);
  }

  const filledCount = products.filter((p) => {
    const cell = entry.stocks?.[p.id] || {};
    return cell.desired !== undefined || cell.current !== undefined;
  }).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Chambre froide</Text>
        <Text style={styles.subtitle}>{formatKeyForDisplay(todayKey)}</Text>
        <Text style={styles.progress}>
          {filledCount}/{products.length} produits saisis
        </Text>
        <View style={styles.legendRow}>
          <Text style={styles.legendLabel}>Qté{'\n'}souhaitée</Text>
          <Text style={styles.legendLabel}>Qté{'\n'}actuelle</Text>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SectionList
          initialNumToRender={200}
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <Text style={styles.empty}>Aucun produit. Ajoutez-en dans l'onglet "Produits".</Text>
          }
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionHeader}>{section.title}</Text>
          )}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Text style={styles.productName}>{item.name}</Text>
              <View style={styles.inputsRow}>
                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor="#5a5f68"
                  value={desiredValues[item.id] ?? ''}
                  onChangeText={(t) => setDesiredValues((prev) => ({ ...prev, [item.id]: t }))}
                  onEndEditing={(e) => commitDesired(item.id, e.nativeEvent.text)}
                />
                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor="#5a5f68"
                  value={currentValues[item.id] ?? ''}
                  onChangeText={(t) => setCurrentValues((prev) => ({ ...prev, [item.id]: t }))}
                  onEndEditing={(e) => commitCurrent(item.id, e.nativeEvent.text)}
                />
              </View>
            </View>
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1115' },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 14, color: '#9aa0a6', marginTop: 2 },
  progress: { fontSize: 13, color: '#5cb85c', marginTop: 6, fontWeight: '600' },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 14,
    paddingRight: 4,
  },
  legendLabel: {
    width: 74,
    marginLeft: 10,
    color: '#8b909a',
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
  },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  sectionHeader: {
    color: '#5a9bd8',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 18,
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1d24',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
  },
  productName: { fontSize: 15, color: '#fff', fontWeight: '600', flex: 1, paddingRight: 8 },
  inputsRow: { flexDirection: 'row' },
  input: {
    width: 74,
    marginLeft: 10,
    backgroundColor: '#0f1115',
    borderRadius: 10,
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#2a2e37',
  },
  empty: { color: '#8b909a', textAlign: 'center', marginTop: 40, fontSize: 15 },
});
