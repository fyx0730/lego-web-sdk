import {
  MOTOR_BOTH,
  MOTOR_LEFT,
  MOTOR_RIGHT,
  MOVEMENT_DIRECTION_FORWARD,
  MOVEMENT_MOVE_DIRECTION_FORWARD,
  MOVEMENT_TURN_DIRECTION_LEFT,
  UNCHANGED,
} from "../constants.js";
import { parseDeviceNotifications } from "../protocol/notifications.js";
import type { DeviceKind } from "../transport/types.js";
import { DeviceBase, type DeviceOptions } from "./base.js";
import type { MotorReading } from "./single-motor.js";

export interface ImuReading {
  orientation: number;
  yawFace: number;
  yaw: number;
  pitch: number;
  roll: number;
  accelerometerX: number;
  accelerometerY: number;
  accelerometerZ: number;
  gyroscopeX: number;
  gyroscopeY: number;
  gyroscopeZ: number;
  gesture?: number;
}

/** Python: `le.DoubleMotor()` */
export class DoubleMotor extends DeviceBase {
  readonly kind: DeviceKind = "double-motor";

  readonly motor: Record<number, MotorReading> = {
    [MOTOR_LEFT]: { position: 0, speed: 0 },
    [MOTOR_RIGHT]: { position: 0, speed: 0 },
  };

  readonly imu: ImuReading = {
    orientation: 0,
    yawFace: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    accelerometerX: 0,
    accelerometerY: 0,
    accelerometerZ: 0,
    gyroscopeX: 0,
    gyroscopeY: 0,
    gyroscopeZ: 0,
  };

  constructor(options: DeviceOptions = {}) {
    super(options);
  }

  protected applyNotification(payload: Uint8Array): void {
    const parsed = parseDeviceNotifications(payload);
    for (const reading of parsed.motors) {
      const sides: number[] = [];
      if (reading.motorBitMask & 1) sides.push(MOTOR_LEFT);
      if (reading.motorBitMask & 2) sides.push(MOTOR_RIGHT);
      for (const side of sides) {
        this.motor[side].position = reading.position;
        this.motor[side].speed = reading.speed;
        this.motor[side].absolutePosition = reading.absolutePosition;
        this.motor[side].motorState = reading.motorState;
        this.motor[side].power = reading.power;
        this.motor[side].gesture = reading.gesture;
      }
    }
    if (parsed.imu) Object.assign(this.imu, parsed.imu);
    if (parsed.imuGesture !== undefined) this.imu.gesture = parsed.imuGesture;
  }

  private get useCommandSideEstimates(): boolean {
    return this.transport.name === "mock";
  }

  async motorSetSpeed(
    speed: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    const motor = options.motor ?? MOTOR_BOTH;
    await this.sendCommand("motor_set_speed", {
      speed,
      motor,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.touchMotor(motor, { speed });
  }

  async motorRun(
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    const motor = options.motor ?? MOTOR_BOTH;
    const speed = options.speed ?? UNCHANGED;
    await this.sendCommand("motor_run", {
      direction: options.direction ?? 0,
      motor,
      speed,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates && speed !== UNCHANGED) {
      this.touchMotor(motor, { speed });
    }
  }

  async motorRunForTime(
    timeMs: number,
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    await this.sendCommand("motor_run_for_time", {
      time_ms: timeMs,
      direction: options.direction ?? 0,
      motor: options.motor ?? MOTOR_BOTH,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
  }

  async motorRunForDegrees(
    degrees: number,
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    const motor = options.motor ?? MOTOR_BOTH;
    await this.sendCommand("motor_run_for_degrees", {
      degrees,
      direction: options.direction ?? 0,
      motor,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) {
      this.touchMotor(motor, { positionDelta: degrees });
    }
  }

  async motorResetRelativePosition(
    options: { motor?: number; position?: number; blocking?: boolean } = {},
  ): Promise<void> {
    const position = options.position ?? 0;
    const motor = options.motor ?? MOTOR_BOTH;
    await this.sendCommand("motor_reset_relative_position", {
      motor,
      position,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) {
      this.touchMotor(motor, { position });
    }
  }

  async motorRunToRelativePosition(
    position: number,
    options: { motor?: number; speed?: number; blocking?: boolean } = {},
  ): Promise<void> {
    const motor = options.motor ?? MOTOR_BOTH;
    await this.sendCommand("motor_run_to_relative_position", {
      position,
      motor,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.touchMotor(motor, { position });
  }

  async motorRunToAbsolutePosition(
    position: number,
    options: {
      direction?: number;
      motor?: number;
      speed?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    await this.sendCommand("motor_run_to_absolute_position", {
      position,
      direction: options.direction ?? 2,
      motor: options.motor ?? MOTOR_BOTH,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
  }

  async motorSetDutyCycle(
    dutyCycle: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_set_duty_cycle", {
      duty_cycle: dutyCycle,
      motor: options.motor ?? MOTOR_BOTH,
      blocking: options.blocking ?? true,
    });
  }

  async motorStop(
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    const motor = options.motor ?? MOTOR_BOTH;
    await this.sendCommand("motor_stop", {
      motor,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) this.touchMotor(motor, { speed: 0 });
  }

  async motorSetEndState(
    endState: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_set_end_state", {
      end_state: endState,
      motor: options.motor ?? MOTOR_BOTH,
      blocking: options.blocking ?? true,
    });
  }

  async motorSetAcceleration(
    acceleration: number,
    deceleration: number,
    options: { motor?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("motor_set_acceleration", {
      acceleration,
      deceleration,
      motor: options.motor ?? MOTOR_BOTH,
      blocking: options.blocking ?? true,
    });
  }

  async movementMove(
    options: { direction?: number; speed?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_move", {
      direction: options.direction ?? MOVEMENT_DIRECTION_FORWARD,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
  }

  async movementMoveForTime(
    timeMs: number,
    options: { direction?: number; speed?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_move_for_time", {
      time_ms: timeMs,
      direction: options.direction ?? MOVEMENT_DIRECTION_FORWARD,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
  }

  async movementMoveForDegrees(
    degrees: number,
    options: { direction?: number; speed?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_move_for_degrees", {
      degrees,
      direction: options.direction ?? MOVEMENT_MOVE_DIRECTION_FORWARD,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
  }

  async movementMoveTank(
    speedLeft: number,
    speedRight: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_move_tank", {
      speed_left: speedLeft,
      speed_right: speedRight,
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) {
      this.motor[MOTOR_LEFT].speed = speedLeft;
      this.motor[MOTOR_RIGHT].speed = speedRight;
    }
  }

  async movementMoveTankForDegrees(
    degrees: number,
    options: {
      speedLeft?: number;
      speedRight?: number;
      blocking?: boolean;
    } = {},
  ): Promise<void> {
    await this.sendCommand("movement_move_tank_for_degrees", {
      degrees,
      speed_left: options.speedLeft ?? 50,
      speed_right: options.speedRight ?? 50,
      blocking: options.blocking ?? true,
    });
  }

  async movementTurnForDegrees(
    degrees: number,
    options: { direction?: number; speed?: number; blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_turn_for_degrees", {
      degrees,
      direction: options.direction ?? MOVEMENT_TURN_DIRECTION_LEFT,
      speed: options.speed ?? UNCHANGED,
      blocking: options.blocking ?? true,
    });
  }

  async movementStop(options: { blocking?: boolean } = {}): Promise<void> {
    await this.sendCommand("movement_stop", {
      blocking: options.blocking ?? true,
    });
    if (this.useCommandSideEstimates) {
      this.motor[MOTOR_LEFT].speed = 0;
      this.motor[MOTOR_RIGHT].speed = 0;
    }
  }

  async movementSetSpeed(
    speed: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_set_speed", {
      speed,
      blocking: options.blocking ?? true,
    });
  }

  async movementSetEndState(
    endState: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_set_end_state", {
      end_state: endState,
      blocking: options.blocking ?? true,
    });
  }

  async movementSetAcceleration(
    acceleration: number,
    deceleration: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_set_acceleration", {
      acceleration,
      deceleration,
      blocking: options.blocking ?? true,
    });
  }

  async movementSetTurnSteering(
    steering: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("movement_set_turn_steering", {
      steering,
      blocking: options.blocking ?? true,
    });
  }

  async imuSetYawFace(
    yawFace: number,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("imu_set_yaw_face", {
      yaw_face: yawFace,
      blocking: options.blocking ?? true,
    });
  }

  async imuResetYawAxis(
    value = 0,
    options: { blocking?: boolean } = {},
  ): Promise<void> {
    await this.sendCommand("imu_reset_yaw_axis", {
      value,
      blocking: options.blocking ?? true,
    });
  }

  private touchMotor(
    motor: number,
    patch: { speed?: number; positionDelta?: number; position?: number },
  ): void {
    const targets =
      motor === MOTOR_BOTH
        ? [MOTOR_LEFT, MOTOR_RIGHT]
        : motor === MOTOR_LEFT || motor === MOTOR_RIGHT
          ? [motor]
          : [MOTOR_LEFT];

    for (const side of targets) {
      if (patch.speed !== undefined) this.motor[side].speed = patch.speed;
      if (patch.positionDelta !== undefined) {
        this.motor[side].position += patch.positionDelta;
      }
      if (patch.position !== undefined) this.motor[side].position = patch.position;
    }
  }
}
