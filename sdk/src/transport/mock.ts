import type {
  ConnectFilters,
  DeviceKind,
  DisconnectHandler,
  NotificationHandler,
  ScannedDevice,
  Transport,
  TransportConnection,
} from "./types.js";
import { decodeMockCommand } from "./types.js";

export interface MockTransportOptions {
  /** Auto-succeed connect without requiring a prior scan. Default true. */
  autoConnect?: boolean;
  /** Log send/connect activity. Default true. */
  verbose?: boolean;
  /** Simulated devices available to scan/connect. */
  devices?: ScannedDevice[];
}

const defaultDevices: ScannedDevice[] = [
  {
    id: "mock-single-motor-1",
    name: "Mock Single Motor",
    kind: "single-motor",
    cardColor: 4, // LEGO_COLOR_AZURE (official wire)
    cardSerial: "3683",
  },
  {
    id: "mock-double-motor-1",
    name: "Mock Double Motor",
    kind: "double-motor",
    cardColor: 4,
    cardSerial: "3683",
  },
  {
    id: "mock-color-sensor-1",
    name: "Mock Color Sensor",
    kind: "color-sensor",
    cardColor: 4,
    cardSerial: "3683",
  },
  {
    id: "mock-controller-1",
    name: "Mock Controller",
    kind: "controller",
    cardColor: 4,
    cardSerial: "3683",
  },
];

function matchesFilters(device: ScannedDevice, filters?: ConnectFilters): boolean {
  if (!filters) return true;
  if (filters.deviceName && device.name !== filters.deviceName) return false;
  if (filters.cardColor != null && device.cardColor !== filters.cardColor) return false;
  if (filters.cardSerial && device.cardSerial !== filters.cardSerial) return false;
  return true;
}

/**
 * In-memory transport for development and demos — no Bluetooth required.
 * Command frames use the skeleton's mock JSON encoding (see encodeMockCommand).
 */
export class MockTransport implements Transport {
  readonly name = "mock";

  private readonly autoConnect: boolean;
  private readonly verbose: boolean;
  private readonly catalog: ScannedDevice[];
  private readonly active = new Map<string, TransportConnection>();
  private notificationHandler?: NotificationHandler;

  /** Mutable mock sensor / motor state for demos. */
  readonly state = {
    position: 0,
    speed: 0,
    color: 0,
    leftPercent: 0,
    rightPercent: 0,
  };

  constructor(options: MockTransportOptions = {}) {
    this.autoConnect = options.autoConnect ?? true;
    this.verbose = options.verbose ?? true;
    this.catalog = options.devices ?? [...defaultDevices];
  }

  async scan(
    kind: DeviceKind,
    filters?: ConnectFilters,
    _timeoutMs = 5000,
  ): Promise<ScannedDevice[]> {
    return this.catalog.filter(
      (d) => d.kind === kind && matchesFilters(d, filters),
    );
  }

  async connect(
    kind: DeviceKind,
    filters?: ConnectFilters,
    handlers?: {
      onNotification?: NotificationHandler;
      onDisconnect?: DisconnectHandler;
    },
  ): Promise<TransportConnection> {
    this.notificationHandler = handlers?.onNotification;

    const found = (await this.scan(kind, filters))[0];
    if (!found && !this.autoConnect) {
      throw new Error(`MockTransport: no ${kind} matching filters`);
    }

    const device: ScannedDevice = found ?? {
      id: `mock-${kind}-auto`,
      name: `Mock ${kind}`,
      kind,
      cardColor: filters?.cardColor,
      cardSerial: filters?.cardSerial,
    };

    const connection: TransportConnection = {
      deviceId: device.id,
      kind: device.kind,
    };
    this.active.set(device.id, connection);
    this.log(`connected ${device.kind} (${device.id})`);
    return connection;
  }

  async send(connection: TransportConnection, message: Uint8Array): Promise<void> {
    if (!this.active.has(connection.deviceId)) {
      throw new Error(`MockTransport: not connected (${connection.deviceId})`);
    }

    const { method, args } = decodeMockCommand(message);
    this.log(`send ${method}`, args);
    this.applyCommand(method, args);

    // Emit a simple notification after motor-ish commands so callback demos work.
    if (method.startsWith("motor_") || method.startsWith("movement_")) {
      const note = new TextEncoder().encode(
        JSON.stringify({
          type: "MotorNotification",
          position: this.state.position,
          speed: this.state.speed,
        }),
      );
      this.notificationHandler?.(note);
    }
  }

  async disconnect(connection: TransportConnection): Promise<void> {
    this.active.delete(connection.deviceId);
    this.log(`disconnected ${connection.deviceId}`);
  }

  async shutdownAll(): Promise<void> {
    this.active.clear();
    this.log("shutdownAll");
  }

  private applyCommand(method: string, args: Record<string, unknown>): void {
    switch (method) {
      case "motor_run":
      case "motor_set_speed":
        this.state.speed = Number(args.speed ?? 0);
        break;
      case "motor_run_for_degrees":
        this.state.position += Number(args.degrees ?? 0);
        this.state.speed = Number(args.speed ?? this.state.speed);
        break;
      case "motor_run_for_time":
        this.state.speed = Number(args.speed ?? this.state.speed);
        break;
      case "motor_reset_relative_position":
        this.state.position = Number(args.position ?? 0);
        break;
      case "motor_run_to_relative_position":
      case "motor_run_to_absolute_position":
        this.state.position = Number(args.position ?? 0);
        break;
      case "motor_stop":
      case "movement_stop":
        this.state.speed = 0;
        break;
      case "movement_move_tank":
        this.state.speed =
          (Number(args.speed_left ?? 0) + Number(args.speed_right ?? 0)) / 2;
        break;
      default:
        break;
    }
  }

  private log(message: string, extra?: unknown): void {
    if (!this.verbose) return;
    if (extra !== undefined) {
      console.log(`[MockTransport] ${message}`, extra);
    } else {
      console.log(`[MockTransport] ${message}`);
    }
  }
}
