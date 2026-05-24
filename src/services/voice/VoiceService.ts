export interface VoiceService {
  startVoiceRecognition(): Promise<string>;
  stopVoiceRecognition(): Promise<void>;
  handleVoiceCommand(text: string): void;
}
