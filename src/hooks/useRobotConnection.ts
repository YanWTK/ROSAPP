import { useRobotContext } from './RobotProvider';

export function useRobotConnection() {
  const {
    connected,
    connecting,
    connect,
    disconnect,
    config,
    topics,
    updateConfig,
    updateTopics,
    subscribeTopic,
    unsubscribeTopic
  } = useRobotContext();

  return {
    connected,
    connecting,
    connect,
    disconnect,
    config,
    topics,
    updateConfig,
    updateTopics,
    subscribeTopic,
    unsubscribeTopic
  };
}
