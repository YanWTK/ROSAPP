import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RobotCommand } from '../types/robot';
import { colors } from '../theme/colors';

interface JoystickPadProps {
  onDirection: (command: RobotCommand) => void;
}

export function JoystickPad({ onDirection }: JoystickPadProps) {
  return (
    <View style={styles.pad}>
      <View style={styles.ring}>
        <Pressable style={[styles.zone, styles.top]} onPress={() => onDirection('forward')}>
          <Text style={styles.symbol}>↑</Text>
        </Pressable>
        <Pressable style={[styles.zone, styles.left]} onPress={() => onDirection('left')}>
          <Text style={styles.symbol}>←</Text>
        </Pressable>
        <Pressable style={[styles.zone, styles.right]} onPress={() => onDirection('right')}>
          <Text style={styles.symbol}>→</Text>
        </Pressable>
        <Pressable style={[styles.zone, styles.bottom]} onPress={() => onDirection('backward')}>
          <Text style={styles.symbol}>↓</Text>
        </Pressable>
        <Pressable style={styles.knob} onPress={() => onDirection('stop')}>
          <Text style={styles.stop}>停止</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8
  },
  ring: {
    width: 244,
    height: 244,
    borderRadius: 122,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)',
    backgroundColor: '#FFFFFF',
    shadowColor: '#101828',
    shadowOpacity: 0.05,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
    alignItems: 'center',
    justifyContent: 'center'
  },
  zone: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(47,107,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(47,107,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  top: {
    top: 16
  },
  left: {
    left: 16
  },
  right: {
    right: 16
  },
  bottom: {
    bottom: 16
  },
  symbol: {
    color: colors.blue,
    fontSize: 30,
    fontWeight: '900'
  },
  knob: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)',
    shadowColor: '#101828',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2
  },
  stop: {
    color: colors.black,
    fontWeight: '900',
    fontSize: 15
  }
});
