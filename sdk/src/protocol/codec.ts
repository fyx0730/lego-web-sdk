/**
 * RPC codec for CS&AI hubs (fd02).
 * Layouts follow legoeducation 1.0.6 `rpc_message.py`.
 */

import { UNCHANGED } from "../constants.js";
import { appColorToFirmware } from "./colors.js";
import {
  DEVICE_NOTIFICATION_REQUEST,
  INFO_REQUEST,
  INFO_RESPONSE,
  IMU_RESET_YAW_AXIS_COMMAND,
  IMU_SET_YAW_FACE_COMMAND,
  LIGHT_COLOR_COMMAND,
  MOTOR_BITS_LEFT,
  MOTOR_RESET_RELATIVE_POSITION_COMMAND,
  MOTOR_RUN_COMMAND,
  MOTOR_RUN_FOR_DEGREES_COMMAND,
  MOTOR_RUN_FOR_TIME_COMMAND,
  MOTOR_RUN_TO_ABSOLUTE_POSITION_COMMAND,
  MOTOR_RUN_TO_RELATIVE_POSITION_COMMAND,
  MOTOR_SET_ACCELERATION_COMMAND,
  MOTOR_SET_DUTY_CYCLE_COMMAND,
  MOTOR_SET_END_STATE_COMMAND,
  MOTOR_SET_SPEED_COMMAND,
  MOTOR_STOP_COMMAND,
  MOVEMENT_MOVE_COMMAND,
  MOVEMENT_MOVE_FOR_DEGREES_COMMAND,
  MOVEMENT_MOVE_FOR_TIME_COMMAND,
  MOVEMENT_MOVE_TANK_COMMAND,
  MOVEMENT_MOVE_TANK_FOR_DEGREES_COMMAND,
  MOVEMENT_SET_ACCELERATION_COMMAND,
  MOVEMENT_SET_END_STATE_COMMAND,
  MOVEMENT_SET_SPEED_COMMAND,
  MOVEMENT_SET_TURN_STEERING_COMMAND,
  MOVEMENT_STOP_COMMAND,
  MOVEMENT_TURN_FOR_DEGREES_COMMAND,
  PLAY_BEEP_COMMAND,
  PROGRAM_FLOW_NOTIFICATION,
  STOP_SOUND_COMMAND,
  motorIndexToBitMask,
  resultOpcodeForMethod,
} from "./opcodes.js";
import {
  parseDeviceNotifications,
  parseMotorNotifications,
  type ParsedDeviceNotifications,
} from "./notifications.js";

function u8(n: number): number {
  return n & 0xff;
}
function i8(n: number): number {
  return (n << 24) >> 24;
}
function packI16LE(value: number): Uint8Array {
  const b = new ArrayBuffer(2);
  new DataView(b).setInt16(0, value, true);
  return new Uint8Array(b);
}
function packU16LE(value: number): Uint8Array {
  const b = new ArrayBuffer(2);
  new DataView(b).setUint16(0, value, true);
  return new Uint8Array(b);
}
function packI32LE(value: number): Uint8Array {
  const b = new ArrayBuffer(4);
  new DataView(b).setInt32(0, value, true);
  return new Uint8Array(b);
}
function packU32LE(value: number): Uint8Array {
  const b = new ArrayBuffer(4);
  new DataView(b).setUint32(0, value, true);
  return new Uint8Array(b);
}
function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
function bitMask(motor?: number): number {
  return motorIndexToBitMask(motor ?? 0) || MOTOR_BITS_LEFT;
}

export function encodeInfoRequest(): Uint8Array {
  return new Uint8Array([INFO_REQUEST]);
}
export function encodeProgramFlow(action: number): Uint8Array {
  return new Uint8Array([PROGRAM_FLOW_NOTIFICATION, u8(action)]);
}
export function encodeDeviceNotificationRequest(delayMs: number): Uint8Array {
  return concat(new Uint8Array([DEVICE_NOTIFICATION_REQUEST]), packU16LE(delayMs));
}
export function encodeLightColor(
  color: number,
  pattern = 0,
  intensity = 100,
): Uint8Array {
  // Public API uses App color ids; wire needs firmware ids (like Python _app_to_firmware).
  const fwColor = appColorToFirmware(color);
  const clampedIntensity = Math.max(0, Math.min(100, Math.round(intensity)));
  return new Uint8Array([
    LIGHT_COLOR_COMMAND,
    i8(fwColor),
    u8(pattern),
    u8(clampedIntensity),
  ]);
}
export function encodeBeep(
  pattern = 0,
  frequency = 440,
  count = 1,
): Uint8Array {
  // Firmware field = repeats after first play → count - 1 (official Python).
  const repetitions = Math.max(0, Math.min(255, Math.round(count) - 1));
  const hz = Math.max(0, Math.min(2700, Math.round(frequency)));
  return concat(
    new Uint8Array([PLAY_BEEP_COMMAND, u8(pattern)]),
    packU16LE(hz),
    new Uint8Array([u8(repetitions)]),
  );
}
export function encodeStopBeep(): Uint8Array {
  return new Uint8Array([STOP_SOUND_COMMAND]);
}

export function encodeMotorSetSpeed(speed: number, motor?: number): Uint8Array {
  return new Uint8Array([MOTOR_SET_SPEED_COMMAND, u8(bitMask(motor)), i8(speed)]);
}
export function encodeMotorRun(direction = 0, motor?: number): Uint8Array {
  return new Uint8Array([MOTOR_RUN_COMMAND, u8(bitMask(motor)), u8(direction)]);
}
export function encodeMotorStop(motor?: number): Uint8Array {
  return new Uint8Array([MOTOR_STOP_COMMAND, u8(bitMask(motor))]);
}
export function encodeMotorRunForDegrees(
  degrees: number,
  direction = 0,
  motor?: number,
): Uint8Array {
  return concat(
    new Uint8Array([MOTOR_RUN_FOR_DEGREES_COMMAND, u8(bitMask(motor))]),
    packI32LE(degrees),
    new Uint8Array([u8(direction)]),
  );
}
export function encodeMotorRunForTime(
  timeMs: number,
  direction = 0,
  motor?: number,
): Uint8Array {
  return concat(
    new Uint8Array([MOTOR_RUN_FOR_TIME_COMMAND, u8(bitMask(motor))]),
    packU32LE(timeMs),
    new Uint8Array([u8(direction)]),
  );
}
export function encodeMotorResetRelativePosition(
  position = 0,
  motor?: number,
): Uint8Array {
  return concat(
    new Uint8Array([MOTOR_RESET_RELATIVE_POSITION_COMMAND, u8(bitMask(motor))]),
    packI32LE(position),
  );
}
export function encodeMotorRunToRelativePosition(
  position: number,
  motor?: number,
): Uint8Array {
  return concat(
    new Uint8Array([MOTOR_RUN_TO_RELATIVE_POSITION_COMMAND, u8(bitMask(motor))]),
    packI32LE(position),
  );
}
export function encodeMotorRunToAbsolutePosition(
  position: number,
  direction = 2,
  motor?: number,
): Uint8Array {
  return concat(
    new Uint8Array([MOTOR_RUN_TO_ABSOLUTE_POSITION_COMMAND, u8(bitMask(motor))]),
    packU16LE(position),
    new Uint8Array([u8(direction)]),
  );
}
export function encodeMotorSetDutyCycle(dutyCycle: number, motor?: number): Uint8Array {
  return concat(
    new Uint8Array([MOTOR_SET_DUTY_CYCLE_COMMAND, u8(bitMask(motor))]),
    packI16LE(100 * dutyCycle),
  );
}
export function encodeMotorSetEndState(endState: number, motor?: number): Uint8Array {
  return new Uint8Array([MOTOR_SET_END_STATE_COMMAND, u8(bitMask(motor)), i8(endState)]);
}
export function encodeMotorSetAcceleration(
  acceleration: number,
  deceleration: number,
  motor?: number,
): Uint8Array {
  return new Uint8Array([
    MOTOR_SET_ACCELERATION_COMMAND,
    u8(bitMask(motor)),
    u8(acceleration),
    u8(deceleration),
  ]);
}

export function encodeMovementSetSpeed(speed: number): Uint8Array {
  return new Uint8Array([MOVEMENT_SET_SPEED_COMMAND, i8(speed)]);
}
export function encodeMovementMove(direction = 0): Uint8Array {
  return new Uint8Array([MOVEMENT_MOVE_COMMAND, u8(direction)]);
}
export function encodeMovementMoveForTime(timeMs: number, direction = 0): Uint8Array {
  return concat(
    new Uint8Array([MOVEMENT_MOVE_FOR_TIME_COMMAND]),
    packU32LE(timeMs),
    new Uint8Array([u8(direction)]),
  );
}
export function encodeMovementMoveForDegrees(degrees: number, direction = 0): Uint8Array {
  return concat(
    new Uint8Array([MOVEMENT_MOVE_FOR_DEGREES_COMMAND]),
    packI32LE(degrees),
    new Uint8Array([u8(direction)]),
  );
}
export function encodeMovementMoveTank(speedLeft: number, speedRight: number): Uint8Array {
  return new Uint8Array([MOVEMENT_MOVE_TANK_COMMAND, i8(speedLeft), i8(speedRight)]);
}
export function encodeMovementMoveTankForDegrees(
  degrees: number,
  speedLeft = 50,
  speedRight = 50,
): Uint8Array {
  return concat(
    new Uint8Array([MOVEMENT_MOVE_TANK_FOR_DEGREES_COMMAND]),
    packI32LE(degrees),
    new Uint8Array([i8(speedLeft), i8(speedRight)]),
  );
}
export function encodeMovementTurnForDegrees(degrees: number, direction = 2): Uint8Array {
  return concat(
    new Uint8Array([MOVEMENT_TURN_FOR_DEGREES_COMMAND]),
    packI32LE(degrees),
    new Uint8Array([u8(direction)]),
  );
}
export function encodeMovementStop(): Uint8Array {
  return new Uint8Array([MOVEMENT_STOP_COMMAND]);
}
export function encodeMovementSetEndState(endState: number): Uint8Array {
  return new Uint8Array([MOVEMENT_SET_END_STATE_COMMAND, i8(endState)]);
}
export function encodeMovementSetAcceleration(
  acceleration: number,
  deceleration: number,
): Uint8Array {
  return new Uint8Array([
    MOVEMENT_SET_ACCELERATION_COMMAND,
    u8(acceleration),
    u8(deceleration),
  ]);
}
export function encodeMovementSetTurnSteering(steering: number): Uint8Array {
  return new Uint8Array([MOVEMENT_SET_TURN_STEERING_COMMAND, u8(steering)]);
}
export function encodeImuSetYawFace(yawFace: number): Uint8Array {
  return new Uint8Array([IMU_SET_YAW_FACE_COMMAND, u8(yawFace)]);
}
export function encodeImuResetYawAxis(value = 0): Uint8Array {
  return concat(new Uint8Array([IMU_RESET_YAW_AXIS_COMMAND]), packI16LE(value));
}

function withMotorSpeed(
  speed: number | undefined,
  motor: number | undefined,
  command: Uint8Array,
): Uint8Array {
  if (speed === undefined || speed === UNCHANGED) return command;
  return concat(encodeMotorSetSpeed(speed, motor), command);
}
function withMovementSpeed(speed: number | undefined, command: Uint8Array): Uint8Array {
  if (speed === undefined || speed === UNCHANGED) return command;
  return concat(encodeMovementSetSpeed(speed), command);
}

export interface InfoResponse {
  rpcMajor: number;
  rpcMinor: number;
  rpcBuild: number;
  firmwareMajor: number;
  firmwareMinor: number;
  firmwareBuild: number;
  bootloaderMajor: number;
  bootloaderMinor: number;
  bootloaderBuild: number;
  maxPacketSize: number;
  productGroupDevice: number;
}

export function decodeInfoResponse(payload: Uint8Array): InfoResponse {
  const body =
    payload.length >= 1 && payload[0] === INFO_RESPONSE
      ? payload.subarray(1)
      : payload;
  if (body.length < 16) {
    throw new Error(
      `INFO_RESPONSE too short: got ${payload.length} wire bytes (need 17)`,
    );
  }
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
  let o = 0;
  const rpcMajor = view.getUint8(o++);
  const rpcMinor = view.getUint8(o++);
  const rpcBuild = view.getUint16(o, true);
  o += 2;
  const firmwareMajor = view.getUint8(o++);
  const firmwareMinor = view.getUint8(o++);
  const firmwareBuild = view.getUint16(o, true);
  o += 2;
  const bootloaderMajor = view.getUint8(o++);
  const bootloaderMinor = view.getUint8(o++);
  const bootloaderBuild = view.getUint16(o, true);
  o += 2;
  const maxPacketSize = view.getUint16(o, true);
  o += 2;
  const productGroupDevice = view.getUint16(o, true);
  return {
    rpcMajor,
    rpcMinor,
    rpcBuild,
    firmwareMajor,
    firmwareMinor,
    firmwareBuild,
    bootloaderMajor,
    bootloaderMinor,
    bootloaderBuild,
    maxPacketSize,
    productGroupDevice,
  };
}

export function encodeRpcCommand(
  method: string,
  args: Record<string, unknown> = {},
): Uint8Array {
  const motor = Number(args.motor ?? 0);
  const direction = Number(args.direction ?? 0);
  const speed = args.speed !== undefined ? Number(args.speed) : UNCHANGED;

  switch (method) {
    case "info_request":
      return encodeInfoRequest();
    case "program_flow_notification":
      return encodeProgramFlow(Number(args.action ?? 0));
    case "device_notification_request":
      return encodeDeviceNotificationRequest(Number(args.delay_ms ?? 100));
    case "light_color":
      return encodeLightColor(
        Number(args.color ?? 0),
        Number(args.pattern ?? 0),
        Number(args.intensity ?? 100),
      );
    case "beep":
      return encodeBeep(
        Number(args.pattern ?? 0),
        Number(args.frequency ?? 440),
        Number(args.count ?? 1),
      );
    case "stop_beep":
      return encodeStopBeep();
    case "motor_set_speed":
      return encodeMotorSetSpeed(Number(args.speed ?? 0), motor);
    case "motor_run":
      return withMotorSpeed(speed, motor, encodeMotorRun(direction, motor));
    case "motor_stop":
      return encodeMotorStop(motor);
    case "motor_run_for_degrees":
      return withMotorSpeed(
        speed,
        motor,
        encodeMotorRunForDegrees(Number(args.degrees ?? 0), direction, motor),
      );
    case "motor_run_for_time":
      return withMotorSpeed(
        speed,
        motor,
        encodeMotorRunForTime(Number(args.time_ms ?? 0), direction, motor),
      );
    case "motor_reset_relative_position":
      return encodeMotorResetRelativePosition(Number(args.position ?? 0), motor);
    case "motor_run_to_relative_position":
      return withMotorSpeed(
        speed,
        motor,
        encodeMotorRunToRelativePosition(Number(args.position ?? 0), motor),
      );
    case "motor_run_to_absolute_position":
      return withMotorSpeed(
        speed,
        motor,
        encodeMotorRunToAbsolutePosition(Number(args.position ?? 0), direction || 2, motor),
      );
    case "motor_set_duty_cycle":
      return encodeMotorSetDutyCycle(Number(args.duty_cycle ?? 0), motor);
    case "motor_set_end_state":
      return encodeMotorSetEndState(Number(args.end_state ?? 0), motor);
    case "motor_set_acceleration":
      return encodeMotorSetAcceleration(
        Number(args.acceleration ?? 0),
        Number(args.deceleration ?? 0),
        motor,
      );
    case "movement_set_speed":
      return encodeMovementSetSpeed(Number(args.speed ?? 0));
    case "movement_move":
      return withMovementSpeed(speed, encodeMovementMove(direction));
    case "movement_move_for_time":
      return withMovementSpeed(
        speed,
        encodeMovementMoveForTime(Number(args.time_ms ?? 0), direction),
      );
    case "movement_move_for_degrees":
      return withMovementSpeed(
        speed,
        encodeMovementMoveForDegrees(Number(args.degrees ?? 0), direction),
      );
    case "movement_move_tank":
      return encodeMovementMoveTank(
        Number(args.speed_left ?? 0),
        Number(args.speed_right ?? 0),
      );
    case "movement_move_tank_for_degrees":
      return encodeMovementMoveTankForDegrees(
        Number(args.degrees ?? 0),
        Number(args.speed_left ?? 50),
        Number(args.speed_right ?? 50),
      );
    case "movement_turn_for_degrees":
      return withMovementSpeed(
        speed,
        encodeMovementTurnForDegrees(Number(args.degrees ?? 0), direction || 2),
      );
    case "movement_stop":
      return encodeMovementStop();
    case "movement_set_end_state":
      return encodeMovementSetEndState(Number(args.end_state ?? 0));
    case "movement_set_acceleration":
      return encodeMovementSetAcceleration(
        Number(args.acceleration ?? 0),
        Number(args.deceleration ?? 0),
      );
    case "movement_set_turn_steering":
      return encodeMovementSetTurnSteering(Number(args.steering ?? 0));
    case "imu_set_yaw_face":
      return encodeImuSetYawFace(Number(args.yaw_face ?? 0));
    case "imu_reset_yaw_axis":
      return encodeImuResetYawAxis(Number(args.value ?? 0));
    default:
      throw new Error(`RpcCodec: unsupported method "${method}"`);
  }
}

export {
  parseDeviceNotifications,
  parseMotorNotifications,
  resultOpcodeForMethod,
  packU16LE,
  type ParsedDeviceNotifications,
};
