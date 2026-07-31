import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { readCardexEntry, readPlanningWorkbook } from './chaletImport';

async function readWorkbookFromUri(uri) {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return XLSX.read(base64, { type: 'base64', cellDates: true });
}

// Ouvre le sélecteur de fichiers pour importer le planning (arrivées /
// départs par chalet). Retourne { stays } ou { canceled: true }, ou
// { error } si le fichier n'est pas un Excel exploitable (ex : PDF).
export async function pickAndReadPlanningFile() {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/pdf',
    ],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return { canceled: true };

  const file = result.assets[0];
  if (file.name?.toLowerCase().endsWith('.pdf') || file.mimeType === 'application/pdf') {
    return {
      error:
        "Les PDF ne sont pas encore pris en charge de façon fiable (mise en page trop complexe). Merci d'envoyer une version Excel du planning (colonnes : N° Chalet, Famille, Arrivée, Départ).",
    };
  }

  const workbook = await readWorkbookFromUri(file.uri);
  const stays = readPlanningWorkbook(workbook);
  return { stays, fileName: file.name };
}

// Ouvre le sélecteur de fichiers pour importer le zip des fiches clients
// (une par famille/chalet). Retourne { results } avec un résultat de lecture
// par fichier .xlsx trouvé dans le zip.
export async function pickAndReadCardexZip() {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/zip', 'application/x-zip-compressed', 'multipart/x-zip'],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return { canceled: true };

  const file = result.assets[0];
  const base64 = await FileSystem.readAsStringAsync(file.uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const zip = await JSZip.loadAsync(base64, { base64: true });

  const results = [];
  const entries = Object.values(zip.files).filter(
    (entry) => !entry.dir && entry.name.toLowerCase().endsWith('.xlsx')
  );

  for (const entry of entries) {
    try {
      const entryBase64 = await entry.async('base64');
      const workbook = XLSX.read(entryBase64, { type: 'base64', cellDates: true });
      results.push(readCardexEntry(workbook, entry.name));
    } catch (e) {
      results.push({
        fileName: entry.name,
        familyRaw: null,
        chaletRaw: null,
        adultes: 0,
        enfants: 0,
        bebes: 0,
        hasError: true,
        errorReasons: [`Fichier illisible : ${e.message || e}`],
      });
    }
  }

  return { results, fileName: file.name };
}
