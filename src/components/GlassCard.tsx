import React, { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { colors } from '../theme/colors';

interface GlassCardProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>;
  glow?: boolean;
}

export function GlassCard({ children, style, glow = false }: GlassCardProps) {
  return (
    <View style={[styles.shadow, glow && styles.glow, style]}>
      <LinearGradient
        colors={['rgba(255,255,255,0.98)', 'rgba(245,247,250,0.92)'] as const}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {children}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.glass,
    shadowColor: '#101828',
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3
  },
  glow: {
    borderColor: 'rgba(47,107,255,0.22)',
    shadowColor: colors.blue,
    shadowOpacity: 0.1
  },
  card: {
    padding: 16
  }
});
