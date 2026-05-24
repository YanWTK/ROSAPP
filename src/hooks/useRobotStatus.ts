import { useRobotContext } from './RobotProvider';

export function useRobotStatus() {
  const { status, recentCommands } = useRobotContext();
  return { status, recentCommands };
}
