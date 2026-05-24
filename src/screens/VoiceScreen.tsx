import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { useRobotControl } from '../hooks/useRobotControl';
import { MockVoiceService } from '../services/voice/MockVoiceService';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { commandToChinese, mapVoiceTextToCommand } from '../utils/commandMapper';

type ChatRole = 'assistant' | 'user' | 'robot';

type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  meta?: string;
};

const quickCommands = ['前进', '后退', '左转', '右转', '停止', '急停'];

export function VoiceScreen() {
  const voiceService = useMemo(() => new MockVoiceService(), []);
  const { executeCommand, publishVoiceCommand, setMovementMode } = useRobotControl();
  const [listening, setListening] = useState(false);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: '你好，我是小瓜助手的语音控制页。你可以直接打字，也可以点麦克风说出指令。',
      meta: '提示'
    },
    {
      id: 'hint',
      role: 'assistant',
      text: '支持前进、后退、左转、右转、停止、急停；后期也可以扩展成去厨房、回充电座这类家庭任务。',
      meta: '支持中文模糊匹配'
    }
  ]);

  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const pushMessage = (message: Omit<ChatMessage, 'id'>) => {
    setMessages((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random()}`,
        ...message
      }
    ]);
  };

  const handleCommandText = (text: string, sourceMeta: string) => {
    setMovementMode('voice');
    pushMessage({ role: 'user', text, meta: sourceMeta });
    const command = mapVoiceTextToCommand(text);
    if (command) {
      executeCommand(command, 0.55, `语音：${text}`);
      publishVoiceCommand(text);
      pushMessage({
        role: 'robot',
        text: `已执行：${commandToChinese(command)}`,
        meta: `映射为 ${command}`
      });
    } else {
      pushMessage({
        role: 'robot',
        text: '这句话暂时没映射到动作，可以试试“前进”“左转”“停止”这类指令。',
        meta: '未匹配'
      });
    }
  };

  const submitTextCommand = () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      return;
    }
    setInputText('');
    handleCommandText(trimmed, '键入指令');
  };

  const startVoiceRecognition = async () => {
    if (listening) {
      return;
    }
    setListening(true);
    pushMessage({ role: 'assistant', text: '正在监听，请说出你的指令。', meta: '语音监听中' });
    const text = await voiceService.startVoiceRecognition();
    voiceService.handleVoiceCommand(text);
    handleCommandText(text, '语音识别');
    setListening(false);
  };

  const stopVoiceRecognition = async () => {
    await voiceService.stopVoiceRecognition();
    setListening(false);
    pushMessage({ role: 'assistant', text: '已停止监听。', meta: '语音已关闭' });
  };

  return (
    <LinearGradient colors={[colors.background, '#FFFFFF', '#F7F8FA'] as const} style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={12}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>语音对话</Text>
              <Text style={styles.title}>语音控制</Text>
            </View>
            <StatusBadge label={listening ? '正在监听' : '对话模式'} tone={listening ? 'green' : 'cyan'} />
          </View>

          <GlassCard style={styles.chatPanel} glow>
            <View style={styles.chatHeader}>
              <Text style={styles.sectionTitle}>指令对话</Text>
              <Text style={styles.sectionMeta}>打字和语音都可以发指令</Text>
            </View>

            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <ChatBubble item={item} />}
              contentContainerStyle={styles.chatList}
              showsVerticalScrollIndicator={false}
            />
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>快捷短语</Text>
            <View style={styles.quickRow}>
              {quickCommands.map((label) => (
                <Pressable key={label} onPress={() => setInputText(label)} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </GlassCard>

          <GlassCard style={styles.panel}>
            <Text style={styles.sectionTitle}>发送指令</Text>
            <View style={styles.inputRow}>
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                placeholder="例如：前进、左转、停止"
                placeholderTextColor={colors.subtle}
                style={styles.input}
                returnKeyType="send"
                onSubmitEditing={submitTextCommand}
              />
              <Pressable onPress={submitTextCommand} style={styles.sendButton}>
                <Text style={styles.sendIcon}>→</Text>
              </Pressable>
            </View>
          </GlassCard>

          <View style={styles.actionRow}>
            <Pressable
              onPress={listening ? stopVoiceRecognition : startVoiceRecognition}
              style={({ pressed }) => [styles.micButton, listening && styles.micActive, pressed && styles.micPressed]}
            >
              <Text style={styles.micIcon}>◉</Text>
              <Text style={styles.micText}>{listening ? '停止语音' : '开始语音'}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function ChatBubble({ item }: { item: ChatMessage }) {
  const isUser = item.role === 'user';
  const isRobot = item.role === 'robot';
  return (
    <View style={[styles.bubbleRow, isUser ? styles.rowRight : styles.rowLeft]}>
      <View
        style={[
          styles.bubble,
          item.role === 'assistant' && styles.assistantBubble,
          isUser && styles.userBubble,
          isRobot && styles.robotBubble
        ]}
      >
        <Text style={styles.bubbleText}>{item.text}</Text>
        {item.meta ? <Text style={styles.bubbleMeta}>{item.meta}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12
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
  chatPanel: {
    flex: 1,
    marginHorizontal: 18,
    marginBottom: 12,
    paddingBottom: 8
  },
  panel: {
    marginHorizontal: 18,
    marginBottom: 12
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text
  },
  sectionMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800'
  },
  chatList: {
    gap: 10,
    paddingBottom: 8
  },
  bubbleRow: {
    width: '100%',
    flexDirection: 'row'
  },
  rowLeft: {
    justifyContent: 'flex-start'
  },
  rowRight: {
    justifyContent: 'flex-end'
  },
  bubble: {
    maxWidth: '86%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.08)'
  },
  assistantBubble: {
    backgroundColor: 'rgba(47,107,255,0.06)',
    borderColor: 'rgba(47,107,255,0.12)'
  },
  userBubble: {
    backgroundColor: 'rgba(18,183,106,0.08)',
    borderColor: 'rgba(18,183,106,0.18)'
  },
  robotBubble: {
    backgroundColor: 'rgba(109,94,246,0.08)',
    borderColor: 'rgba(109,94,246,0.18)'
  },
  bubbleText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21
  },
  bubbleMeta: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 6
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  quickChip: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)'
  },
  quickChipText: {
    color: colors.text,
    fontWeight: '800'
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center'
  },
  input: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: colors.text,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '700'
  },
  sendButton: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(47,107,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(47,107,255,0.22)'
  },
  sendIcon: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900'
  },
  actionRow: {
    paddingHorizontal: 18,
    paddingBottom: 28
  },
  micButton: {
    minHeight: 64,
    borderRadius: 20,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(47,107,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(47,107,255,0.22)'
  },
  micActive: {
    backgroundColor: 'rgba(18,183,106,0.10)',
    borderColor: 'rgba(18,183,106,0.24)'
  },
  micPressed: {
    transform: [{ scale: 0.98 }]
  },
  micIcon: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900'
  },
  micText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900'
  }
});
