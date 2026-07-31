import React, { useEffect, useRef } from 'react';
import { Animated, Easing, TouchableOpacity, Text, StyleSheet } from 'react-native';

// Petit bouton "+" qui tourne en continu, utilisé pour les deux imports de
// l'écran Chalet présent (planning en haut à droite, fiches clients en haut
// à gauche).
export default function SpinningPlusButton({ onPress, disabled, accessibilityLabel }) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.Text style={[styles.plus, { transform: [{ rotate }], opacity: disabled ? 0.4 : 1 }]}>
        +
      </Animated.Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1d24',
    borderWidth: 1,
    borderColor: '#2a2e37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    color: '#2f6fed',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 24,
  },
});
