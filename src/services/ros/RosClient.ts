import {
  RosbridgeCallServiceMessage,
  RosbridgePublishMessage,
  RosbridgeServiceResponseMessage,
  RosbridgeSubscribeMessage,
  RosbridgeUnsubscribeMessage
} from '../../types/ros';
import { logger } from '../../utils/logger';

type RosMessageHandler = (message: any, raw: any) => void;
type ServiceResolver = {
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
  timer: ReturnType<typeof setTimeout>;
};

export class RosClient {
  private socket: WebSocket | null = null;
  private connected = false;
  private connectPromise: Promise<void> | null = null;
  private outboundQueue: string[] = [];
  private subscriptions = new Map<string, Set<RosMessageHandler>>();
  private pendingServices = new Map<string, ServiceResolver>();
  private requestCounter = 0;

  constructor(private url: string) {}

  async connect(): Promise<void> {
    if (this.isConnected()) {
      return;
    }

    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = new Promise<void>((resolve, reject) => {
      try {
        const socket = new WebSocket(this.url);
        this.socket = socket;

        socket.onopen = () => {
          this.connected = true;
          this.flushQueue();
          resolve();
        };

        socket.onerror = () => {
          logger.error('RosClient websocket error', this.url);
          if (!this.connected) {
            reject(new Error(`Failed to connect to rosbridge: ${this.url}`));
          }
        };

        socket.onclose = () => {
          this.connected = false;
        };

        socket.onmessage = (event) => {
          this.handleMessage(event.data);
        };
      } catch (error) {
        reject(error);
      }
    }).finally(() => {
      this.connectPromise = null;
    });

    return this.connectPromise;
  }

  disconnect(): void {
    this.outboundQueue = [];
    this.connected = false;
    this.socket?.close();
    this.socket = null;
  }

  isConnected(): boolean {
    return this.connected && this.socket?.readyState === WebSocket.OPEN;
  }

  publish<T>(topic: string, msg: T): void {
    const payload: RosbridgePublishMessage<T> = { op: 'publish', topic, msg };
    this.send(payload);
  }

  subscribe(topic: string, callback?: RosMessageHandler): void {
    if (callback) {
      const handlers = this.subscriptions.get(topic) ?? new Set<RosMessageHandler>();
      handlers.add(callback);
      this.subscriptions.set(topic, handlers);
    }

    const payload: RosbridgeSubscribeMessage = { op: 'subscribe', topic };
    this.send(payload);
  }

  unsubscribe(topic: string): void {
    this.subscriptions.delete(topic);
    const payload: RosbridgeUnsubscribeMessage = { op: 'unsubscribe', topic };
    this.send(payload);
  }

  async callService<TResponse = unknown>(
    service: string,
    args: Record<string, unknown> = {},
    timeoutMs = 10000
  ): Promise<TResponse> {
    if (!this.isConnected()) {
      await this.connect();
    }

    const id = `service-${Date.now()}-${++this.requestCounter}`;
    const payload: RosbridgeCallServiceMessage = { op: 'call_service', service, args, id };

    return new Promise<TResponse>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingServices.delete(id);
        reject(new Error(`Service call timed out: ${service}`));
      }, timeoutMs);

      this.pendingServices.set(id, {
        resolve: (value) => resolve(value as TResponse),
        reject,
        timer
      });

      this.send(payload);
    });
  }

  private send(message: unknown): void {
    const encoded = JSON.stringify(message);
    if (this.isConnected()) {
      this.socket?.send(encoded);
      return;
    }

    this.outboundQueue.push(encoded);
  }

  private flushQueue(): void {
    if (!this.isConnected()) {
      return;
    }

    while (this.outboundQueue.length > 0) {
      const message = this.outboundQueue.shift();
      if (message) {
        this.socket?.send(message);
      }
    }
  }

  private handleMessage(data: any): void {
    let payload: any = data;
    if (typeof data === 'string') {
      try {
        payload = JSON.parse(data);
      } catch (error) {
        logger.warn('RosClient received non-JSON payload', data);
        return;
      }
    }

    if (!payload || typeof payload !== 'object') {
      return;
    }

    if (payload.op === 'service_response') {
      this.handleServiceResponse(payload as RosbridgeServiceResponseMessage);
      return;
    }

    const topic = payload.topic as string | undefined;
    if (!topic || !this.subscriptions.has(topic)) {
      return;
    }

    const handlers = this.subscriptions.get(topic);
    const message = payload.msg ?? payload;
    handlers?.forEach((handler) => handler(message, payload));
  }

  private handleServiceResponse(payload: RosbridgeServiceResponseMessage): void {
    if (!payload.id || !this.pendingServices.has(payload.id)) {
      return;
    }

    const pending = this.pendingServices.get(payload.id);
    if (!pending) {
      return;
    }

    clearTimeout(pending.timer);
    this.pendingServices.delete(payload.id);

    if (payload.result === false || payload.error) {
      pending.reject(new Error(payload.error ?? `Service response failed: ${payload.service}`));
      return;
    }

    pending.resolve(payload.values ?? payload);
  }
}
