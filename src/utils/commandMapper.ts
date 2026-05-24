import { RobotCommand } from '../types/robot';

const commandKeywords: Array<{ command: RobotCommand; keywords: string[] }> = [
  { command: 'emergency_stop', keywords: ['急停', '紧急停止', '马上停', '危险'] },
  { command: 'forward', keywords: ['前进', '向前', '往前', 'forward'] },
  { command: 'backward', keywords: ['后退', '倒退', '向后', 'back'] },
  { command: 'left', keywords: ['左转', '向左', '左边', 'left'] },
  { command: 'right', keywords: ['右转', '向右', '右边', 'right'] },
  { command: 'stop', keywords: ['停止', '停下', '刹车', 'stop'] }
];

export function mapVoiceTextToCommand(text: string): RobotCommand | null {
  const normalized = text.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const matched = commandKeywords.find(({ keywords }) =>
    keywords.some((keyword) => normalized.includes(keyword.toLowerCase()))
  );

  return matched?.command ?? null;
}

export function commandToChinese(command: RobotCommand): string {
  const labels: Record<RobotCommand, string> = {
    forward: '前进',
    backward: '后退',
    left: '左转',
    right: '右转',
    stop: '停止',
    emergency_stop: '急停'
  };
  return labels[command];
}

export function commandToMotion(command: RobotCommand, speedRatio: number) {
  const speed = Math.max(0, Math.min(1, speedRatio));
  switch (command) {
    case 'forward':
      return { linearX: 0.6 * speed, angularZ: 0 };
    case 'backward':
      return { linearX: -0.45 * speed, angularZ: 0 };
    case 'left':
      return { linearX: 0, angularZ: 1.2 * speed };
    case 'right':
      return { linearX: 0, angularZ: -1.2 * speed };
    case 'stop':
    case 'emergency_stop':
      return { linearX: 0, angularZ: 0 };
    default:
      return { linearX: 0, angularZ: 0 };
  }
}
