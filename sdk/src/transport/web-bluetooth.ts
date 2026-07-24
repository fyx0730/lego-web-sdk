import {
  decodeInfoResponse,
  encodeDeviceNotificationRequest,
  encodeInfoRequest,
  encodeRpcCommand,
  type InfoResponse,
} from "../protocol/codec.js";
import { splitNotifyFrames } from "../protocol/frames.js";
import {
  DEVICE_NOTIFICATION_RESPONSE,
  INFO_RESPONSE,
} from "../protocol/opcodes.js";
import {
  NOTIFY_UUID,
  PRODUCT_GROUP_DEVICE_COLOR_SENSOR,
  PRODUCT_GROUP_DEVICE_CONTROLLER,
  PRODUCT_GROUP_DEVICE_DOUBLE_MOTOR,
  PRODUCT_GROUP_DEVICE_SINGLE_MOTOR,
  RPC_VERSION,
  SERVICE_UUID,
  WRITE_UUID,
} from "../protocol/uuids.js";
import type {
  ConnectFilters,
  DeviceKind,
  DisconnectHandler,
  NotificationHandler,
  ScannedDevice,
  Transport,
  TransportConnection,
} from "./types.js";

type BluetoothNavigator = Navigator & {
  bluetooth: {
    requestDevice(options: {
      filters?: Array<{ services?: string[]; namePrefix?: string }>;
      optionalServices?: string[];
      acceptAllDevices?: boolean;
    }): Promise<BluetoothDeviceLike>;
  };
};

interface BluetoothDeviceLike extends EventTarget {
  id: string;
  name?: string;
  gatt?: {
    connected: boolean;
    connect(): Promise<BluetoothRemoteGATTServerLike>;
    disconnect(): void;
  };
}

interface BluetoothRemoteGATTServerLike {
  connected: boolean;
  connect(): Promise<BluetoothRemoteGATTServerLike>;
  getPrimaryService(uuid: string): Promise<BluetoothRemoteGATTServiceLike>;
  device: BluetoothDeviceLike;
}

interface BluetoothRemoteGATTServiceLike {
  getCharacteristic(uuid: string): Promise<BluetoothRemoteGATTCharacteristicLike>;
}

interface BluetoothRemoteGATTCharacteristicLike extends EventTarget {
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  writeValue?(value: BufferSource): Promise<void>;
  startNotifications(): Promise<BluetoothRemoteGATTCharacteristicLike>;
  stopNotifications(): Promise<BluetoothRemoteGATTCharacteristicLike>;
  value?: DataView;
}

interface LiveConnection extends TransportConnection {
  device: BluetoothDeviceLike;
  server: BluetoothRemoteGATTServerLike;
  writeChar: BluetoothRemoteGATTCharacteristicLike;
  notifyChar: BluetoothRemoteGATTCharacteristicLike;
  onNotification?: NotificationHandler;
  onDisconnect?: DisconnectHandler;
  info?: InfoResponse;
}

export interface WebBluetoothTransportOptions {
  /** Reject connect if INFO_RESPONSE productGroupDevice mismatches kind. Default true. */
  enforceProductGroup?: boolean;
  /** Warn (default) or throw when RPC version ≠ package expectation. */
  rpcVersionMode?: "warn" | "throw" | "ignore";
  /** Default timeout waiting for RPC result notify. */
  defaultTimeoutMs?: number;
}

/**
 * Browser Web Bluetooth transport (Chrome / Edge, HTTPS or localhost).
 *
 * Connect skeleton: requestDevice(fd02) → GATT → notify → INFO_REQUEST handshake.
 * Command encoding uses `encodeRpcCommand` (official-aligned frames).
 */
export class WebBluetoothTransport implements Transport {
  readonly name = "web-bluetooth";

  private readonly enforceProductGroup: boolean;
  private readonly rpcVersionMode: "warn" | "throw" | "ignore";
  private readonly defaultTimeoutMs: number;
  private readonly live = new Map<string, LiveConnection>();
  /** FIFO waiters per opcode (matches official Python deque). */
  private readonly waiters = new Map<
    number,
    Array<{
      resolve: (p: Uint8Array) => void;
      reject: (e: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }>
  >();

  constructor(options: WebBluetoothTransportOptions = {}) {
    this.enforceProductGroup = options.enforceProductGroup ?? true;
    this.rpcVersionMode = options.rpcVersionMode ?? "warn";
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? 15_000;
  }

  encodeCommand(method: string, args: Record<string, unknown> = {}): Uint8Array {
    return encodeRpcCommand(method, args);
  }

  async scan(
    _kind: DeviceKind,
    _filters?: ConnectFilters,
    _timeoutMs?: number,
  ): Promise<ScannedDevice[]> {
    this.assertBrowser();
    // Web Bluetooth has no background scan API like bleak; selection happens in connect().
    return [];
  }

  async connect(
    kind: DeviceKind,
    _filters?: ConnectFilters,
    handlers?: {
      onNotification?: NotificationHandler;
      onDisconnect?: DisconnectHandler;
    },
  ): Promise<TransportConnection> {
    this.assertBrowser();

    const nav = navigator as BluetoothNavigator;
    // Must run from a user gesture (button click).
    const device = await nav.bluetooth.requestDevice({
      filters: [{ services: [SERVICE_UUID] }],
      optionalServices: [SERVICE_UUID],
    });

    if (!device.gatt) {
      throw new Error("WebBluetoothTransport: device has no GATT");
    }

    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(SERVICE_UUID);
    const writeChar = await service.getCharacteristic(WRITE_UUID);
    const notifyChar = await service.getCharacteristic(NOTIFY_UUID);

    const live: LiveConnection = {
      deviceId: device.id,
      kind,
      device,
      server,
      writeChar,
      notifyChar,
      onNotification: handlers?.onNotification,
      onDisconnect: handlers?.onDisconnect,
    };

    const onGattDisconnected = () => {
      this.live.delete(device.id);
      this.rejectAllWaiters(new Error("Device disconnected"));
      handlers?.onDisconnect?.();
    };
    device.addEventListener("gattserverdisconnected", onGattDisconnected);

    const onNotify = (event: Event) => {
      const target = event.target as BluetoothRemoteGATTCharacteristicLike;
      const value = target.value;
      if (!value) return;
      const raw = new Uint8Array(
        value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength),
      );
      // One GATT notify may contain DEVICE_NOTIFICATION + RPC result back-to-back.
      for (const payload of splitNotifyFrames(raw)) {
        live.onNotification?.(payload);
        this.resolveWaiter(payload[0]!, payload);
      }
    };
    notifyChar.addEventListener("characteristicvaluechanged", onNotify);
    await notifyChar.startNotifications();

    this.live.set(device.id, live);

    // Register waiter before write to avoid missing a fast INFO_RESPONSE.
    const infoWait = this.waitForOpcode(INFO_RESPONSE, 8_000);
    await this.writeRaw(live, encodeInfoRequest());
    const infoPayload = await infoWait;
    const info = decodeInfoResponse(infoPayload);
    live.info = info;
    this.checkRpcVersion(info);
    this.checkProductGroup(kind, info);

    // Enable periodic DEVICE_NOTIFICATION (position / speed), like official connect().
    const notifWait = this.waitForOpcode(DEVICE_NOTIFICATION_RESPONSE, 5_000);
    await this.writeRaw(live, encodeDeviceNotificationRequest(100));
    await notifWait;

    return live;
  }

  async send(connection: TransportConnection, message: Uint8Array): Promise<void> {
    const live = this.requireLive(connection.deviceId);
    await this.writeRaw(live, message);
  }

  async waitForOpcode(opcode: number, timeoutMs = this.defaultTimeoutMs): Promise<Uint8Array> {
    return new Promise<Uint8Array>((resolve, reject) => {
      const entry = {
        resolve: (payload: Uint8Array) => {
          clearTimeout(entry.timer);
          resolve(payload);
        },
        reject: (err: Error) => {
          clearTimeout(entry.timer);
          reject(err);
        },
        timer: setTimeout(() => {
          const q = this.waiters.get(opcode);
          if (q) {
            const idx = q.indexOf(entry);
            if (idx >= 0) q.splice(idx, 1);
            if (q.length === 0) this.waiters.delete(opcode);
          }
          reject(new Error(`Timeout waiting for opcode ${opcode}`));
        }, timeoutMs),
      };

      const q = this.waiters.get(opcode) ?? [];
      q.push(entry);
      this.waiters.set(opcode, q);
    });
  }

  async disconnect(connection: TransportConnection): Promise<void> {
    const live = this.live.get(connection.deviceId);
    if (!live) return;
    try {
      await live.notifyChar.stopNotifications().catch(() => undefined);
    } finally {
      live.device.gatt?.disconnect();
      this.live.delete(connection.deviceId);
    }
  }

  async shutdownAll(): Promise<void> {
    for (const id of [...this.live.keys()]) {
      await this.disconnect({ deviceId: id, kind: "single-motor" });
    }
    this.rejectAllWaiters(new Error("shutdownAll"));
  }

  /** Last INFO_RESPONSE for a connection (if handshake completed). */
  getInfo(connection: TransportConnection): InfoResponse | undefined {
    return this.live.get(connection.deviceId)?.info;
  }

  static isSupported(): boolean {
    return (
      typeof navigator !== "undefined" &&
      typeof (navigator as Navigator & { bluetooth?: unknown }).bluetooth !==
        "undefined"
    );
  }

  private async writeRaw(live: LiveConnection, message: Uint8Array): Promise<void> {
    const { writeChar } = live;
    // Copy into a plain ArrayBuffer view for DOM BufferSource typing.
    const bytes = new Uint8Array(message);
    if (writeChar.writeValueWithoutResponse) {
      await writeChar.writeValueWithoutResponse(bytes);
    } else if (writeChar.writeValue) {
      await writeChar.writeValue(bytes);
    } else {
      throw new Error("WebBluetoothTransport: characteristic is not writable");
    }
  }

  private requireLive(deviceId: string): LiveConnection {
    const live = this.live.get(deviceId);
    if (!live) throw new Error(`WebBluetoothTransport: not connected (${deviceId})`);
    return live;
  }

  private checkRpcVersion(info: InfoResponse): void {
    if (this.rpcVersionMode === "ignore") return;
    const match =
      info.rpcMajor === RPC_VERSION.major &&
      info.rpcMinor === RPC_VERSION.minor &&
      info.rpcBuild === RPC_VERSION.build;
    if (match) return;
    const msg =
      `RPC version mismatch: device=${info.rpcMajor}.${info.rpcMinor}.${info.rpcBuild}, ` +
      `expected=${RPC_VERSION.major}.${RPC_VERSION.minor}.${RPC_VERSION.build}. ` +
      `Update firmware via Coding Canvas or adjust client.`;
    if (this.rpcVersionMode === "throw") throw new Error(msg);
    console.warn(`[WebBluetoothTransport] ${msg}`);
  }

  private checkProductGroup(kind: DeviceKind, info: InfoResponse): void {
    if (!this.enforceProductGroup) return;
    const expected: Record<DeviceKind, number> = {
      "single-motor": PRODUCT_GROUP_DEVICE_SINGLE_MOTOR,
      "double-motor": PRODUCT_GROUP_DEVICE_DOUBLE_MOTOR,
      "color-sensor": PRODUCT_GROUP_DEVICE_COLOR_SENSOR,
      controller: PRODUCT_GROUP_DEVICE_CONTROLLER,
    };
    const want = expected[kind];
    if (info.productGroupDevice !== want) {
      throw new Error(
        `Expected ${kind} (productGroupDevice=${want}), got ${info.productGroupDevice}`,
      );
    }
  }

  private resolveWaiter(opcode: number, payload: Uint8Array): void {
    const q = this.waiters.get(opcode);
    if (!q?.length) return;
    const waiter = q.shift()!;
    if (q.length === 0) this.waiters.delete(opcode);
    waiter.resolve(payload);
  }

  private rejectAllWaiters(err: Error): void {
    for (const [, q] of this.waiters) {
      for (const w of q) w.reject(err);
    }
    this.waiters.clear();
  }

  private assertBrowser(): void {
    if (!WebBluetoothTransport.isSupported()) {
      throw new Error(
        "Web Bluetooth is not available (need Chromium + HTTPS/localhost).",
      );
    }
  }
}
