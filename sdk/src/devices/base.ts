import { PROGRAM_ACTION_START } from "../constants.js";
import { resultOpcodeForMethod } from "../protocol/opcodes.js";
import type {
  ConnectFilters,
  DeviceKind,
  Transport,
  TransportConnection,
} from "../transport/types.js";
import { encodeMockCommand } from "../transport/types.js";

export type DeviceNotificationCallback = (data: Uint8Array) => void;

export interface DeviceOptions {
  transport?: Transport;
}

let defaultTransport: Transport | undefined;

export function setDefaultTransport(transport: Transport): void {
  defaultTransport = transport;
}

export function getDefaultTransport(): Transport | undefined {
  return defaultTransport;
}

function concatFrames(frames: Uint8Array[]): Uint8Array {
  const total = frames.reduce((n, f) => n + f.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const f of frames) {
    out.set(f, o);
    o += f.length;
  }
  return out;
}

/**
 * Shared connect / disconnect / send plumbing for all hardware classes.
 */
export abstract class DeviceBase {
  abstract readonly kind: DeviceKind;

  protected transport: Transport;
  protected connection: TransportConnection | null = null;
  protected notificationCallback: DeviceNotificationCallback | null = null;
  private batchBuffer: Uint8Array[] | null = null;

  get connected(): boolean {
    return this.connection !== null;
  }

  get deviceId(): string | null {
    return this.connection?.deviceId ?? null;
  }

  constructor(options: DeviceOptions = {}) {
    const transport = options.transport ?? defaultTransport;
    if (!transport) {
      throw new Error(
        `${this.constructor.name}: pass { transport } or call setDefaultTransport(...) first`,
      );
    }
    this.transport = transport;
  }

  async connect(
    filters: ConnectFilters = {},
    _options?: { deviceNotificationDelay?: number },
  ): Promise<void> {
    void _options;
    this.connection = await this.transport.connect(this.kind, filters, {
      onNotification: (payload) => {
        this.applyNotification(payload);
        this.notificationCallback?.(payload);
      },
      onDisconnect: () => {
        this.connection = null;
      },
    });
    // LED / beep RPCs need an active program session on many firmwares.
    await this.programFlowNotification(PROGRAM_ACTION_START, { blocking: false });
  }

  protected applyNotification(_payload: Uint8Array): void {}

  async disconnect(): Promise<void> {
    if (!this.connection) return;
    await this.transport.disconnect(this.connection);
    this.connection = null;
  }

  setNotificationCallback(callback: DeviceNotificationCallback | null): void {
    this.notificationCallback = callback;
  }

  async search(
    filters?: ConnectFilters,
    timeoutMs = 5000,
  ): Promise<Awaited<ReturnType<Transport["scan"]>>> {
    return this.transport.scan(this.kind, filters, timeoutMs);
  }

  /** Python: `light_color(color, ...)` */
  async lightColor(
    color: number,
    options: { pattern?: number; intensity?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("light_color", {
      color,
      pattern: options.pattern ?? 0,
      intensity: options.intensity ?? 100,
      blocking: options.blocking ?? true,
    });
  }

  /** Python: `beep(...)` */
  async beep(
    options: {
      pattern?: number;
      frequency?: number;
      count?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    await this.sendCommand("beep", {
      pattern: options.pattern ?? 0,
      frequency: options.frequency ?? 440,
      count: options.count ?? 1,
      blocking: options.blocking ?? true,
    });
  }

  /** Python: `stop_beep(...)` */
  async stopBeep(options: { blocking?: boolean } = {}): Promise<void> {
    await this.sendCommand("stop_beep", {
      blocking: options.blocking ?? true,
    });
  }

  /** Python: `program_flow_notification(action, ...)` */
  async programFlowNotification(
    action: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("program_flow_notification", {
      action,
      blocking: options.blocking ?? false,
    });
  }

  /** Python: `device_notification_request(delay_ms, ...)` */
  async deviceNotificationRequest(
    delayMs: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("device_notification_request", {
      delay_ms: delayMs,
      blocking: options.blocking ?? true,
    });
  }

  /** Python: `begin_batch()` — client-side queue (motor commands only). */
  beginBatch(): void {
    this.batchBuffer = [];
  }

  /** Python: `end_batch()` — flush queued frames in one BLE write. */
  async endBatch(options: { blocking?: boolean } = {}): Promise<void> {
    if (!this.batchBuffer) return;
    if (!this.connection) {
      this.batchBuffer = null;
      throw new Error(`${this.constructor.name}: not connected`);
    }
    const frames = this.batchBuffer;
    this.batchBuffer = null;
    if (frames.length === 0) return;
    await this.transport.send(this.connection, concatFrames(frames));
    void options;
  }

  /** Python: `cancel_batch()` */
  cancelBatch(): number {
    const n = this.batchBuffer?.length ?? 0;
    this.batchBuffer = null;
    return n;
  }

  protected async sendCommand(
    method: string,
    args: Record<string, unknown> = {},
  ): Promise<void> {
    if (!this.connection) {
      throw new Error(`${this.constructor.name}: not connected`);
    }

    if (this.batchBuffer && method.startsWith("movement_")) {
      throw new Error(
        "Movement commands cannot be called inside a batch. Use motor_* commands instead.",
      );
    }

    const blocking = args.blocking !== false;
    const frame =
      this.transport.encodeCommand?.(method, args) ??
      encodeMockCommand(method, args);

    if (this.batchBuffer) {
      this.batchBuffer.push(frame);
      return;
    }

    const resultOpcode = resultOpcodeForMethod(method);
    const waitForOpcode = this.transport.waitForOpcode;
    let waitPromise: Promise<Uint8Array> | undefined;
    if (blocking && resultOpcode != null && waitForOpcode) {
      const degrees = Number(args.degrees ?? 0);
      const timeMs = Number(args.time_ms ?? 0);
      const quickRpc =
        method === "light_color" ||
        method === "beep" ||
        method === "stop_beep" ||
        method === "device_notification_request";
      const timeoutMs = quickRpc
        ? 5_000
        : Math.max(15_000, Math.abs(degrees) * 50 + 5_000, timeMs + 5_000);
      waitPromise = waitForOpcode.call(this.transport, resultOpcode, timeoutMs);
    }

    await this.transport.send(this.connection, frame);
    if (waitPromise) await waitPromise;
  }
}
