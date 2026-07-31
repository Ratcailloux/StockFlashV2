// Métriques d'écran factices pour les tests : sans appareil natif, les
// insets de react-native-safe-area-context restent "null" indéfiniment, ce
// qui bloque le rendu des enfants de SafeAreaProvider. On fournit donc des
// valeurs fixes via le prop `initialMetrics` de <App />.
export const TEST_SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
