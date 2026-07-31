// Mock officiel d'AsyncStorage pour les tests (pas de module natif disponible
// sous Jest). Voir la doc react-native-async-storage/async-storage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
