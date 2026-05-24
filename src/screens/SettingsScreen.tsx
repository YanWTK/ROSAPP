import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlButton } from '../components/ControlButton';
import { GlassCard } from '../components/GlassCard';
import { DEFAULT_ROBOT_CONFIG } from '../config/robotConfig';
import { DEFAULT_TOPIC_CONFIG } from '../config/topicConfig';
import { useRobotConnection } from '../hooks/useRobotConnection';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { RobotConfig, TopicConfig } from '../types/robot';

export function SettingsScreen() {
  const { config, topics, updateConfig, updateTopics } = useRobotConnection();
  const [draftConfig, setDraftConfig] = useState<RobotConfig>(config);
  const [draftTopics, setDraftTopics] = useState<TopicConfig>(topics);

  const setConfigField = <K extends keyof RobotConfig>(key: K, value: RobotConfig[K]) => {
    setDraftConfig((current) => ({ ...current, [key]: value }));
  };

  const setTopicField = <K extends keyof TopicConfig>(key: K, value: TopicConfig[K]) => {
    setDraftTopics((current) => ({ ...current, [key]: value }));
  };

  const save = () => {
    updateConfig(draftConfig);
    updateTopics(draftTopics);
    Alert.alert('设置已保存', '当前仍然是 Mock 模式，后续可以切换到真实 ROSBridge。');
  };

  const reset = () => {
    setDraftConfig(DEFAULT_ROBOT_CONFIG);
    setDraftTopics(DEFAULT_TOPIC_CONFIG);
    updateConfig(DEFAULT_ROBOT_CONFIG);
    updateTopics(DEFAULT_TOPIC_CONFIG);
  };

  return (
    <LinearGradient colors={[colors.background, '#FFFFFF', '#F7F8FA'] as const} style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View>
            <Text style={styles.kicker}>系统设置</Text>
            <Text style={styles.title}>设置页</Text>
          </View>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>连接配置</Text>
            <Field label="机器人 IP" value={draftConfig.robotIp} onChangeText={(text) => setConfigField('robotIp', text)} />
            <Field label="rosbridge WebSocket" value={draftConfig.rosbridgeUrl} onChangeText={(text) => setConfigField('rosbridgeUrl', text)} />
            <Field label="摄像头视频地址" value={draftConfig.videoUrl} onChangeText={(text) => setConfigField('videoUrl', text)} />
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>Topic 配置</Text>
            <Field label="cmd_vel" value={draftTopics.cmdVel} onChangeText={(text) => setTopicField('cmdVel', text)} />
            <Field label="battery" value={draftTopics.battery} onChangeText={(text) => setTopicField('battery', text)} />
            <Field label="odom" value={draftTopics.odom} onChangeText={(text) => setTopicField('odom', text)} />
            <Field label="scan" value={draftTopics.scan} onChangeText={(text) => setTopicField('scan', text)} />
            <Field label="cartographer_map" value={draftTopics.map} onChangeText={(text) => setTopicField('map', text)} />
            <Field label="tf" value={draftTopics.tf} onChangeText={(text) => setTopicField('tf', text)} />
            <Field label="tf_static" value={draftTopics.tfStatic} onChangeText={(text) => setTopicField('tfStatic', text)} />
            <Field label="move_base_simple/goal" value={draftTopics.goal} onChangeText={(text) => setTopicField('goal', text)} />
            <Field label="robot_status" value={draftTopics.robotStatus} onChangeText={(text) => setTopicField('robotStatus', text)} />
            <Field label="voice_cmd" value={draftTopics.voiceCmd} onChangeText={(text) => setTopicField('voiceCmd', text)} />
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>连接模式</Text>
            <View style={styles.modeRow}>
              <ModeButton
                label="Mock 模式"
                active={draftConfig.connectionMode === 'mock'}
                onPress={() => setConfigField('connectionMode', 'mock')}
              />
              <ModeButton
                label="ROSBridge 模式"
                active={draftConfig.connectionMode === 'rosbridge'}
                onPress={() => setConfigField('connectionMode', 'rosbridge')}
                disabledLabel="暂未开放"
              />
            </View>
          </GlassCard>

          <View style={styles.actions}>
            <ControlButton label="保存设置" icon="✓" onPress={save} />
            <ControlButton label="恢复默认" icon="↺" variant="secondary" onPress={reset} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function Field({
  label,
  value,
  onChangeText
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={colors.subtle}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

function ModeButton({
  label,
  active,
  onPress,
  disabledLabel
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  disabledLabel?: string;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.modeButton, active && styles.modeButtonActive]}>
      <Text style={[styles.modeText, active && styles.modeTextActive]}>{label}</Text>
      {disabledLabel ? <Text style={styles.modeSub}>{disabledLabel}</Text> : <Text style={styles.modeSub}>推荐</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  content: {
    padding: 18,
    paddingBottom: 28,
    gap: 16
  },
  kicker: {
    color: colors.cyan,
    fontSize: 11,
    fontWeight: '900'
  },
  title: {
    ...typography.title,
    color: colors.text
  },
  panel: {
    marginTop: 2
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text,
    marginBottom: 14
  },
  field: {
    marginBottom: 13
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 7
  },
  input: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    color: colors.text,
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '700'
  },
  modeRow: {
    flexDirection: 'row',
    gap: 12
  },
  modeButton: {
    flex: 1,
    minHeight: 72,
    borderRadius: 18,
    padding: 12,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)'
  },
  modeButtonActive: {
    backgroundColor: 'rgba(47,107,255,0.08)',
    borderColor: 'rgba(47,107,255,0.22)'
  },
  modeText: {
    color: colors.text,
    fontWeight: '900',
    fontSize: 15
  },
  modeTextActive: {
    color: colors.blue
  },
  modeSub: {
    color: colors.muted,
    fontWeight: '800',
    fontSize: 12,
    marginTop: 6
  },
  actions: {
    flexDirection: 'row',
    gap: 12
  }
});
