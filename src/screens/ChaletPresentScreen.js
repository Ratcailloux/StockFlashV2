import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useChalets } from '../context/ChaletContext';
import { todayKey } from '../utils/date';
import { addDays, formatLongDate, jsDateToKey, keyToJsDate } from '../utils/dateNav';
import { buildRowsForDate, countPresentOvernight } from '../utils/chaletStatus';
import { formatComposition } from '../utils/chaletParsing';
import { parseSheetDate } from '../utils/chaletImport';
import { pickAndReadPlanningFile, pickAndReadCardexZip } from '../utils/fileImport';
import NeonBorder from '../components/NeonBorder';
import SpinningPlusButton from '../components/SpinningPlusButton';

export default function ChaletPresentScreen() {
  const {
    chalets,
    stays,
    importPlanningStays,
    applyCardexResults,
    updateStay,
    unmatchedCardex,
    resolveUnmatchedCardex,
    dismissUnmatchedCardex,
  } = useChalets();

  const [dateKey, setDateKey] = useState(todayKey());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [editingStay, setEditingStay] = useState(null);
  const [showUnmatched, setShowUnmatched] = useState(false);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => buildRowsForDate(chalets, stays, dateKey), [chalets, stays, dateKey]);
  const presentCount = useMemo(() => countPresentOvernight(stays, dateKey), [stays, dateKey]);

  async function handleImportPlanning() {
    setBusy(true);
    try {
      const res = await pickAndReadPlanningFile();
      if (res.canceled) return;
      if (res.error) {
        Alert.alert('Import impossible', res.error);
        return;
      }
      importPlanningStays(res.stays);
      const errorCount = res.stays.filter((s) => s.hasError).length;
      Alert.alert(
        'Planning importé',
        `${res.stays.length} séjour(s) lu(s)${errorCount ? `, dont ${errorCount} à vérifier` : ''}.`
      );
    } catch (e) {
      Alert.alert('Erreur import planning', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  }

  async function handleImportCardex() {
    setBusy(true);
    try {
      const res = await pickAndReadCardexZip();
      if (res.canceled) return;
      applyCardexResults(res.results);
      const errorCount = res.results.filter((r) => r.hasError).length;
      Alert.alert(
        'Fiches importées',
        `${res.results.length} fiche(s) traitée(s)${errorCount ? `, dont ${errorCount} à corriger` : ''}.`
      );
    } catch (e) {
      Alert.alert('Erreur import fiches', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <SpinningPlusButton
          onPress={handleImportCardex}
          disabled={busy}
          accessibilityLabel="Importer le zip des fiches clients"
        />
        <View style={styles.dateNav}>
          <TouchableOpacity onPress={() => setDateKey((d) => addDays(d, -1))} style={styles.arrowButton}>
            <Text style={styles.arrow}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateLabel}>{formatLongDate(dateKey)}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setDateKey((d) => addDays(d, 1))} style={styles.arrowButton}>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        </View>
        <SpinningPlusButton
          onPress={handleImportPlanning}
          disabled={busy}
          accessibilityLabel="Importer le planning des chalets"
        />
      </View>

      <Text style={styles.presentBadge}>
        {`${presentCount} chalet${presentCount > 1 ? 's' : ''} présent${
          presentCount > 1 ? 's' : ''
        } ce soir`}
      </Text>

      {unmatchedCardex.length > 0 ? (
        <TouchableOpacity style={styles.unmatchedBanner} onPress={() => setShowUnmatched(true)}>
          <Text style={styles.unmatchedText}>
            {`⚠ ${unmatchedCardex.length} fiche${
              unmatchedCardex.length > 1 ? 's' : ''
            } non rapprochée${unmatchedCardex.length > 1 ? 's' : ''} — toucher pour corriger`}
          </Text>
        </TouchableOpacity>
      ) : null}

      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={styles.list}
        initialNumToRender={200}
        renderItem={({ item }) => (
          <ChaletRow row={item} onPress={() => item.stay && setEditingStay(item.stay)} />
        )}
      />

      {showDatePicker ? (
        <DateTimePicker
          value={keyToJsDate(dateKey)}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(event, selected) => {
            setShowDatePicker(Platform.OS === 'ios');
            if (selected) setDateKey(jsDateToKey(selected));
          }}
        />
      ) : null}

      <StayEditModal
        stay={editingStay}
        onClose={() => setEditingStay(null)}
        onSave={(patch) => {
          updateStay(editingStay.id, patch);
          setEditingStay(null);
        }}
      />

      <UnmatchedCardexModal
        visible={showUnmatched}
        onClose={() => setShowUnmatched(false)}
        unmatchedCardex={unmatchedCardex}
        stays={stays}
        onResolve={(cardexId, stayId) => resolveUnmatchedCardex(cardexId, stayId)}
        onDismiss={(cardexId) => dismissUnmatchedCardex(cardexId)}
      />
    </SafeAreaView>
  );
}

function ChaletRow({ row, onPress }) {
  const { chalet, kind, stay } = row;

  if (kind === 'empty') {
    return (
      <View style={styles.rowEmpty}>
        <Text style={styles.chaletNumberDiscreet}>{chalet.number}</Text>
        <Text style={styles.emptyLabel}>Libre</Text>
      </View>
    );
  }

  const compositionLabel = stay
    ? formatComposition({ adultes: stay.adultes, enfants: stay.enfants, bebes: stay.bebes })
    : '0';
  const hasCompositionError = stay?.compositionStatus === 'error';

  const content = (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <View style={styles.rowContent}>
        <View style={{ flex: 1 }}>
          <Text style={styles.chaletNumber}>{chalet.number}</Text>
          <Text style={styles.family}>{stay?.family || '—'}</Text>
        </View>
        <View style={styles.rightCol}>
          <Text style={styles.kindLabel}>
            {kind === 'departure' ? 'Départ' : kind === 'arrival' ? 'Arrivée' : 'Présent'}
          </Text>
          <Text style={[styles.composition, hasCompositionError && styles.compositionError]}>
            {hasCompositionError ? '⚠ à corriger' : compositionLabel}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (kind === 'departure') {
    return (
      <NeonBorder color="red" style={styles.neonMargin}>
        {content}
      </NeonBorder>
    );
  }
  if (kind === 'arrival') {
    return (
      <NeonBorder color="blue" style={styles.neonMargin}>
        {content}
      </NeonBorder>
    );
  }
  return <View style={styles.rowStaying}>{content}</View>;
}

function StayEditModal({ stay, onClose, onSave }) {
  const [arrivalText, setArrivalText] = useState('');
  const [departureText, setDepartureText] = useState('');
  const [adultes, setAdultes] = useState('');
  const [enfants, setEnfants] = useState('');
  const [bebes, setBebes] = useState('');

  React.useEffect(() => {
    if (!stay) return;
    setArrivalText(stay.arrival ? formatLongDate(stay.arrival).split(' ')[1] : '');
    setDepartureText(stay.departure ? formatLongDate(stay.departure).split(' ')[1] : '');
    setAdultes(String(stay.adultes ?? 0));
    setEnfants(String(stay.enfants ?? 0));
    setBebes(String(stay.bebes ?? 0));
  }, [stay]);

  if (!stay) return null;

  function handleSave() {
    const arrival = parseSheetDate(arrivalText) || stay.arrival;
    const departure = parseSheetDate(departureText) || stay.departure;
    onSave({
      arrival,
      departure,
      adultes: Number.parseInt(adultes, 10) || 0,
      enfants: Number.parseInt(enfants, 10) || 0,
      bebes: Number.parseInt(bebes, 10) || 0,
      compositionStatus: 'ok',
    });
  }

  return (
    <Modal visible transparent animationType="slide">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>{`${stay.chaletNumber} · ${stay.family}`}</Text>

          <Text style={styles.fieldLabel}>Date d'arrivée (jj/mm/aaaa)</Text>
          <TextInput style={styles.fieldInput} value={arrivalText} onChangeText={setArrivalText} />

          <Text style={styles.fieldLabel}>Date de départ (jj/mm/aaaa)</Text>
          <TextInput style={styles.fieldInput} value={departureText} onChangeText={setDepartureText} />

          <View style={styles.compositionRow}>
            <View style={styles.compositionField}>
              <Text style={styles.fieldLabel}>Adultes</Text>
              <TextInput
                style={styles.fieldInput}
                keyboardType="number-pad"
                value={adultes}
                onChangeText={setAdultes}
              />
            </View>
            <View style={styles.compositionField}>
              <Text style={styles.fieldLabel}>Enfants</Text>
              <TextInput
                style={styles.fieldInput}
                keyboardType="number-pad"
                value={enfants}
                onChangeText={setEnfants}
              />
            </View>
            <View style={styles.compositionField}>
              <Text style={styles.fieldLabel}>Bébés</Text>
              <TextInput
                style={styles.fieldInput}
                keyboardType="number-pad"
                value={bebes}
                onChangeText={setBebes}
              />
            </View>
          </View>

          {stay.compositionStatus === 'error' && stay.compositionErrors?.length ? (
            <Text style={styles.errorDetail}>{stay.compositionErrors.join(' · ')}</Text>
          ) : null}

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.modalCancel} onPress={onClose}>
              <Text style={styles.modalCancelText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalSave} onPress={handleSave}>
              <Text style={styles.modalSaveText}>Enregistrer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function UnmatchedCardexModal({ visible, onClose, unmatchedCardex, stays, onResolve, onDismiss }) {
  const [pickingFor, setPickingFor] = useState(null);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Fiches non rapprochées</Text>
          <FlatList
            data={unmatchedCardex}
            keyExtractor={(u) => u.id}
            style={{ maxHeight: 320 }}
            renderItem={({ item }) => (
              <View style={styles.unmatchedRow}>
                <Text style={styles.unmatchedFileText}>{item.familyRaw || item.fileName}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity onPress={() => setPickingFor(item.id)}>
                    <Text style={styles.linkText}>Associer</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => onDismiss(item.id)}>
                    <Text style={styles.linkTextMuted}>Ignorer</Text>
                  </TouchableOpacity>
                </View>
                {pickingFor === item.id ? (
                  <View style={styles.pickerList}>
                    {stays.map((s) => (
                      <TouchableOpacity
                        key={s.id}
                        style={styles.pickerOption}
                        onPress={() => {
                          onResolve(item.id, s.id);
                          setPickingFor(null);
                        }}
                      >
                        <Text style={styles.pickerOptionText}>{`${s.chaletNumber} · ${s.family}`}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </View>
            )}
            ListEmptyComponent={<Text style={styles.empty}>Tout est rapproché.</Text>}
          />
          <TouchableOpacity style={styles.modalCancel} onPress={onClose}>
            <Text style={styles.modalCancelText}>Fermer</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1115' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  dateNav: { flexDirection: 'row', alignItems: 'center' },
  arrowButton: { paddingHorizontal: 10, paddingVertical: 6 },
  arrow: { color: '#8b909a', fontSize: 24, fontWeight: '700' },
  dateLabel: { color: '#fff', fontSize: 16, fontWeight: '700', marginHorizontal: 4 },
  presentBadge: {
    color: '#39ff14',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
  },
  unmatchedBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: '#3a1414',
    borderRadius: 12,
    padding: 10,
  },
  unmatchedText: { color: '#ff8a8a', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  list: { paddingHorizontal: 16, paddingBottom: 40, paddingTop: 12 },
  neonMargin: { marginTop: 8 },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowStaying: {
    backgroundColor: '#16241a',
    borderRadius: 14,
    marginTop: 8,
  },
  rowEmpty: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginTop: 4,
    opacity: 0.4,
  },
  chaletNumberDiscreet: { color: '#8b909a', fontSize: 12 },
  emptyLabel: { color: '#5a5f68', fontSize: 12 },
  chaletNumber: { color: '#fff', fontSize: 16, fontWeight: '700' },
  family: { color: '#c7cbd1', fontSize: 13, marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  kindLabel: { color: '#c7cbd1', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  composition: { color: '#39ff14', fontSize: 15, fontWeight: '700', marginTop: 4 },
  compositionError: { color: '#ff5c5c' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: '#1a1d24',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 36,
  },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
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
  compositionRow: { flexDirection: 'row', gap: 10 },
  compositionField: { flex: 1 },
  errorDetail: { color: '#ff8a8a', fontSize: 12, marginTop: 10 },
  modalActions: { flexDirection: 'row', marginTop: 24, gap: 12 },
  modalCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#2a2e37',
    marginTop: 12,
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
  unmatchedRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#2a2e37' },
  unmatchedFileText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  linkText: { color: '#2f6fed', fontSize: 13, fontWeight: '700', marginTop: 6 },
  linkTextMuted: { color: '#8b909a', fontSize: 13, marginTop: 6 },
  pickerList: { marginTop: 8, backgroundColor: '#0f1115', borderRadius: 10 },
  pickerOption: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#2a2e37' },
  pickerOptionText: { color: '#fff', fontSize: 13 },
  empty: { color: '#8b909a', textAlign: 'center', marginTop: 20 },
});
