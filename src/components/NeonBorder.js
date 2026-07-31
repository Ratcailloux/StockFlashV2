import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const NEON_COLORS = {
  green: '#39ff14',
  blue: '#2f9bff',
  red: '#ff3b3b',
};

// Contour animé façon néon qui "tourne" autour du rectangle : un dégradé
// pivote en continu derrière le contenu, et seule la fine bordure visible
// autour de la carte laisse apparaître le dégradé (le contenu recouvre tout
// le centre). Couleur par défaut : vert (produits à commander). Utiliser
// color="blue" pour une arrivée de chalet, color="red" pour un départ.
export default function NeonBorder({
  children,
  style,
  color = 'green',
  borderRadius = 16,
  borderWidth = 2,
}) {
  const neonColor = NEON_COLORS[color] || color;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    spin.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={[styles.wrapper, { borderRadius, padding: borderWidth }, style]}>
      <Animated.View style={[styles.spinner, { transform: [{ rotate }] }]}>
        <LinearGradient
          colors={['transparent', neonColor, 'transparent', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View style={[styles.inner, { borderRadius: Math.max(borderRadius - borderWidth, 0) }]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  spinner: {
    position: 'absolute',
    top: '-50%',
    left: '-50%',
    width: '200%',
    height: '200%',
  },
  inner: {
    overflow: 'hidden',
    backgroundColor: '#1a1d24',
  },
});
