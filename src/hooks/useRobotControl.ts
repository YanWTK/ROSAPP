import { useRobotContext } from './RobotProvider';

export function useRobotControl() {
  const {
    executeCommand,
    publishCmdVel,
    publishVoiceCommand,
    emergencyStop,
    setMovementMode,
    startMapping,
    saveMapping,
    stopMapping,
    status
  } = useRobotContext();

  return {
    executeCommand,
    publishCmdVel,
    publishVoiceCommand,
    emergencyStop,
    setMovementMode,
    startMapping,
    saveMapping,
    stopMapping,
    mode: status.mode
  };
}
