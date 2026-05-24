import { VoiceService } from './VoiceService';

const mockCommands = ['前进', '停止', '左转', '右转', '后退', '急停'];

export class MockVoiceService implements VoiceService {
  async startVoiceRecognition(): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 420));
    return mockCommands[Math.floor(Math.random() * mockCommands.length)];
  }

  async stopVoiceRecognition(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 120));
  }

  handleVoiceCommand(text: string): void {
    console.log('[MOCK VOICE COMMAND]', text);
  }
}
