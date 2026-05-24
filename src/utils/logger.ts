export const logger = {
  info: (...args: unknown[]) => console.log('[RoboPilot]', ...args),
  warn: (...args: unknown[]) => console.warn('[RoboPilot]', ...args),
  error: (...args: unknown[]) => console.error('[RoboPilot]', ...args),
  mockPublish: (topic: string, payload: unknown) =>
    console.log(`[MOCK ROS PUBLISH] ${topic}`, payload),
  mockService: (service: string, payload: unknown) =>
    console.log(`[MOCK ROS SERVICE] ${service}`, payload),
  mockSubscribe: (topic: string) => console.log(`[MOCK ROS SUBSCRIBE] ${topic}`),
  mockUnsubscribe: (topic: string) => console.log(`[MOCK ROS UNSUBSCRIBE] ${topic}`)
};
