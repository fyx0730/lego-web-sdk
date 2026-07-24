/**
 * Pluggable BLE transport — mirrors the Python package's BLETransport idea:
 * Device APIs stay stable; swap Mock ↔ WebBluetooth (or a future bridge).
 */

export type DeviceKind =
  | "single-motor"
  | "double-motor"
  | "color-sensor"
  | "controller";

export interface ConnectFilters {
  deviceName?: string;
  deviceMac?: string;
  cardColor?: number;
  cardSerial?: string;
}

export interface ScannedDevice {
  id: string;
  name?: string;
  kind: DeviceKind;
  cardColor?: number;
  cardSerial?: string;
}

export type NotificationHandler = (payload: Uint8Array) => void;
export type DisconnectHandler = () => void;

export interface TransportConnection {
  deviceId: string;
  kind: DeviceKind;
}

/**
 * Low-level transport contract.
 * Implementations: MockTransport (dev), WebBluetoothTransport (browser).
 */
export interface Transport {
  readonly name: string;

  scan(
    kind: DeviceKind,
    filters?: ConnectFilters,
    timeoutMs?: number,
  ): Promise<ScannedDevice[]>;

  connect(
    kind: DeviceKind,
    filters?: ConnectFilters,
    handlers?: {
      onNotification?: NotificationHandler;
      onDisconnect?: DisconnectHandler;
    },
  ): Promise<TransportConnection>;

  /** Send a raw RPC / protocol frame (already encoded). */
  send(connection: TransportConnection, message: Uint8Array): Promise<void>;

  disconnect(connection: TransportConnection): Promise<void>;

  shutdownAll(): Promise<void>;

  /**
   * Optional: map high-level method → wire bytes.
   * Mock omits this (DeviceBase falls back to JSON mock frames).
   * WebBluetooth provides real RPC packing.
   */
  encodeCommand?(method: string, args?: Record<string, unknown>): Uint8Array;

  /** Optional: wait until a notify frame with this opcode arrives. */
  waitForOpcode?(opcode: number, timeoutMs?: number): Promise<Uint8Array>;
}

/** Encode a high-level command for MockTransport (not the real LEGO RPC wire format). */
export function encodeMockCommand(
  method: string,
  args: Record<string, unknown> = {},
): Uint8Array {
  const text = JSON.stringify({ method, args, t: Date.now() });
  return new TextEncoder().encode(text);
}

export function decodeMockCommand(message: Uint8Array): {
  method: string;
  args: Record<string, unknown>;
} {
  const parsed = JSON.parse(new TextDecoder().decode(message)) as {
    method: string;
    args?: Record<string, unknown>;
  };
  return { method: parsed.method, args: parsed.args ?? {} };
}
