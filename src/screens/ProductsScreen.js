import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  SectionList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../context/StoreContext';
import { groupByCategory } from '../utils/grouping';

// Gestion des produits : nom, catégorie et sous-catégorie (utilisées pour
// regrouper et ordonner les écrans Chambre froide / Commande). Reprend au
// démarrage les mêmes noms et le même ordre que la feuille EXEMPLE fournie ;
// modifiable ici si besoin (ajout, renommage, suppression).
export default function ProductsScreen() {
  const { products, addProduct, updateProduct, deleteProduct } = useStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', category: '', subcategory: '' });

  const sections = useMemo(() => groupByCategory(products, (p) => p), [products]);

  function openAdd() {
    setEditingId(null);
    setForm({ name: '', category: '', subcategory: '' });
    setModalVisible(true);
  }

  function openEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      subcategory: product.subcategory || '',
    });
    setModalVisible(true);
  }

  function handleSave() {
    if (!form.name.trim()) {
      Alert.alert('Nom manquant', 'Merci de donner un nom au produit.');
      return;
    }
    const payload = {
      name: form.name,
      category: form.category || 'Autre',
      subcategory: form.subcategory,
    };
    if (editingId) {
      updateProduct(editingId, payload);
    } else {
      addProduct(payload);
    }
    setModalVisible(false);
  }

  function handleDelete(product) {
    Alert.alert(
      'Supprimer ce produit ?',
      `"${product.name}" sera retiré de la liste et de l'historique.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => deleteProduct(product.id) },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Produits</Text>
        <Text style={styles.subtitle}>
          Catégorie et sous-catégorie déterminent l'ordre d'affichage sur les autres écrans.
        </Text>
      </View>

      <SectionList
        initialNumToRender={200}
        sections={sections}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={<Text style={styles.empty}>Aucun produit pour l'instant.</Text>}
        renderSectionHeader={({ section }) => <Text style={styles.sectionHeader}>{section.title}</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => openEdit(item)} onLongPress={() => handleDelete(item)}>
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.addButton} onPress={openAdd}>
        <Text style={styles.addButtonText}>+ Ajouter un produit</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editingId ? 'Modifier le produit' : 'Nouveau produit'}</Text>

            <Text style={styles.fieldLabel}>Nom</Text>
            <TextInput
              style={styles.fieldInput}
              placeholder="Ex : Charcuterie type A"
              placeholderTextColor="#5a5f68"
              value={form.name}
              onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
            />

            <Text style={styles.fieldLabel}>Catégorie</Text>
            <TextInput
              style={styles.fieldInput}
              placeholder="Ex : FROID"
              placeholderTextColor="#5a5f68"
              value={form.category}
              onChangeText={(t) => setForm((f) => ({ ...f, category: t }))}
            />

            <Text style={styles.fieldLabel}>Sous-catégorie</Text>
            <TextInput
              style={styles.fieldInput}
              placeholder="Ex : Charcuterie et poisson fumé"
              placeholderTextColor="#5a5f68"
              value={form.subcategory}
              onChangeText={(t) => setForm((f) => ({ ...f, subcategory: t }))}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSave}>
                <Text style={styles.modalSaveText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>

            {editingId ? (
              <TouchableOpacity
                style={styles.deleteLink}
                onPress={() => {
                  const p = products.find((pr) => pr.id === editingId);
                  setModalVisible(false);
                  if (p) handleDelete(p);
                }}
              >
                <Text style={styles.deleteLinkText}>Supprimer ce produit</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1115' },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 13, color: '#9aa0a6', marginTop: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 16 },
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
    paddingVertical: 14,
    marginTop: 8,
  },
  productName: { fontSize: 16, color: '#fff', fontWeight: '600', flex: 1 },
  chevron: { color: '#5a5f68', fontSize: 22 },
  addButton: {
    margin: 16,
    backgroundColor: '#2f6fed',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  empty: { color: '#8b909a', textAlign: 'center', marginTop: 40, fontSize: 15 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#1a1d24',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 36,
  },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 16 },
  fieldLabel: { color: '#9aa0a6', fontSize: 13, marginTop: 12, marginBottom: 6 },
  fieldInput: {
    backgroundColor: '#0f1115',
    borderRadius: 10,
    color: '#fff',
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#2a2e37',
  },
  modalActions: { flexDirection: 'row', marginTop: 24, gap: 12 },
  modalCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#2a2e37',
  },
  modalCancelText: { color: '#fff', fontWeight: '600' },
  modalSave: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#2f6fed',
  },
  modalSaveText: { color: '#fff', fontWeight: '700' },
  deleteLink: { marginTop: 16, alignItems: 'center' },
  deleteLinkText: { color: '#e05c5c', fontSize: 14, fontWeight: '600' },
});
