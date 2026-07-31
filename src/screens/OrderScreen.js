import React, { useMemo } from 'react';
import { View, Text, SectionList, StyleSheet, TouchableOpacity, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../context/StoreContext';
import { formatKeyForDisplay } from '../utils/date';
import { groupByCategory } from '../utils/grouping';
import NeonBorder from '../components/NeonBorder';

// Liste de commande : tout ce qu'il faut commander (qté souhaitée - qté
// actuelle) ressort avec un contour néon vert animé ; le reste (rien à
// commander) reste affiché en discret, toujours dans l'ordre du catalogue
// (feuille EXEMPLE : BOULANG. -> CHAUD -> FROID -> SEC).
export default function OrderScreen() {
  const { todayKey, computeOrder } = useStore();

  const rows = computeOrder(todayKey);
  const sections = useMemo(() => groupByCategory(rows), [rows]);
  const toOrderCount = rows.filter((r) => r.toOrder > 0).length;

  async function handleShare() {
    const dateStr = formatKeyForDisplay(todayKey);
    const toOrderRows = rows.filter((r) => r.toOrder > 0);
    const lines = toOrderRows.map((r) => `- ${r.product.name} : ${r.toOrder}`);
    const message =
      `Commande du ${dateStr}\n\n` + (lines.length ? lines.join('\n') : 'Rien à commander aujourd\'hui.');
    try {
      await Share.share({ message });
    } catch (e) {
      // L'utilisateur a simplement annulé le partage, rien à faire.
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Commande</Text>
        <Text style={styles.subtitle}>{formatKeyForDisplay(todayKey)}</Text>
        <Text style={styles.badge}>
          {`${toOrderCount} produit${toOrderCount > 1 ? 's' : ''} à commander`}
        </Text>
      </View>

      <SectionList
        initialNumToRender={200}
        sections={sections}
        keyExtractor={(row) => row.product.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={<Text style={styles.empty}>Aucun produit.</Text>}
        renderSectionHeader={({ section }) => <Text style={styles.sectionHeader}>{section.title}</Text>}
        renderItem={({ item }) =>
          item.toOrder > 0 ? (
            <NeonBorder style={styles.neonMargin}>
              <View style={styles.rowActive}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.productNameActive}>{item.product.name}</Text>
                  <Text style={styles.detail}>
                    Souhaité {item.desired} · Actuel {item.current}
                  </Text>
                </View>
                <Text style={styles.orderQtyActive}>{item.toOrder}</Text>
              </View>
            </NeonBorder>
          ) : (
            <View style={styles.rowDiscreet}>
              <Text style={styles.productNameDiscreet}>{item.product.name}</Text>
              <Text style={styles.orderQtyDiscreet}>—</Text>
            </View>
          )
        }
        ListFooterComponent={
          rows.length ? (
            <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
              <Text style={styles.shareButtonText}>Partager la liste de commande</Text>
            </TouchableOpacity>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1115' },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 14, color: '#9aa0a6', marginTop: 2 },
  badge: { fontSize: 13, color: '#39ff14', marginTop: 8, fontWeight: '700' },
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
  neonMargin: { marginTop: 8 },
  rowActive: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  productNameActive: { fontSize: 16, color: '#fff', fontWeight: '700' },
  detail: { fontSize: 12, color: '#9aa0a6', marginTop: 4 },
  orderQtyActive: { fontSize: 22, fontWeight: '800', color: '#39ff14', minWidth: 44, textAlign: 'right' },
  rowDiscreet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 4,
    opacity: 0.45,
  },
  productNameDiscreet: { fontSize: 13, color: '#8b909a' },
  orderQtyDiscreet: { fontSize: 13, color: '#5a5f68' },
  shareButton: {
    marginTop: 20,
    backgroundColor: '#3a7d44',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  shareButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  empty: { color: '#8b909a', textAlign: 'center', marginTop: 40, fontSize: 15 },
});
