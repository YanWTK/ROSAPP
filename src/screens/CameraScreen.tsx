import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlButton } from '../components/ControlButton';
import { GlassCard } from '../components/GlassCard';
import { MetricCard } from '../components/MetricCard';
import { StatusBadge } from '../components/StatusBadge';
import { VideoStream } from '../components/VideoStream';
import { useRobotConnection } from '../hooks/useRobotConnection';
import { useRobotStatus } from '../hooks/useRobotStatus';
import { VideoService, VideoSource } from '../services/video/VideoService';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

export function CameraScreen() {
  const { config } = useRobotConnection();
  const { status } = useRobotStatus();
  const videoService = useMemo(() => new VideoService(config.videoUrl), [config.videoUrl]);
  const sources = useMemo(() => videoService.getReservedSources(config.robotIp), [config.robotIp, videoService]);
  const [activeSource, setActiveSource] = useState<VideoSource>(sources[0]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    setActiveSource(sources[0]);
    setLoadError(false);
  }, [sources]);

  const streamUrl = activeSource?.url ?? config.videoUrl;

  return (
    <LinearGradient colors={[colors.background, '#FFFFFF', '#F7F8FA'] as const} style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>视觉流</Text>
              <Text style={styles.title}>摄像头</Text>
            </View>
            <StatusBadge label={status.videoOnline ? '视频在线' : '视频离线'} tone={status.videoOnline ? 'green' : 'red'} />
          </View>

          <GlassCard style={styles.videoPanel} glow>
            <View style={styles.videoHeader}>
              <View>
                <Text style={styles.videoTitle}>{activeSource?.label ?? '摄像头'}</Text>
                <Text style={styles.videoTopic}>{streamUrl}</Text>
                <Text style={styles.videoHint}>画面按 4:3 显示，适合 640 × 480</Text>
              </View>
              <StatusBadge label="实时" tone={loadError ? 'red' : 'green'} />
            </View>

            <View style={styles.videoFrame}>
              {loadError ? (
                <View style={styles.videoFallback}>
                  <Text style={styles.fallbackTitle}>视频加载失败</Text>
                  <Text style={styles.fallbackText}>请确认 web_video_server 正在运行，地址可以在浏览器中直接打开。</Text>
                </View>
              ) : (
                <VideoStream key={streamUrl} uri={streamUrl} onError={() => setLoadError(true)} onLoad={() => setLoadError(false)} />
              )}
            </View>
          </GlassCard>

          <View style={styles.metricsGrid}>
            <MetricCard label="FPS" value={`${status.fps}`} accent={colors.green} />
            <MetricCard label="分辨率" value={status.resolution} accent={colors.blue} />
            <MetricCard label="延迟" value={`${status.videoLatency} ms`} accent={colors.yellow} />
            <MetricCard
              label="源状态"
              value={status.videoOnline ? '在线' : '离线'}
              accent={status.videoOnline ? colors.green : colors.red}
            />
          </View>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>摄像头切换</Text>
            <View style={styles.sourceGrid}>
              {sources.map((source) => (
                <Pressable
                  key={source.label}
                  onPress={() => setActiveSource(source)}
                  style={[styles.sourceButton, activeSource?.label === source.label && styles.sourceActive]}
                >
                  <Text style={[styles.sourceText, activeSource?.label === source.label && styles.sourceTextActive]}>
                    {source.label}
                  </Text>
                  <Text style={styles.sourceTopicSmall}>{source.topic}</Text>
                </Pressable>
              ))}
            </View>
          </GlassCard>

          <GlassCard style={styles.panel} glow>
            <Text style={styles.sectionTitle}>视频工具</Text>
            <View style={styles.buttonGrid}>
              <ControlButton label="截图" icon="◻" variant="secondary" onPress={() => console.log('[MOCK CAMERA] screenshot reserved')} />
              <ControlButton label="录制" icon="●" variant="secondary" onPress={() => console.log('[MOCK CAMERA] record reserved')} />
            </View>
            <View style={styles.buttonGrid}>
              <ControlButton label="全屏" icon="⤢" onPress={() => console.log('[MOCK CAMERA] fullscreen reserved')} />
              <ControlButton label="重连视频" icon="↺" variant="stop" onPress={() => setLoadError(false)} />
            </View>
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  content: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 10
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  videoPanel: {
    gap: 8
  },
  videoHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12
  },
  videoTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900'
  },
  videoTopic: {
    marginTop: 6,
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  videoFrame: {
    aspectRatio: 4 / 3,
    width: '88%',
    maxWidth: 320,
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#E9EDF5',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)'
  },
  videoHint: {
    marginTop: 6,
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700'
  },
  webview: {
    flex: 1,
    backgroundColor: '#E9EDF5'
  },
  videoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    backgroundColor: '#FFFFFF'
  },
  fallbackTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900'
  },
  fallbackText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 18
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  panel: {
    marginTop: 2
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text,
    marginBottom: 10
  },
  sourceGrid: {
    gap: 8
  },
  sourceButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)'
  },
  sourceActive: {
    backgroundColor: 'rgba(47,107,255,0.08)',
    borderColor: 'rgba(47,107,255,0.22)'
  },
  sourceText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900'
  },
  sourceTextActive: {
    color: colors.blue
  },
  sourceTopicSmall: {
    color: colors.muted,
    marginTop: 5,
    fontSize: 12,
    fontWeight: '700'
  },
  buttonGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8
  }
});
